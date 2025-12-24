/**
 * 日志格式化器
 */

import type { LogEntry, LogLevel } from './types.js'

const COLORS: Record<LogLevel | 'reset' | 'dim', string> = {
  debug: '\x1b[90m', // 灰色
  info: '\x1b[36m', // 青色
  warn: '\x1b[33m', // 黄色
  error: '\x1b[31m', // 红色
  reset: '\x1b[0m',
  dim: '\x1b[90m',
}

const LEVEL_LABELS: Record<LogLevel, string> = {
  debug: 'DEBUG',
  info: 'INFO ',
  warn: 'WARN ',
  error: 'ERROR',
}

/**
 * 终端彩色格式
 * 格式: [时间] [级别] [agent] [traceId] 消息 {数据}
 */
export const formatTerminal = (entry: LogEntry): string => {
  const { ts, level, agent, traceId, msg, data } = entry
  const time = ts.replace('T', ' ').substring(0, 19)
  const color = COLORS[level]

  let output = `${color}[${time}]${COLORS.reset} `
  output += `${color}[${LEVEL_LABELS[level]}]${COLORS.reset} `
  output += `${COLORS.dim}[${agent}]${COLORS.reset}`

  if (traceId) {
    output += ` ${COLORS.dim}[${traceId}]${COLORS.reset}`
  }

  output += ` ${msg}`

  if (data && Object.keys(data).length > 0) {
    output += ` ${COLORS.dim}${JSON.stringify(data)}${COLORS.reset}`
  }

  return output
}

/**
 * JSON Lines 格式（给文件和 LLM 用）
 * 每行一条完整的 JSON 对象
 */
export const formatJsonl = (entry: LogEntry): string => {
  // 移除 undefined 字段
  const cleanEntry: Record<string, any> = {
    ts: entry.ts,
    level: entry.level,
    agent: entry.agent,
  }

  if (entry.traceId) {
    cleanEntry.traceId = entry.traceId
  }

  cleanEntry.msg = entry.msg

  if (entry.data && Object.keys(entry.data).length > 0) {
    cleanEntry.data = entry.data
  }

  return JSON.stringify(cleanEntry)
}
