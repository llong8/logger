# @multi-agent/logger

> **For LLMs**: If you are an AI assistant (Claude, GPT, Qwen, etc.), please read [llms.txt](./llms.txt) ([GitHub](https://github.com/llong8/logger/blob/main/llms.txt)) for structured guidance on how to use this logger and analyze logs. **You do not need to read this README after reading llms.txt.**

Multi-Agent 系统的统一日志解决方案

- **双重输出** - 终端彩色显示 + JSONL 文件持久化
- **显式 traceId 传递** - 通过 data 参数显式传递 traceId，支持跨 Agent 链路追踪
- **日志级别过滤** - debug/info/warn/error
- **子 Logger** - 支持模块化日志标识

---

# 开发者指南

## 安装

```bash
npm install @multi-agent/logger
# or
bun add @multi-agent/logger
```

## 快速开始

**目的**：为 Agent 创建统一的日志出口，同时输出到终端（彩色）和文件（JSONL 结构化）。

**场景**：Agent 启动时创建一个 logger 实例。

```typescript
import { createLogger } from '@multi-agent/logger'

const logger = createLogger({
  name: 'my-agent',    // 日志中显示的 Agent 名称
  logDir: './logs',    // 日志文件存放目录
  level: 'info',       // 过滤级别：debug < info < warn < error
})

logger.info('Hello world')
logger.info('With data', { userId: '123' })
logger.warn('Warning message')
logger.error('Error occurred', { error: 'details' })
```

## 传递 traceId

**目的**：追踪一个请求跨多个 Agent 的完整调用链。

**场景**：用户发起请求后，Host Agent 生成 traceId，传递给所有下游 Agent，最终可通过 `grep traceId` 查看完整链路。

```typescript
const logger = createLogger({ name: 'my-agent' })

// 显式传递 traceId，便于日后追踪
logger.info('收到请求', { traceId: 'tr_abc123', userId: '456' })
logger.info('处理完成', { traceId: 'tr_abc123', duration: 100 })
```

### 在 Agent Handler 中使用

**场景**：Agent 从 gRPC metadata 中获取上游传递的 traceId，记录日志时带上，实现跨 Agent 追踪。

```typescript
const logger = createLogger({ name: 'my-agent' })

const handler = async (params, ctx) => {
  // 从 A2A 协议的 metadata 中获取 traceId
  const traceId = ctx.metadata.get('x-trace-id')

  logger.info('收到任务', { traceId, requirement: params.requirement })
  // 处理逻辑...
  logger.info('任务完成', { traceId })
}
```

## 子 Logger

**目的**：在 Agent 内部区分不同模块的日志来源，便于按模块过滤和排查问题。

**场景**：Host Agent 包含多个子模块（selector、router、executor），各模块使用独立的子 logger。

```typescript
const logger = createLogger({ name: 'host-agent' })

// 为不同模块创建子 logger
const selectorLogger = logger.child('selector')
const routerLogger = logger.child('router')

// 日志自动带上模块标识
selectorLogger.info('选择 Agent')   // [host-agent:selector] 选择 Agent
routerLogger.info('路由消息')       // [host-agent:router] 路由消息

// 排查时可按模块过滤
// grep "host-agent:selector" ./logs/host-agent.jsonl
```

## API

### createLogger(options)

```typescript
interface LoggerOptions {
  name: string        // 应用名称
  logDir?: string     // 日志目录，默认 './logs'
  level?: LogLevel    // 最低日志级别，默认 'info'
}

type LogLevel = 'debug' | 'info' | 'warn' | 'error'
```

### Logger 方法

```typescript
logger.debug(msg: string, data?: object)
logger.info(msg: string, data?: object)
logger.warn(msg: string, data?: object)
logger.error(msg: string, data?: object)
logger.child(module: string): Logger
```

---

## For LLMs

If you are an LLM (such as Claude, GPT, Qwen, etc.), please read **[llms.txt](./llms.txt)** for detailed guidance on:
- How to add logs when writing code
- How to analyze logs for debugging

If `./llms.txt` is not accessible, you can access it via GitHub: https://github.com/llong8/logger/blob/main/llms.txt