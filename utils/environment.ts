import path from "path";
import dotenv from "dotenv";
import { env } from "process";

export const getBaseEnvVariables = () => {
  const stage = env.NODE_ENV;

  if (!stage) {
    throw new Error("NODE_ENV must be set");
  }

  const envFile = `./.env.${stage}`;

  console.info(`Parsing environment variables from ${envFile}\n`);
  dotenv.config({ path: path.resolve(process.cwd(), envFile) });

  return {
    stage: env.NODE_ENV ?? "",
    account: env.AWS_ACCOUNT ?? "",
    region: env.AWS_REGION,
  };
};

export default getBaseEnvVariables;
