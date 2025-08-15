# Serverless Applications on AWS

[English](README.md) | [中文](README.zh.md)

A TypeScript-based AWS CDK project for deploying serverless Python applications to AWS Lambda with API Gateway. This project provides both synchronous and asynchronous serverless architectures with comprehensive infrastructure automation and scalable solutions.

## Features

- **Dual Architecture Support**: Both synchronous and asynchronous serverless patterns
- **Automated Infrastructure**: Complete infrastructure creation using AWS CDK
- **Environment-based Deployment**: Support for staging and production environments
- **Optional Custom Domain**: SSL certificate configuration with Route 53
- **Lambda Layer Support**: Optimized dependency management for Python packages
- **Async Job Processing**: SQS-based job queue with DynamoDB state management
- **CORS Enabled**: Cross-origin resource sharing configured out of the box

## Architecture Patterns

### Synchronous Serverless

- **API Gateway** → **Lambda Function**
- Immediate response pattern for real-time API requests
- 30-second timeout limit aligned with API Gateway

### Asynchronous Serverless

- **API Gateway** → **Web Lambda** → **SQS Queue** → **Worker Lambda**
- **DynamoDB** for job state management
- Long-running job processing (up to 15 minutes)
- Dead letter queue for failed job handling
- Job status polling via REST API

## Prerequisites

- AWS Account
- AWS CLI installed ([Reference](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html#getting-started-install-instructions)) and configured with appropriate credentials ([Reference](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-quickstart.html#getting-started-quickstart-new)). To try out quickly, I recommend to use CLI commands with long-term credentials:
  ```
  aws configure
  ```
- AWS CDK CLI installed globally ([Reference](https://docs.aws.amazon.com/cdk/v2/guide/getting-started.html#getting-started-install)):
  ```
  npm install -g aws-cdk
  ```
- Node.js (v18 or later)
- Python 3.12 (for Lambda functions)

## Installation

1. Clone the repository:

```bash
git clone https://github.com/shuo-s-feng/serverless-on-aws.git
cd serverless-on-aws
```

2. Install dependencies:

```bash
yarn install
```

## Project Structure

```
.
├── bin/                           # CDK app entry points
│   ├── async-serverless.ts        # Async serverless deployment
│   └── sync-serverless.ts         # Sync serverless deployment
├── lib/                           # CDK constructs
│   ├── async-serverless-stack.ts  # Async serverless infrastructure
│   └── sync-serverless-stack.ts   # Sync serverless infrastructure
├── utils/                         # Utility functions
│   ├── domain.ts                  # Domain configuration helper
│   └── environment.ts             # Environment variable management
├── examples/                      # Example Lambda functions
│   ├── async-serverless/          # Async serverless example
│   │   ├── web_handler.py         # API Gateway handler
│   │   ├── worker_handler.py      # SQS worker handler
│   │   ├── requirements.txt       # Python dependencies
│   │   └── utils/                 # Shared utilities
│   └── sync-serverless/           # Sync serverless example
│       ├── web_handler.py         # Simple Lambda handler
│       └── requirements.txt       # Python dependencies
└── .env.example                   # Environment configuration template
```

## Environment Configuration

The project uses environment-specific configuration files to manage different deployment environments. Each environment has its own configuration file for better organization and security.

### Configuration Files Structure

- **Staging Environment**: `.env.staging`
- **Production Environment**: `.env.prod`

### Configuration File Setup

1. Copy the example configuration for each environment:

   ```bash
   cp .env.example .env.staging
   cp .env.example .env.prod
   ```

2. Edit each environment file with your AWS account details and environment-specific preferences.

### Core Configuration Examples

#### Staging Configuration (`.env.staging`)

```bash
# AWS Configuration
AWS_ACCOUNT=<your_aws_account_id, e.g. 1234567890>
AWS_REGION=<your_aws_region, e.g. us-east-1>

# Sync Serverless Configuration
SYNC_SERVERLESS_APP_NAME=SyncServerless
SYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_HANDLER=web_handler.handler

# (Optional) Custom domain for sync serverless
# SYNC_SERVERLESS_DOMAIN_NAME=<your_staging_domain_name, e.g. api-staging.example.com>
# SYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<your_domain_certificate_arn, e.g. arn:aws:acm:xxxx>

# Async Serverless Configuration
ASYNC_SERVERLESS_APP_NAME=AsyncServerless
ASYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_WEB_LAMBDA_HANDLER=web_handler.handler
ASYNC_SERVERLESS_WORKER_LAMBDA_HANDLER=worker_handler.handler

# (Optional) Custom domain for async serverless
# ASYNC_SERVERLESS_DOMAIN_NAME=<your_staging_domain_name, e.g. jobs-staging.example.com>
# ASYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<your_domain_certificate_arn, e.g. arn:aws:acm:xxxx>
```

#### Production Configuration (`.env.prod`)

```bash
# AWS Configuration
AWS_ACCOUNT=<your_aws_account_id, e.g. 1234567890>
AWS_REGION=<your_aws_region, e.g. us-east-1>

# Sync Serverless Configuration
SYNC_SERVERLESS_APP_NAME=SyncServerless
SYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_HANDLER=web_handler.handler

# (Optional) Custom domain for sync serverless
# SYNC_SERVERLESS_DOMAIN_NAME=<your_production_domain_name, e.g. api.example.com>
# SYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<your_domain_certificate_arn, e.g. arn:aws:acm:xxxx>

# Async Serverless Configuration
ASYNC_SERVERLESS_APP_NAME=AsyncServerless
ASYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_WEB_LAMBDA_HANDLER=web_handler.handler
ASYNC_SERVERLESS_WORKER_LAMBDA_HANDLER=worker_handler.handler

# (Optional) Custom domain for async serverless
# ASYNC_SERVERLESS_DOMAIN_NAME=<your_production_domain_name, e.g. jobs.example.com>
# ASYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<your_domain_certificate_arn, e.g. arn:aws:acm:xxxx>
```

### Configuration Parameters

| Parameter                    | Description                                                   | Required |
| ---------------------------- | ------------------------------------------------------------- | -------- |
| `AWS_ACCOUNT`                | Your AWS account ID                                           | ✅       |
| `AWS_REGION`                 | AWS region for deployment                                     | ✅       |
| `*_APP_NAME`                 | Application name for resource naming                          | ✅       |
| `*_LAMBDA_SOURCE_PATH`       | Path to Lambda function code                                  | ✅       |
| `*_LAMBDA_LAYER_SOURCE_PATH` | Path to Lambda layer dependencies (having `requirements.txt`) | ❌       |
| `*_LAMBDA_HANDLER`           | Lambda function handler                                       | ✅       |
| `*_DOMAIN_NAME`              | Custom domain name                                            | ❌       |
| `*_DOMAIN_CERTIFICATE_ARN`   | ACM certificate ARN for HTTPS                                 | ❌       |

## Deployment

### Environment Setup

1. Ensure your environment-specific configuration files (`.env.staging` and `.env.prod`) are properly configured
2. Verify AWS credentials are set up correctly
3. For custom domain support, ensure you have a valid ACM certificate

### Deployment Commands

#### Synchronous Serverless Deployment

**Staging Environment:**

```bash
yarn deploy-sync-serverless:staging
```

**Production Environment:**

```bash
yarn deploy-sync-serverless:prod
```

#### Asynchronous Serverless Deployment

**Staging Environment:**

```bash
yarn deploy-async-serverless:staging
```

**Production Environment:**

```bash
yarn deploy-async-serverless:prod
```

**Note:** Make sure your AWS credentials are properly configured before deployment. The deployment process will use the environment-specific configuration from your `.env.staging` or `.env.prod` files.

## API Usage

### Synchronous Serverless API

The sync serverless deployment creates a simple REST API:

- **GET /** - Hello world with dependency verification
- **POST /** - Hello world with dependency verification

Example response:

```json
{
  "message": "Hello from Sync Serverless Lambda!",
  "data": {
    "timestamp": "2025-08-16T10:21:01.218565",
    "dependencies": {
      "requests": "requests 2.31.0 loaded successfully"
    },
    "event": { ... }
  }
}
```

### Asynchronous Serverless API

The async serverless deployment creates a job processing API:

- **POST /jobs** - Create a new job
- **GET /jobs/{job_id}** - Get job status and results

#### Creating a Job

```bash
curl -X POST https://your-api-url/jobs \
  -H "Content-Type: application/json" \
  -d '{"task": "example_task", "data": {"key": "value"}}'
```

Response:

```json
{
  "message": "Job created and queued for processing",
  "data": {
    "job": {
      "job_id": "fb2e9eba-2f9f-4bc1-8d49-a52b8696b785",
      "status": "PENDING",
      "payload": "{\"task\": \"example_task\", \"data\": {\"key\": \"value\"}}",
      "created_at": "2025-08-16T10:22:16.367899+00:00",
      "updated_at": "2025-08-16T10:22:16.367899+00:00"
    }
  }
}
```

#### Checking Job Status

```bash
curl https://your-api-url/jobs/{job_id}
```

Response:

```json
{
  "message": "Job status retrieved",
  "data": {
    "job": {
      "payload": "{\"task\": \"example_task\", \"data\": {\"key\": \"value\"}}",
      "updated_at": "2025-08-16T10:22:42.326003+00:00",
      "result": {
        "input_data": "{\"task\": \"example_task\", \"data\": {\"key\": \"value\"}}",
        "processed_at": "2025-08-16T10:22:42.325973+00:00",
        "source": "processor",
        "processing_time_seconds": "25.87405810393897",
        "output_data": {
          "message": "Job completed successfully",
          "character_count": "50"
        }
      },
      "created_at": "2025-08-16T10:22:16.367899+00:00",
      "job_id": "fb2e9eba-2f9f-4bc1-8d49-a52b8696b785",
      "status": "SUCCEEDED"
    }
  }
}
```

## Created AWS Resources

After deployment, the following main resources will be created in your AWS account:

### Synchronous Serverless Resources

- **CloudFormation Stack** - Infrastructure management
- **Lambda Function** - API request handler
- **Lambda Layer** - Python dependencies (optional)
- **API Gateway** - REST API endpoint
- **CloudWatch Logs** - Function execution logs
- **Route 53 Records** - Custom domain configuration (if enabled)

### Asynchronous Serverless Resources

- **CloudFormation Stack** - Infrastructure management
- **Lambda Functions** - Web handler and worker handler
- **Lambda Layer** - Python dependencies (optional)
- **API Gateway** - REST API endpoint
- **SQS Queue** - Job processing queue
- **SQS Dead Letter Queue** - Failed job handling
- **DynamoDB Table** - Job state storage
- **CloudWatch Logs** - Function execution logs
- **Route 53 Records** - Custom domain configuration (if enabled)

CloudFormation example screenshot (Async Serverless):

![CloudFormation Stack Screenshot](./examples/async-cloudformation-screenshot.png)

## Accessing Your Application

You can access your deployed serverless application through:

- **API Gateway domain:** The API endpoint URL is shown in the CloudFormation outputs. For example:

  ![API Gateway URL Example](./examples/async-api-gateway-url-screenshot.png)

  In the AWS CloudFormation Console, navigate to your stack (e.g., `AsyncServerless-Staging` or `SyncServerless-Staging`). The Outputs tab will display the API Gateway URL under "ApiGatewayDefaultUrl", as shown above.

- **Custom domain (if configured):** `https://{your-api-domain-name}`

## Development

### Adding Custom Logic

1. **Sync Pattern**: Modify `examples/sync-serverless/web_handler.py`, or use a separate repository to maintain the handler implementation and modify the source paths in `.env.[stage]` (recommended)
2. **Async Pattern**: Modify`examples/async-serverless/web_handler.py` and `examples/async-serverless/worker_handler.py`, or use a separate repository to maintain the handler implementation and modify the source paths in `.env.[stage]` (recommended)

## Cleanup

To remove all deployed resources, recommend to delete the CloudFormation stack in AWS Console UI.

## License

MIT License - see the [LICENSE](LICENSE) file for details.
