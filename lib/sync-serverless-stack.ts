import { join } from "path";
import { Construct } from "constructs";
import { Stack, Duration, CfnOutput, StackProps } from "aws-cdk-lib";
import { Function, Runtime, Code, LayerVersion } from "aws-cdk-lib/aws-lambda";
import { RestApi, Cors, LambdaIntegration } from "aws-cdk-lib/aws-apigateway";
import { configureDomain } from "../utils/domain";

export interface SyncServerlessStackProps extends StackProps {
  appName: string;
  lambdaSourcePath: string;
  lambdaLayerSourcePath?: string;
  lambdaHandler: string;
  domainName?: string;
  domainCertificateArn?: string;
}

export class SyncServerlessStack extends Stack {
  constructor(scope: Construct, id: string, props: SyncServerlessStackProps) {
    super(scope, id, props);

    const {
      appName,
      lambdaSourcePath,
      lambdaLayerSourcePath,
      lambdaHandler,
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
        description: "Common Python dependencies for Sync Serverless Lambda",
      });
    }

    // Lambda function
    const lambda = new Function(this, "Lambda", {
      functionName: `${appName}-Lambda`,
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
      handler: lambdaHandler,
      // The lambda timeout must be under 30 seconds to match the API Gateway timeout
      timeout: Duration.seconds(30),
      memorySize: 256,
      layers: dependenciesLayer ? [dependenciesLayer] : undefined,
    });

    // API Gateway
    const api = new RestApi(this, "RestApi", {
      restApiName: `${appName}-RestApi`,
      defaultCorsPreflightOptions: {
        allowOrigins: Cors.ALL_ORIGINS,
        allowMethods: Cors.ALL_METHODS,
        allowHeaders: ["Content-Type", "Authorization"],
      },
    });

    // Add GET and POST methods to the root resource
    const integration = new LambdaIntegration(lambda);
    api.root.addMethod("GET", integration);
    api.root.addMethod("POST", integration);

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

    // Route53 Hosted Zone
    if (domainName && domainCertificateArn) {
      configureDomain(this, api, domainName, domainCertificateArn);
    }
  }
}
