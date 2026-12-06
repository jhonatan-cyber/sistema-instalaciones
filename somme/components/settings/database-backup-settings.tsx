"use client"

import { useMemo, useState } from "react"
import { AlertTriangle, Database, Download, Upload, ShieldAlert } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const RESTORE_CONFIRMATION = "RESTORE_DATABASE"

function normalizeConfirmationText(value: string) {
  return value.trim().toUpperCase()
}

function getErrorMessage(response: Response, fallback: string) {
  return response
    .json()
    .then((data) => data?.error || fallback)
    .catch(() => fallback)
}

function getFileNameFromDisposition(disposition: string | null) {
  if (!disposition) return null

  const match = disposition.match(/filename="?([^"]+)"?/i)
  return match?.[1] || null
}

export function DatabaseBackupSettings() {
  const { user } = useAuth()
  const [isCreatingBackup, setIsCreatingBackup] = useState(false)
  const [isRestoringBackup, setIsRestoringBackup] = useState(false)
  const [backupFile, setBackupFile] = useState<File | null>(null)
  const [confirmationText, setConfirmationText] = useState("")
  const [acknowledgeRestore, setAcknowledgeRestore] = useState(false)
  const [isRestoreDialogOpen, setIsRestoreDialogOpen] = useState(false)

  const backupLabel = useMemo(() => {
    if (!backupFile) return "Ningun archivo seleccionado"
    return `${backupFile.name} - ${(backupFile.size / (1024 * 1024)).toFixed(2)} MB`
  }, [backupFile])

  const handleCreateBackup = async () => {
    if (!user) {
      toast.error("Usuario no autenticado")
      return
    }

    setIsCreatingBackup(true)
    try {
      const response = await fetch("/api/admin/database/backup", {
        method: "GET",
      })

      if (!response.ok) {
        const errorMessage = await getErrorMessage(
          response,
          "No se pudo generar el backup",
        )
        toast.error("Error al generar backup", {
          description: errorMessage,
        })
        return
      }

      const blob = await response.blob()
      const downloadUrl = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = downloadUrl
      a.download =
        getFileNameFromDisposition(response.headers.get("Content-Disposition")) ||
        `somme-backup-${new Date().toISOString().split("T")[0]}.dump`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(downloadUrl)

      toast.success("Backup generado", {
        description: "El respaldo completo de la base de datos fue descargado",
      })
    } catch {
      toast.error("Error al generar backup")
    } finally {
      setIsCreatingBackup(false)
    }
  }

  const handleRestoreBackup = async () => {
    if (!user) {
      toast.error("Usuario no autenticado")
      return
    }

    if (!backupFile) {
      toast.error("Selecciona un archivo de backup")
      return
    }

    if (!acknowledgeRestore) {
      toast.error("Debes confirmar que entiendes el riesgo de restaurar")
      return
    }

    if (normalizeConfirmationText(confirmationText) !== RESTORE_CONFIRMATION) {
      toast.error(`Debes escribir ${RESTORE_CONFIRMATION} para confirmar`)
      return
    }

    setIsRestoreDialogOpen(true)
  }

  const confirmRestoreBackup = async () => {
    if (!user) {
      toast.error("No se encontro la sesion del usuario")
      return
    }

    setIsRestoringBackup(true)
    try {
      const formData = new FormData()
      formData.append("backupFile", backupFile as File)
      formData.append("confirmationText", normalizeConfirmationText(confirmationText))

      const response = await fetch("/api/admin/database/restore", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorMessage = await getErrorMessage(
          response,
          "No se pudo restaurar el backup",
        )
        toast.error("Error al restaurar backup", {
          description: errorMessage,
        })
        return
      }

      const result = await response.json()
      toast.success("Base de datos restaurada", {
        description: result?.message || "La restauracion termino correctamente",
      })
      setIsRestoreDialogOpen(false)
      setBackupFile(null)
      setConfirmationText("")
      setAcknowledgeRestore(false)
    } catch {
      toast.error("Error al restaurar backup")
    } finally {
      setIsRestoringBackup(false)
    }
  }

  return (
    <div className="space-y-6">
      <AlertDialog open={isRestoreDialogOpen} onOpenChange={setIsRestoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar restauracion de base de datos</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion reemplazara el estado actual de la base de datos con el
              respaldo seleccionado. El cambio no se puede deshacer automaticamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRestoringBackup}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault()
                void confirmRestoreBackup()
              }}
              disabled={isRestoringBackup}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isRestoringBackup ? "Restaurando..." : "Si, restaurar backup"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card className="border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5" />
            Operacion sensible
          </CardTitle>
          <CardDescription className="text-amber-800/90 dark:text-amber-200/80">
            El backup es seguro. La restauracion reemplaza el estado actual de la base
            de datos y debe usarse con extremo cuidado.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Crear backup completo
            </CardTitle>
            <CardDescription>
              Genera un respaldo real de PostgreSQL usando <code>pg_dump</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Se descargara un archivo <code>.dump</code> con toda la base de datos,
              sin exponer credenciales ni datos de conexion.
            </p>
            <Button
              onClick={handleCreateBackup}
              disabled={isCreatingBackup}
              className="rounded-full"
            >
              {isCreatingBackup ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Generando...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Generar backup
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="border-red-200/80 dark:border-red-900/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300">
              <ShieldAlert className="h-5 w-5" />
              Restaurar backup
            </CardTitle>
            <CardDescription>
              Restaura un respaldo completo con <code>pg_restore</code> y sobreescribe
              los datos existentes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="backup-file">Archivo de backup</Label>
              <Input
                id="backup-file"
                type="file"
                accept=".dump,.backup,.tar,application/octet-stream"
                onChange={(event) => setBackupFile(event.target.files?.[0] || null)}
              />
              <p className="text-xs text-muted-foreground">{backupLabel}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="restore-confirmation">
                Escribe <code>{RESTORE_CONFIRMATION}</code> para confirmar
              </Label>
              <Input
                id="restore-confirmation"
                value={confirmationText}
                onChange={(event) => setConfirmationText(event.target.value)}
                placeholder={RESTORE_CONFIRMATION}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-100">
              <Checkbox
                id="restore-ack"
                checked={acknowledgeRestore}
                onCheckedChange={(checked) => setAcknowledgeRestore(Boolean(checked))}
                className="mt-1"
              />
              <Label htmlFor="restore-ack" className="cursor-pointer leading-6">
                Entiendo que esta accion puede sobrescribir la base actual y no se
                puede deshacer automaticamente.
              </Label>
            </div>

            <Button
              onClick={handleRestoreBackup}
              disabled={isRestoringBackup}
              variant="destructive"
              className="rounded-full"
            >
              {isRestoringBackup ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Restaurando...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Restaurar backup
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
