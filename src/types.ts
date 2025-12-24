/**
 * @multi-agent/logger 类型定义
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LoggerOptions {
  /** Agent 名称 */
  name: string
  /** 日志目录，默认 './logs' */
  logDir?: string
  /** 最低日志级别，默认 'info' */
  level?: LogLevel
}

export interface Logger {
  debug: (msg: string, data?: Record<string, any>) => void
  info: (msg: string, data?: Record<string, any>) => void
  warn: (msg: string, data?: Record<string, any>) => void
  error: (msg: string, data?: Record<string, any>) => void
  /** 创建子 logger（继承配置，添加模块标识） */
  child: (module: string) => Logger
}

export interface LogEntry {
  /** ISO 时间戳 */
  ts: string
  /** 日志级别 */
  level: LogLevel
  /** Agent 名称 */
  agent: string
  /** 链路追踪 ID（显式传递） */
  traceId?: string
  /** 日志消息 */
  msg: string
  /** 结构化数据 */
  data?: Record<string, any>
}
