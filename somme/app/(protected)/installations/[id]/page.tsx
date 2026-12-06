"use client"
import { logger } from "@/lib/server/logger";

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Calendar, User, MapPin, Phone, Package, AlertTriangle } from "lucide-react"
import { apiFetchJson } from "@/lib/api-config"
import { formatCurrency, formatDate } from "@/lib/format-utils"
import { toast } from "sonner"
import type { InstallationRow, Sale } from "@/lib/types"
import { InstallationDetailsDialog } from "@/components/installations/installation-details-dialog"
import {
  getInstallationStatusColor,
  getInstallationStatusLabel,
  normalizeInstallationStatus,
} from "@/components/installations/installation-status"
export default function InstallationDetailPage() {
  const params = useParams()
  const router = useRouter()
  const installationId = params.id as string

  const [installation, setInstallation] = useState<Sale | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [detailsOpen, setDetailsOpen] = useState(false)

  useEffect(() => {
    loadInstallation()
  }, [installationId])

  const loadInstallation = async () => {
    try {
      setIsLoading(true)
      const data = await apiFetchJson<InstallationRow>(`/api/installations/${installationId}`)

      const mappedInstallation: Sale = {
        id: data.saleId || data.id,
        installationId: data.id,
        clientId: data.clientId || data.sale?.clientId || null,
        installationStatus: data.status,
        installationScheduledAt: data.scheduledAt,
        installationDetails: data.installationDetails || data.notes || undefined,
        workToDo: data.workToDo || undefined,
        extraChargesApplicable: data.extraChargesApplicable || false,
        extraChargesNote: data.extraChargesNote || undefined,
        total: data.sale?.total || 0,
        subtotal: data.sale?.subtotal || 0,
        tax: data.sale?.tax || 0,
        discount: data.sale?.discount || 0,
        installationCost: data.installationCost || 0,
        installerCommission: data.installerCommission || 0,
        items: data.sale?.items || [],
        clientName: data.clientName,
        clientPhone: data.clientPhone,
        clientAddress: data.clientAddress,
        client: data.client || undefined,
        vehicleId: data.vehicleId || undefined,
        vehicle: data.vehicle || undefined,
        installers: data.installers || [],
        installerName:
          data.installers && data.installers.length > 0
            ? data.installers
                .map((installer) => `${installer.firstName} ${installer.lastName}`)
                .join(", ")
            : undefined,
        date: data.sale?.date || data.scheduledAt || new Date(),
        createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
        status: data.sale?.status || "instalacion_manual",
        paymentMethod: data.sale?.paymentMethod || "N/A",
        sellerUserId: data.sale?.sellerUserId || "",
      }

      setInstallation(mappedInstallation)
    } catch (error) {
      logger.error("Error cargando instalación:", error)
      toast.error("Error al cargar la instalación")
      router.push("/installations")
    } finally {
      setIsLoading(false)
    }
  }

  const handleScheduleSuccess = () => {
    loadInstallation()
  }

  const handleDetailsSuccess = () => {
    setDetailsOpen(false)
    loadInstallation()
  }

  if (isLoading) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    )
  }

  if (!installation) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-lg font-semibold mb-4">Instalación no encontrada</div>
        <Button onClick={() => router.push("/installations")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Instalaciones
        </Button>
      </div>
    )
  }

  const getStatusBadge = (status?: string) => {
    return (
      <Badge variant="outline" className={getInstallationStatusColor(status)}>
        {getInstallationStatusLabel(status)}
      </Badge>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/installations")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Instalación #{installation.id}</h1>
            <p className="text-muted-foreground">Venta: #{installation.id}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {normalizeInstallationStatus(installation.installationStatus) !== "completada" && (
            <Button
              onClick={() => router.push(`/installations/${installationId}/edit`)}
              variant={installation.installationScheduledAt ? "outline" : "default"}
            >
              <Calendar className="mr-2 h-4 w-4" />
              {installation.installationScheduledAt ? "Reprogramar" : "Programar"}
            </Button>
          )}
          <Button onClick={() => setDetailsOpen(true)} variant="outline">
            Ver Detalles
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Información General */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Información General
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Estado</label>
              <div className="mt-1">
                {getStatusBadge(installation.installationStatus)}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">Monto Total</label>
              <div className="text-lg font-semibold mt-1">
                {formatCurrency(installation.total)}
              </div>
            </div>

            {installation.installationScheduledAt && (
              <div>
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Fecha Programada
                </label>
                <div className="text-lg font-semibold mt-1">
                  {formatDate(installation.installationScheduledAt)}
                </div>
              </div>
            )}

            {installation.installerName && (
              <div>
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Instalador
                </label>
                <div className="mt-1">{installation.installerName}</div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Información del Cliente */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Información del Cliente
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Nombre</label>
              <div className="mt-1 text-lg font-semibold">
                {installation.clientName || 
                  (installation.client ? `${installation.client.firstName} ${installation.client.lastName}`.trim() : "N/A")}
              </div>
            </div>

            {(installation.clientPhone || installation.client?.phone) && (
              <div>
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Teléfono
                </label>
                <div className="mt-1">
                  {installation.clientPhone || installation.client?.phone}
                </div>
              </div>
            )}

            {(installation.clientAddress || installation.client?.address) && (
              <div>
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Dirección
                </label>
                <div className="mt-1">
                  {installation.clientAddress || installation.client?.address}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Productos */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Productos
            </CardTitle>
          </CardHeader>
          <CardContent>
            {installation.items && installation.items.length > 0 ? (
              <div className="space-y-3">
                {installation.items.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="font-medium">{item.product?.name || "Producto"}</div>
                      <div className="text-sm text-muted-foreground">
                        Cantidad: {item.quantity}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">
                        {formatCurrency(item.price * item.quantity)}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatCurrency(item.price)} c/u
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground">No hay productos</div>
            )}
          </CardContent>
        </Card>

        {/* Detalles de Instalación */}
        {installation.installationDetails && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Detalles de Instalación</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {installation.installationDetails}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Trabajos a Realizar */}
        {installation.workToDo && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Trabajos a Realizar</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {installation.workToDo}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Aviso de Cobro Extra */}
        {installation.extraChargesApplicable && (
          <Card className="md:col-span-2 border-amber-300 dark:border-amber-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
                Aviso de Cobro Extra
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md p-3">
                Cualquier trabajo o material adicional fuera del presupuesto será cotizado y
                cobrado por separado.
                {installation.extraChargesNote && (
                  <span className="block mt-1 font-medium">
                    {installation.extraChargesNote}
                  </span>
                )}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialogs */}
      {detailsOpen && installation && (
        <InstallationDetailsDialog
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          sale={installation}
          onUpdateStatus={() => handleDetailsSuccess()}
        />
      )}
    </div>
  )
}
