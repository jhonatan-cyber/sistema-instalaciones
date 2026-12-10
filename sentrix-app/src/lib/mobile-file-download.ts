import { File, Paths } from "expo-file-system"
import * as Sharing from "expo-sharing"
import { Platform } from "react-native"
import { MobileApiError, getApiBaseUrl } from "./api-client"

function safeFilename(filename: string): string {
  return filename.replace(/[\\/:*?"<>|]/g, "_").trim() || "reporte.xlsx"
}

function filenameFromDisposition(value: string | null): string | null {
  if (!value) return null
  const encoded = value.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  if (encoded) {
    try {
      return decodeURIComponent(encoded)
    } catch {
      return encoded
    }
  }
  return value.match(/filename="?([^";]+)"?/i)?.[1] ?? null
}

export async function downloadMobileFile(token: string, path: string, filename?: string): Promise<void> {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) throw new MobileApiError("Configura EXPO_PUBLIC_API_URL para conectar con SENTRIX.", 0, "configuration")

  let response: Response
  try {
    response = await fetch(`${baseUrl}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  } catch {
    throw new MobileApiError("No se pudo conectar con SENTRIX. Comprueba tu conexión.", 0, "network")
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: unknown } | null
    throw new MobileApiError(typeof body?.error === "string" ? body.error : "No se pudo descargar el archivo.", response.status)
  }

  const contentType = response.headers.get("content-type")?.split(";")[0] || "application/octet-stream"
  const bytes = new Uint8Array(await response.arrayBuffer())
  const finalFilename = safeFilename(filename ?? filenameFromDisposition(response.headers.get("content-disposition")) ?? "download.bin")

  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([bytes], { type: contentType }))
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = finalFilename
    anchor.click()
    URL.revokeObjectURL(url)
    return
  }

  const file = new File(Paths.cache, `${Date.now()}-${finalFilename}`)
  file.create({ intermediates: true, overwrite: true })
  file.write(bytes)
  if (!await Sharing.isAvailableAsync()) {
    throw new Error("El archivo se guardó temporalmente, pero no hay una aplicación disponible para compartirlo.")
  }
  await Sharing.shareAsync(file.uri, { mimeType: contentType, dialogTitle: finalFilename })
}

export async function downloadMobileDatabaseBackup(token: string): Promise<void> {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) throw new MobileApiError("Configura EXPO_PUBLIC_API_URL para conectar con SENTRIX.", 0, "configuration")

  if (Platform.OS === "web") {
    await downloadMobileFile(token, "/api/admin/database/backup")
    return
  }

  const file = await File.downloadFileAsync(`${baseUrl}/api/admin/database/backup`, Paths.cache, {
    headers: { Authorization: `Bearer ${token}` },
    idempotent: true,
  })
  if (!await Sharing.isAvailableAsync()) {
    throw new Error("El backup se descargó temporalmente, pero no hay una aplicación disponible para compartirlo.")
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/octet-stream",
    dialogTitle: file.name,
  })
}