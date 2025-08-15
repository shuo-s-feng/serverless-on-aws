import json
import uuid
import boto3
import os
from datetime import datetime, timezone
from typing import Dict, Any
from botocore.exceptions import ClientError

from utils.decimal import json_dumps_decimal

# Initialize AWS clients
dynamodb = boto3.resource('dynamodb')
sqs = boto3.client('sqs')

# Environment variables
JOBS_TABLE_NAME = os.environ['JOBS_TABLE_NAME']
JOB_QUEUE_URL = os.environ['JOB_QUEUE_URL']

# DynamoDB table
jobs_table = dynamodb.Table(JOBS_TABLE_NAME)


def create_response(status_code: int, body: Dict[str, Any]) -> Dict[str, Any]:
    """Create a standardized API Gateway response."""
    return {
        'statusCode': status_code,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        },
        'body': json_dumps_decimal(body)
    }

def handle_post_jobs(event: Dict[str, Any]) -> Dict[str, Any]:
    """Handle POST /jobs requests - create new job and queue it."""
    try:
        # Parse request body
        body = event.get('body', '{}')

        # Generate unique job ID
        job_id = str(uuid.uuid4())

        # Create job record in DynamoDB
        timestamp = datetime.now(timezone.utc).isoformat()
        job = {
            'job_id': job_id,
            'status': 'PENDING',
            'payload': body,  # This is the payload that will be processed by the worker
            'created_at': timestamp,
            'updated_at': timestamp
        }
        
        # Store job in DynamoDB
        jobs_table.put_item(Item=job)
        
        # Send message to SQS queue
        sqs.send_message(
            QueueUrl=JOB_QUEUE_URL,
            MessageBody=json.dumps({
                'job_id': job_id
            })
        )
        
        return create_response(202, {
            'message': 'Job created and queued for processing',
            'data': {
                "job": job
            }
        })
        
    except Exception as e:
        print(f"Error processing job: {str(e)}")
        return create_response(500, {
            'message': 'Internal server error',
            'error': str(e)
        })

def handle_get_job_status(event: Dict[str, Any]) -> Dict[str, Any]:
    """Handle GET /jobs/{job_id} requests - return job status."""
    try:
        # Extract job_id from path parameters
        path_parameters = event.get('pathParameters', {})
        job_id = path_parameters.get('job_id')
        
        if not job_id:
            return create_response(400, {
                'message': 'Missing job_id in path parameters'
            })
        
        # Get job from DynamoDB
        try:
            response = jobs_table.get_item(Key={'job_id': job_id})
            
            if 'Item' not in response:
                return create_response(404, {
                    'message': 'Job not found'
                })
            
            job = response['Item']
            
            # Return job status
            return create_response(200, {
                "message": "Job status retrieved",
                "data": {
                    "job": job
                }
            })
            
        except ClientError as e:
            print(f"DynamoDB error: {str(e)}")
            return create_response(500, {
                'message': 'Database error',
                'error': str(e),
            })
            
    except Exception as e:
        print(f"Error getting job status: {str(e)}")
        return create_response(500, {
            'message': 'Internal server error',
            'error': str(e),
        })

def handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Lambda handler function for quick processing."""
    print(f"Received event: {json.dumps(event)}")
    
    # Handle different HTTP methods and paths
    http_method = event.get('httpMethod', 'GET')
    path = event.get('path', '/')
    
    try:
        if http_method == 'POST' and path == '/jobs':
            return handle_post_jobs(event)
        elif http_method == 'GET' and path.startswith('/jobs/'):
            return handle_get_job_status(event)
        else:
            return create_response(405, {
                'message': 'Method not allowed',
                'error': f'HTTP method {http_method} on path {path} is not supported'
            })
            
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        return create_response(500, {
            'message': 'Internal server error',
            'error': str(e)
        }) 