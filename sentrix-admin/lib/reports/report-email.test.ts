import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { REPORT_XLSX_MIME_TYPE } from "./report-file"
import { sendReportEmail } from "./report-email"

const fetchMock = vi.fn()

describe("sendReportEmail", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "resend-test-key")
    vi.stubEnv("REPORTS_FROM_EMAIL", "Somme <reports@example.com>")
    vi.stubGlobal("fetch", fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("sends the generated Excel attachment through Resend", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: "email-1" }), { status: 200 }))

    await expect(sendReportEmail({
      to: "team@example.com",
      reportName: "Resumen semanal",
      filename: "resumen-semanal.xlsx",
      content: Buffer.from("excel-bytes"),
    })).resolves.toEqual({ messageId: "email-1" })

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const body = JSON.parse(String(options.body))
    expect(url).toBe("https://api.resend.com/emails")
    expect(options.headers).toMatchObject({ Authorization: "Bearer resend-test-key" })
    expect(body.to).toEqual(["team@example.com"])
    expect(body.attachments).toEqual([{
      filename: "resumen-semanal.xlsx",
      content: Buffer.from("excel-bytes").toString("base64"),
      content_type: REPORT_XLSX_MIME_TYPE,
    }])
  })

  it("fails clearly when the email provider is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "")

    await expect(sendReportEmail({
      to: "team@example.com",
      reportName: "Resumen semanal",
      filename: "resumen-semanal.xlsx",
      content: Buffer.from("excel-bytes"),
    })).rejects.toThrow("RESEND_API_KEY y REPORTS_FROM_EMAIL")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("surfaces provider errors", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "Invalid sender" }), { status: 422 }))

    await expect(sendReportEmail({
      to: "team@example.com",
      reportName: "Resumen semanal",
      filename: "resumen-semanal.xlsx",
      content: Buffer.from("excel-bytes"),
    })).rejects.toThrow("Invalid sender")
  })
})