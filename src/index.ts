/**
 * @multi-agent/logger
 *
 * Multi-Agent 日志系统，支持：
 * - JSONL 结构化日志（便于 grep）
 * - 终端彩色输出
 * - 日志级别过滤
 *
 * @example
 * import { createLogger } from '@multi-agent/logger'
 *
 * const logger = createLogger({ name: 'host-agent', logDir: './logs' })
 *
 * logger.info('收到请求', { traceId: ctx.metadata.get('x-trace-id'), userId: '123' })
 */

// 类型
export type { Logger, LoggerOptions, LogLevel, LogEntry } from './types.js'

// Logger
export { createLogger, setupLogger } from './logger.js'

// Formatters
export { formatTerminal, formatJsonl } from './formatters.js'
