/**
 * Logger 核心实现
 *
 * 特性：
 * - 双重输出：终端彩色 + 文件 JSONL
 * - 日志级别过滤
 * - 子 logger 支持
 */

import * as fs from 'node:fs'
import * as path from 'node:path'
import stripAnsi from 'strip-ansi'
import { formatTerminal, formatJsonl } from './formatters.js'
import type { Logger, LoggerOptions, LogLevel, LogEntry } from './types.js'

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

// 保存原始 console 方法
const originalConsole = {
  log: console.log,
  error: console.error,
  warn: console.warn,
  debug: console.debug,
}

/**
 * 创建 Logger 实例
 *
 * @example
 * const logger = createLogger({
 *   name: 'host-agent',
 *   logDir: './logs',
 *   level: 'info'
 * })
 *
 * logger.info('收到请求', { userId: '123' })
 */
export const createLogger = (options: LoggerOptions): Logger => {
  const { name, logDir = './logs', level = 'info' } = options

  // 确保日志目录存在
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true })
  }

  // 创建 JSONL 文件流
  const jsonlPath = path.join(logDir, `${name}.jsonl`)

  // 清空已存在的日志文件（每次启动重新开始）
  if (fs.existsSync(jsonlPath)) {
    fs.writeFileSync(jsonlPath, '')
  }

  const jsonlStream = fs.createWriteStream(jsonlPath, { flags: 'a' })

  const currentLevel = LOG_LEVELS[level]

  const log = (logLevel: LogLevel, msg: string, data?: Record<string, any>) => {
    // 日志级别过滤
    if (LOG_LEVELS[logLevel] < currentLevel) return

    // 从 data 中提取 traceId（显式传递）
    const traceId = data?.traceId

    // 从 data 中移除 traceId（避免重复输出）
    const restData = data ? Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'traceId')) : undefined

    const entry: LogEntry = {
      ts: new Date().toISOString(),
      level: logLevel,
      agent: name,
      traceId,
      msg,
      data: restData && Object.keys(restData).length > 0 ? restData : undefined,
    }

    // 终端输出（彩色）
    originalConsole.log(formatTerminal(entry))

    // 文件输出（JSONL）
    jsonlStream.write(formatJsonl(entry) + '\n')
  }

  const logger: Logger = {
    debug: (msg, data?) => log('debug', msg, data),
    info: (msg, data?) => log('info', msg, data),
    warn: (msg, data?) => log('warn', msg, data),
    error: (msg, data?) => log('error', msg, data),

    child: (module: string) =>
      createLogger({
        ...options,
        name: `${name}:${module}`,
      }),
  }

  // 启动日志
  logger.info(`Logger 已启动`, { logFile: jsonlPath })

  return logger
}

/**
 * 创建全局 Logger 并劫持 console
 *
 * 这个函数会：
 * 1. 创建 logger 实例
 * 2. 重写 console.log/error/warn 使其自动带上
 * 3. 同时输出到终端和 JSONL 文件
 *
 * @example
 * const logger = setupLogger({ name: 'host-agent' })
 *
 * // 之后可以继续使用 console.log，会自动带上 traceId
 * console.log('Hello')  // 会输出到终端和 JSONL 文件
 *
 * // 也可以使用 logger 获得更多控制
 * logger.info('Hello', { key: 'value' })
 */
export const setupLogger = (options: LoggerOptions): Logger => {
  const logger = createLogger(options)
  const { name, logDir = './logs' } = options

  // 创建传统 .log 文件流（保持向后兼容）
  const logPath = path.join(logDir, `${name}.log`)
  if (fs.existsSync(logPath)) {
    fs.writeFileSync(logPath, '')
  }
  const logStream = fs.createWriteStream(logPath, { flags: 'a' })

  // 创建 JSONL 文件流
  const jsonlPath = path.join(logDir, `${name}.jsonl`)
  const jsonlStream = fs.createWriteStream(jsonlPath, { flags: 'a' })

  // 重写 console 方法
  console.log = (...args: any[]) => {
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : String(arg))).join(' ')

    const entry: LogEntry = {
      ts: new Date().toISOString(),
      level: 'info',
      agent: name,
      msg: message,
    }

    // 终端输出
    originalConsole.log(formatTerminal(entry))

    // 传统 .log 文件
    const timestamp = new Date().toLocaleString('zh-CN', { hour12: false })
    logStream.write(`[${timestamp}] [LOG] ${stripAnsi(message)}\n`)

    // JSONL 文件
    jsonlStream.write(formatJsonl(entry) + '\n')
  }

  console.error = (...args: any[]) => {
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : String(arg))).join(' ')

    const entry: LogEntry = {
      ts: new Date().toISOString(),
      level: 'error',
      agent: name,
      msg: message,
    }

    originalConsole.error(formatTerminal(entry))

    const timestamp = new Date().toLocaleString('zh-CN', { hour12: false })
    logStream.write(`[${timestamp}] [ERROR] ${stripAnsi(message)}\n`)
    jsonlStream.write(formatJsonl(entry) + '\n')
  }

  console.warn = (...args: any[]) => {
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : String(arg))).join(' ')

    const entry: LogEntry = {
      ts: new Date().toISOString(),
      level: 'warn',
      agent: name,
      msg: message,
    }

    originalConsole.warn(formatTerminal(entry))

    const timestamp = new Date().toLocaleString('zh-CN', { hour12: false })
    logStream.write(`[${timestamp}] [WARN] ${stripAnsi(message)}\n`)
    jsonlStream.write(formatJsonl(entry) + '\n')
  }

  return logger
}
