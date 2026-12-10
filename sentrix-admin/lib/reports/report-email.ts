import { REPORT_XLSX_MIME_TYPE } from "./report-file"

const RESEND_EMAILS_URL = "https://api.resend.com/emails"

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]!)
}

export async function sendReportEmail(input: {
  to: string
  reportName: string
  filename: string
  content: Buffer
}): Promise<{ messageId?: string }> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.REPORTS_FROM_EMAIL
  if (!apiKey || !from) {
    throw new Error("El envío de correo no está configurado. Define RESEND_API_KEY y REPORTS_FROM_EMAIL.")
  }

  const response = await fetch(RESEND_EMAILS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: `Reporte generado: ${input.reportName}`,
      text: `Adjuntamos el reporte ${input.reportName} generado por Somme.`,
      html: `<p>Adjuntamos el reporte <strong>${escapeHtml(input.reportName)}</strong> generado por Somme.</p>`,
      attachments: [{
        filename: input.filename,
        content: input.content.toString("base64"),
        content_type: REPORT_XLSX_MIME_TYPE,
      }],
    }),
  })

  const responseBody = await response.json().catch(() => ({})) as { id?: string; message?: string; error?: string }
  if (!response.ok) {
    throw new Error(responseBody.message || responseBody.error || `El proveedor de correo respondió HTTP ${response.status}.`)
  }

  return { messageId: responseBody.id }
}