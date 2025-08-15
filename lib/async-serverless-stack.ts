import { join } from "path";
import { Construct } from "constructs";
import {
  Stack,
  Duration,
  CfnOutput,
  StackProps,
  RemovalPolicy,
} from "aws-cdk-lib";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import { Table, AttributeType, BillingMode } from "aws-cdk-lib/aws-dynamodb";
import { RestApi, Cors, LambdaIntegration } from "aws-cdk-lib/aws-apigateway";
import { Function, Runtime, Code, LayerVersion } from "aws-cdk-lib/aws-lambda";
import { configureDomain } from "../utils/domain";

export interface AsyncServerlessStackProps extends StackProps {
  appName: string;
  lambdaSourcePath: string;
  lambdaLayerSourcePath?: string;
  webLambdaHandler: string;
  workerLambdaHandler: string;
  domainName?: string;
  domainCertificateArn?: string;
}

export class AsyncServerlessStack extends Stack {
  constructor(scope: Construct, id: string, props: AsyncServerlessStackProps) {
    super(scope, id, props);

    const {
      appName,
      lambdaSourcePath,
      lambdaLayerSourcePath,
      webLambdaHandler,
      workerLambdaHandler,
      domainName,
      domainCertificateArn,
    } = props;

    // Optional Lambda Layer for Python dependencies
    let dependenciesLayer: LayerVersion | undefined;
    if (lambdaLayerSourcePath) {
      dependenciesLayer = new LayerVersion(this, "DependenciesLayer", {
        compatibleRuntimes: [Runtime.PYTHON_3_12],
        code: Code.fromAsset(join(__dirname, lambdaLayerSourcePath), {
          bundling: {
            image: Runtime.PYTHON_3_12.bundlingImage,
            platform: "linux/amd64",
            command: [
              "bash",
              "-c",
              // Install dependencies into the layer under /asset-output/python (maps to /opt/python in Lambda)
              "pip install -r requirements.txt -t /asset-output/python && cp -r . /asset-output/python",
            ],
          },
        }),
        description: "Common Python dependencies for Async Serverless Lambdas",
      });
    }

    // DynamoDB table for storing jobs
    const jobsTable = new Table(this, "JobsTable", {
      tableName: `${appName}-JobsTable`,
      partitionKey: { name: "job_id", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.RETAIN,
    });

    // SQS queue for job processing
    const jobQueue = new Queue(this, "JobsQueue", {
      queueName: `${appName}-JobsQueue`,
      visibilityTimeout: Duration.minutes(15), // Max Lambda execution time

      // Add dead letter queue for failed jobs
      deadLetterQueue: {
        maxReceiveCount: 3,
        queue: new Queue(this, "JobsDLQ", {
          queueName: `${appName}-JobsDLQ`,
        }),
      },
    });

    // Web handler Lambda function (for API Gateway)
    const webHandler = new Function(this, "WebLambda", {
      functionName: `${appName}-WebLambda`,
      runtime: Runtime.PYTHON_3_12,
      code: Code.fromAsset(join(__dirname, lambdaSourcePath), {
        // If using a layer, only copy function source code; otherwise, bundle dependencies
        bundling: {
          image: Runtime.PYTHON_3_12.bundlingImage,
          platform: "linux/amd64",
          command: [
            "bash",
            "-c",
            dependenciesLayer
              ? "cp . -r /asset-output"
              : "pip install -r requirements.txt -t /asset-output && cp . -r /asset-output",
          ],
        },
      }),
      handler: webLambdaHandler,
      // The lambda timeout must be under 30 seconds to match the API Gateway timeout
      timeout: Duration.seconds(30),
      memorySize: 256,
      layers: dependenciesLayer ? [dependenciesLayer] : undefined,
      // Environment variables for the Lambda function
      environment: {
        JOBS_TABLE_NAME: jobsTable.tableName,
        JOB_QUEUE_URL: jobQueue.queueUrl,
      },
    });

    // Worker handler Lambda function (for SQS processing)
    const workerHandler = new Function(this, "WorkerLambda", {
      functionName: `${appName}-WorkerLambda`,
      runtime: Runtime.PYTHON_3_12,
      code: Code.fromAsset(join(__dirname, lambdaSourcePath), {
        // If using a layer, only copy function source code; otherwise, bundle dependencies
        bundling: {
          image: Runtime.PYTHON_3_12.bundlingImage,
          platform: "linux/amd64",
          command: [
            "bash",
            "-c",
            dependenciesLayer
              ? "cp . -r /asset-output"
              : "pip install -r requirements.txt -t /asset-output && cp . -r /asset-output",
          ],
        },
      }),
      handler: workerLambdaHandler,
      timeout: Duration.minutes(15), // Max timeout for long-running jobs
      memorySize: 1024,
      layers: dependenciesLayer ? [dependenciesLayer] : undefined,
      // Environment variables for the Lambda function
      environment: {
        JOBS_TABLE_NAME: jobsTable.tableName,
      },
    });

    // Grant permissions to web handler
    jobsTable.grantReadWriteData(webHandler);
    jobQueue.grantSendMessages(webHandler);

    // Grant permissions to worker handler
    jobsTable.grantReadWriteData(workerHandler);

    // API Gateway
    const api = new RestApi(this, "RestApi", {
      restApiName: `${appName}-RestApi`,
      defaultCorsPreflightOptions: {
        allowOrigins: Cors.ALL_ORIGINS,
        allowMethods: Cors.ALL_METHODS,
        allowHeaders: ["Content-Type", "Authorization"],
      },
    });

    // Create API resources and methods
    const webHandlerIntegration = new LambdaIntegration(webHandler);

    // POST /jobs endpoint for creating a new job
    const jobsResource = api.root.addResource("jobs");
    jobsResource.addMethod("POST", webHandlerIntegration);

    // GET /jobs/{job_id} endpoint for polling
    const jobResource = jobsResource.addResource("{job_id}");
    jobResource.addMethod("GET", webHandlerIntegration);

    // Add SQS event source to worker handler
    workerHandler.addEventSource(
      new SqsEventSource(jobQueue, {
        batchSize: 1, // Process one job at a time
        maxBatchingWindow: Duration.seconds(0),
      })
    );

    // Output the API Gateway URL
    new CfnOutput(this, "ApiGatewayDefaultUrl", {
      value: api.url,
      description: "API Gateway URL",
    });

    if (dependenciesLayer) {
      new CfnOutput(this, "DependenciesLayerArn", {
        value: dependenciesLayer.layerVersionArn,
        description: "ARN of the Python dependencies Lambda Layer",
      });
    }

    // Output DynamoDB table name
    new CfnOutput(this, "JobsTableName", {
      value: jobsTable.tableName,
      description: "DynamoDB Jobs Table Name",
    });

    // Output SQS queue URL
    new CfnOutput(this, "JobQueueUrl", {
      value: jobQueue.queueUrl,
      description: "SQS Job Queue URL",
    });

    // Route53 Hosted Zone for API Gateway
    if (domainName && domainCertificateArn) {
      configureDomain(this, api, domainName, domainCertificateArn);
    }
  }
}
