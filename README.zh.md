# AWS 无服务器应用程序

[English](README.md) | [中文](README.zh.md)

基于 TypeScript 的 AWS CDK 项目，用于将无服务器 Python 应用程序部署到 AWS Lambda 和 API Gateway。该项目提供同步和异步无服务器架构，具有全面的基础设施自动化和可扩展解决方案。

## 特性

- **双架构支持**：同时支持同步和异步无服务器模式
- **基础设施自动化**：使用 AWS CDK 完整创建基础设施
- **基于环境的部署**：支持预发布和生产环境
- **可选自定义域名**：通过 Route 53 配置 SSL 证书
- **Lambda 层支持**：优化 Python 包的依赖管理
- **异步作业处理**：基于 SQS 的作业队列和 DynamoDB 状态管理
- **启用 CORS**：开箱即用的跨源资源共享配置

## 架构模式

### 同步无服务器

- **API Gateway** → **Lambda 函数**
- 实时 API 请求的即时响应模式
- 与 API Gateway 对齐的 30 秒超时限制

### 异步无服务器

- **API Gateway** → **Web Lambda** → **SQS 队列** → **Worker Lambda**
- **DynamoDB** 用于作业状态管理
- 长时间运行的作业处理（最多 15 分钟）
- 失败作业处理的死信队列
- 通过 REST API 轮询作业状态

## 前置要求

- AWS 账户
- 安装 AWS CLI（[参考文档](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html#getting-started-install-instructions)）并配置适当的凭证（[参考文档](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-quickstart.html#getting-started-quickstart-new)）。为了快速试用，建议使用长期凭证的 CLI 命令：
  ```
  aws configure
  ```
- 全局安装 AWS CDK CLI（[参考文档](https://docs.aws.amazon.com/cdk/v2/guide/getting-started.html#getting-started-install)）：
  ```
  npm install -g aws-cdk
  ```
- Node.js（v18 或更高版本）
- Python 3.12（用于 Lambda 函数）

## 安装

1. 克隆仓库：

```bash
git clone https://github.com/shuo-s-feng/serverless-on-aws.git
cd serverless-on-aws
```

2. 安装依赖：

```bash
yarn install
```

## 项目结构

```
.
├── bin/                           # CDK 应用程序入口点
│   ├── async-serverless.ts        # 异步无服务器部署
│   └── sync-serverless.ts         # 同步无服务器部署
├── lib/                           # CDK 构造
│   ├── async-serverless-stack.ts  # 异步无服务器基础设施
│   └── sync-serverless-stack.ts   # 同步无服务器基础设施
├── utils/                         # 工具函数
│   ├── domain.ts                  # 域名配置助手
│   └── environment.ts             # 环境变量管理
├── examples/                      # Lambda 函数示例
│   ├── async-serverless/          # 异步无服务器示例
│   │   ├── web_handler.py         # API Gateway 处理器
│   │   ├── worker_handler.py      # SQS 工作器处理器
│   │   ├── requirements.txt       # Python 依赖
│   │   └── utils/                 # 共享工具
│   └── sync-serverless/           # 同步无服务器示例
│       ├── web_handler.py         # 简单 Lambda 处理器
│       └── requirements.txt       # Python 依赖
└── .env.example                   # 环境配置模板
```

## 环境配置

项目使用特定于环境的配置文件来管理不同的部署环境。每个环境都有自己的配置文件，以便更好地组织和安全管理。

### 配置文件结构

- **预发布环境**：`.env.staging`
- **生产环境**：`.env.prod`

### 配置文件设置

1. 为每个环境复制示例配置：

```bash
cp .env.example .env.staging
cp .env.example .env.prod
```

2. 编辑每个环境文件，填入您的 AWS 账户详细信息和特定于环境的首选项。

### 核心配置示例

#### 预发布配置（`.env.staging`）

```bash
# AWS 配置
AWS_ACCOUNT=<你的_aws_账户_id，例如 1234567890>
AWS_REGION=<你的_aws_区域，例如 us-east-1>

# 同步无服务器配置
SYNC_SERVERLESS_APP_NAME=SyncServerless
SYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_HANDLER=web_handler.handler

# （可选）同步无服务器的自定义域名
# SYNC_SERVERLESS_DOMAIN_NAME=<你的预发布域名，例如 api-staging.example.com>
# SYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<你的域名证书_arn，例如 arn:aws:acm:xxxx>

# 异步无服务器配置
ASYNC_SERVERLESS_APP_NAME=AsyncServerless
ASYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_WEB_LAMBDA_HANDLER=web_handler.handler
ASYNC_SERVERLESS_WORKER_LAMBDA_HANDLER=worker_handler.handler

# （可选）异步无服务器的自定义域名
# ASYNC_SERVERLESS_DOMAIN_NAME=<你的预发布域名，例如 jobs-staging.example.com>
# ASYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<你的域名证书_arn，例如 arn:aws:acm:xxxx>
```

#### 生产配置（`.env.prod`）

```bash
# AWS 配置
AWS_ACCOUNT=<你的_aws_账户_id，例如 1234567890>
AWS_REGION=<你的_aws_区域，例如 us-east-1>

# 同步无服务器配置
SYNC_SERVERLESS_APP_NAME=SyncServerless
SYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/sync-serverless/
SYNC_SERVERLESS_LAMBDA_HANDLER=web_handler.handler

# （可选）同步无服务器的自定义域名
# SYNC_SERVERLESS_DOMAIN_NAME=<你的生产域名，例如 api.example.com>
# SYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<你的域名证书_arn，例如 arn:aws:acm:xxxx>

# 异步无服务器配置
ASYNC_SERVERLESS_APP_NAME=AsyncServerless
ASYNC_SERVERLESS_LAMBDA_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_LAMBDA_LAYER_SOURCE_PATH=../examples/async-serverless/
ASYNC_SERVERLESS_WEB_LAMBDA_HANDLER=web_handler.handler
ASYNC_SERVERLESS_WORKER_LAMBDA_HANDLER=worker_handler.handler

# （可选）异步无服务器的自定义域名
# ASYNC_SERVERLESS_DOMAIN_NAME=<你的生产域名，例如 jobs.example.com>
# ASYNC_SERVERLESS_DOMAIN_CERTIFICATE_ARN=<你的域名证书_arn，例如 arn:aws:acm:xxxx>
```

### 配置参数

| 参数                         | 描述                                         | 必需 |
| ---------------------------- | -------------------------------------------- | ---- |
| `AWS_ACCOUNT`                | 您的 AWS 账户 ID                             | ✅   |
| `AWS_REGION`                 | 部署的 AWS 区域                              | ✅   |
| `*_APP_NAME`                 | 资源命名的应用程序名称                       | ✅   |
| `*_LAMBDA_SOURCE_PATH`       | Lambda 函数代码路径                          | ✅   |
| `*_LAMBDA_LAYER_SOURCE_PATH` | Lambda 层依赖路径（包含 `requirements.txt`） | ❌   |
| `*_LAMBDA_HANDLER`           | Lambda 函数处理器                            | ✅   |
| `*_DOMAIN_NAME`              | 自定义域名                                   | ❌   |
| `*_DOMAIN_CERTIFICATE_ARN`   | HTTPS 的 ACM 证书 ARN                        | ❌   |

## 部署

### 环境设置

1. 确保您的特定于环境的配置文件（`.env.staging` 和 `.env.prod`）已正确配置
2. 验证 AWS 凭证设置正确
3. 对于自定义域名支持，确保您有有效的 ACM 证书

### 部署命令

#### 同步无服务器部署

**预发布环境：**

```bash
yarn deploy-sync-serverless:staging
```

**生产环境：**

```bash
yarn deploy-sync-serverless:prod
```

#### 异步无服务器部署

**预发布环境：**

```bash
yarn deploy-async-serverless:staging
```

**生产环境：**

```bash
yarn deploy-async-serverless:prod
```

**注意：** 确保在部署前正确配置了您的 AWS 凭证。部署过程将使用您的 `.env.staging` 或 `.env.prod` 文件中的特定于环境的配置。

## API 使用

### 同步无服务器 API

同步无服务器部署创建一个简单的 REST API：

- **GET /** - 带依赖验证的 Hello world
- **POST /** - 带依赖验证的 Hello world

示例响应：

```json
{
  "message": "Hello from Sync Serverless Lambda!",
  "data": {
    "timestamp": "2025-08-15T10:21:01.218565",
    "dependencies": {
      "requests": "requests 2.31.0 loaded successfully"
    },
    "event": { ... }
  }
}
```

### 异步无服务器 API

异步无服务器部署创建一个作业处理 API：

- **POST /jobs** - 创建新作业
- **GET /jobs/{job_id}** - 获取作业状态和结果

#### 创建作业

```bash
curl -X POST https://your-api-url/jobs \
  -H "Content-Type: application/json" \
  -d '{"task": "example_task", "data": {"key": "value"}}'
```

响应：

```json
{
  "message": "Job created and queued for processing",
  "data": {
    "job": {
      "job_id": "fb2e9eba-2f9f-4bc1-8d49-a52b8696b785",
      "status": "PENDING",
      "payload": "{\"task\": \"example_task\", \"data\": {\"key\": \"value\"}}",
      "created_at": "2025-08-15T10:22:16.367899+00:00",
      "updated_at": "2025-08-15T10:22:16.367899+00:00"
    }
  }
}
```

#### 检查作业状态

```bash
curl https://your-api-url/jobs/{job_id}
```

响应：

```json
{
  "message": "Job status retrieved",
  "data": {
    "job": {
      "payload": "{\"task\": \"example_task\", \"data\": {\"key\": \"value\"}}",
      "updated_at": "2025-08-15T10:22:42.326003+00:00",
      "result": {
        "input_data": "{\"task\": \"example_task\", \"data\": {\"key\": \"value\"}}",
        "processed_at": "2025-08-15T10:22:42.325973+00:00",
        "source": "processor",
        "processing_time_seconds": "25.87405810393897",
        "output_data": {
          "message": "Job completed successfully",
          "character_count": "50"
        }
      },
      "created_at": "2025-08-15T10:22:16.367899+00:00",
      "job_id": "fb2e9eba-2f9f-4bc1-8d49-a52b8696b785",
      "status": "SUCCEEDED"
    }
  }
}
```

## 创建的 AWS 资源

部署后，将在您的 AWS 账户中创建以下主要资源：

### 同步无服务器资源

- **CloudFormation 堆栈** - 基础设施管理
- **Lambda 函数** - API 请求处理器
- **Lambda 层** - Python 依赖（可选）
- **API Gateway** - REST API 端点
- **CloudWatch 日志** - 函数执行日志
- **Route 53 记录** - 自定义域名配置（如果启用）

### 异步无服务器资源

- **CloudFormation 堆栈** - 基础设施管理
- **Lambda 函数** - Web 处理器和工作器处理器
- **Lambda 层** - Python 依赖（可选）
- **API Gateway** - REST API 端点
- **SQS 队列** - 作业处理队列
- **SQS 死信队列** - 失败作业处理
- **DynamoDB 表** - 作业状态存储
- **CloudWatch 日志** - 函数执行日志
- **Route 53 记录** - 自定义域名配置（如果启用）

CloudFormation 示例截图（异步无服务器）：

![CloudFormation 堆栈截图](./examples/async-cloudformation-screenshot.png)

## 访问您的应用程序

您可以通过以下方式访问已部署的无服务器应用程序：

- **API Gateway 域名：** API 端点 URL 显示在 CloudFormation 输出中。例如：

  ![API Gateway URL 示例](./examples/async-api-gateway-url-screenshot.png)

  在 AWS CloudFormation 控制台中，导航到您的堆栈（例如，`AsyncServerless-Staging` 或 `SyncServerless-Staging`）。输出选项卡将在"ApiGatewayDefaultUrl"下显示 API Gateway URL，如上所示。

- **自定义域名（如果配置）：** `https://{your-api-domain-name}`

## 开发

### 添加自定义逻辑

1. **同步模式**：修改 `examples/sync-serverless/web_handler.py`，或使用单独的仓库维护处理器实现并修改 `.env.[stage]` 中的源路径（推荐）
2. **异步模式**：修改 `examples/async-serverless/web_handler.py` 和 `examples/async-serverless/worker_handler.py`，或使用单独的仓库维护处理器实现并修改 `.env.[stage]` 中的源路径（推荐）

## 清理

要删除所有已部署的资源，建议在 AWS 控制台 UI 中删除 CloudFormation 堆栈。

## 许可证

MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。
