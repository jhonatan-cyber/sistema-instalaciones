/**
 * Get client IP from request headers
 * Stays here because it depends on Request object (HTTP — not pure domain)
 */
function validateIP(ip: string): boolean {
  if (!ip) return false
  const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/
  if (!ipPattern.test(ip)) return false
  const octets = ip.split(".").map(Number)
  return octets.every((octet) => octet >= 0 && octet <= 255)
}

export function getClientIP(request?: Request): string {
  if (!request) return "127.0.0.1"

  const forwardedFor = request.headers.get("x-forwarded-for")
  const realIP = request.headers.get("x-real-ip")
  const cfIP = request.headers.get("cf-connecting-ip")

  if (forwardedFor) {
    const ip = forwardedFor.split(",")[0].trim()
    if (validateIP(ip)) return ip
  }

  if (realIP && validateIP(realIP)) return realIP
  if (cfIP && validateIP(cfIP)) return cfIP

  return "127.0.0.1"
}
