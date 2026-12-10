export function reportOperationalEvent(input: {
  level: "info" | "warn" | "error" | "critical"
  category: string
  message: string
  route?: string
  metadata?: Record<string, unknown>
}) {
  if (typeof window === "undefined") return
  void fetch("/api/operations/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    keepalive: true,
    body: JSON.stringify(input),
  }).catch(() => undefined)
}
