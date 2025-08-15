import { env } from "process";
import { App } from "aws-cdk-lib";
import { getBaseEnvVariables } from "../utils/environment";
import { AsyncServerlessStack } from "../lib/async-serverless-stack";

const envVars = getBaseEnvVariables();
const appName = env.ASYNC_SERVERLESS_APP_NAME;
const camelCasedStage = envVars.stage[0].toUpperCase() + envVars.stage.slice(1);
const stackName = `${appName}-${camelCasedStage}`;

const lambdaSourcePath = env.ASYNC_SERVERLESS_LAMBDA_SOURCE_PATH ?? "";
const lambdaLayerSourcePath =
  env.ASYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH ?? "";
const webLambdaHandler = env.ASYNC_SERVERLESS_WEB_LAMBDA_HANDLER ?? "";
const workerLambdaHandler = env.ASYNC_SERVERLESS_WORKER_LAMBDA_HANDLER ?? "";
const domainName = env.ASYNC_SERVERLESS_DOMAIN_NAME;
const domainCertificateArn = env.ASYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN;

console.info(
  "Deploying with config",
  {
    stackName,
    lambdaSourcePath,
    lambdaLayerSourcePath,
    webLambdaHandler,
    workerLambdaHandler,
    domainName,
    domainCertificateArn,
  },
  "\n"
);

const app = new App();
new AsyncServerlessStack(app, stackName, {
  appName: stackName,
  lambdaSourcePath,
  lambdaLayerSourcePath,
  webLambdaHandler,
  workerLambdaHandler,
  domainName,
  domainCertificateArn,
  env: {
    account: envVars.account,
    region: envVars.region,
  },
});
