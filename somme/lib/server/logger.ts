type LogLevel = "debug" | "info" | "warn" | "error"

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

const configuredLevel = (process.env.LOG_LEVEL as LogLevel | undefined) ?? (
  process.env.NODE_ENV === "production" ? "warn" : "info"
)

function shouldLog(level: LogLevel) {
  return LEVEL_ORDER[level] >= (LEVEL_ORDER[configuredLevel] ?? LEVEL_ORDER.info)
}

function redact(value: unknown): unknown {
  if (!value || typeof value !== "object") return value

  if (Array.isArray(value)) return value.map(redact)

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, entry]) => {
      if (/secret|password|token|apikey|api_key|authorization|cookie/i.test(key)) {
        return [key, "[REDACTED]"]
      }

      return [key, redact(entry)]
    }),
  )
}

function formatMetadata(value: unknown): string {
  if (value instanceof Error) {
    return JSON.stringify({
      message: value.message,
      name: value.name,
      stack: value.stack,
      ...(value as unknown as Record<string, unknown>),
    })
  }
  return JSON.stringify(redact(value))
}

function write(level: LogLevel, message: string, metadata?: unknown) {
  if (!shouldLog(level)) return

  const payload = metadata === undefined
    ? message
    : `${message} ${formatMetadata(metadata)}`

  if (level === "error") {
    console.error(payload)
    return
  }

  if (level === "warn") {
    console.warn(payload)
    return
  }

  console.log(payload)
}

export const logger = {
  debug: (message: string, metadata?: unknown) => write("debug", message, metadata),
  info: (message: string, metadata?: unknown) => write("info", message, metadata),
  warn: (message: string, metadata?: unknown) => write("warn", message, metadata),
  error: (message: string, metadata?: unknown) => write("error", message, metadata),
}
