import { env } from "process";
import { App } from "aws-cdk-lib";
import { getBaseEnvVariables } from "../utils/environment";
import { SyncServerlessStack } from "../lib/sync-serverless-stack";

const envVars = getBaseEnvVariables();
const appName = env.SYNC_SERVERLESS_APP_NAME;
const camelCasedStage = envVars.stage[0].toUpperCase() + envVars.stage.slice(1);
const stackName = `${appName}-${camelCasedStage}`;

const lambdaSourcePath = env.SYNC_SERVERLESS_LAMBDA_SOURCE_PATH ?? "";
const lambdaLayerSourcePath =
  env.SYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH ?? "";
const lambdaHandler = env.SYNC_SERVERLESS_LAMBDA_HANDLER ?? "";
const domainName = env.SYNC_SERVERLESS_DOMAIN_NAME;
const domainCertificateArn = env.SYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN;

console.info(
  "Deploying with config",
  {
    stackName,
    lambdaSourcePath,
    lambdaLayerSourcePath,
    lambdaHandler,
    domainName,
    domainCertificateArn,
  },
  "\n"
);

const app = new App();
new SyncServerlessStack(app, stackName, {
  appName: stackName,
  lambdaSourcePath,
  lambdaLayerSourcePath,
  lambdaHandler,
  domainName,
  domainCertificateArn,
  env: {
    account: envVars.account,
    region: envVars.region,
  },
});
