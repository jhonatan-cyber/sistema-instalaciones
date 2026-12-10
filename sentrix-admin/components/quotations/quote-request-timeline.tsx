"use client"

import { useState } from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  
  User,
  FileText,
  MessageSquare,
  
  
  Package,
  Phone,
  
  Building2,
  Calendar,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
type QuoteRequestRecord = {
  id: string;
  code: string;
  quotationId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerAddress: string | null;
  company: string | null;
  projectType: string;
  installationRequired: boolean;
  status: string;
  source: string;
  notes: string | null;
  statusNotes: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: Array<{ subtotal: number }>;
  processedBy?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
}

interface TimelineEvent {
  id: string
  type: 'created' | 'status_changed' | 'quotation_generated' | 'contacted'
  timestamp: Date
  title: string
  description: string
  icon: React.ReactNode
  iconColor: string
  user?: {
    firstName: string
    lastName: string
  }
  metadata?: {
    source?: string;
    itemsCount?: number;
    totalAmount?: number;
    quotationId?: string;
  }
}

interface QuoteRequestTimelineProps {
  request: QuoteRequestRecord
  className?: string
}

export function QuoteRequestTimeline({ request, className }: QuoteRequestTimelineProps) {
  const [showAllEvents, setShowAllEvents] = useState(false)

  const timelineEvents: TimelineEvent[] = [
    {
      id: 'created',
      type: 'created' as const,
      timestamp: new Date(request.createdAt),
      title: 'Solicitud Creada',
      description: `Solicitud recibida desde ${request.source === 'storefront' ? 'tienda online' : request.source}`,
      icon: <Package className="h-4 w-4" />,
      iconColor: 'text-blue-600',
      metadata: {
        source: request.source,
        itemsCount: request.items.length,
        totalAmount: request.items.reduce((sum: number, item: { subtotal: number }) => sum + item.subtotal, 0)
      }
    },
    ...(request.processedAt ? [{
      id: 'processed',
      type: 'status_changed' as const,
      timestamp: new Date(request.processedAt),
      title: 'Inicio de Gestión',
      description: 'La solicitud comenzó a ser procesada por el equipo comercial',
      icon: <User className="h-4 w-4" />,
      iconColor: 'text-amber-600',
      user: request.processedBy || undefined
    }] : []),
    ...(request.quotationId ? [{
      id: 'quotation',
      type: 'quotation_generated' as const,
      timestamp: new Date(request.updatedAt), // Asumimos que se generó al actualizar
      title: 'Cotización Generada',
      description: 'Se ha generado una cotización formal para esta solicitud',
      icon: <FileText className="h-4 w-4" />,
      iconColor: 'text-green-600',
      metadata: { quotationId: request.quotationId }
    }] : []),
    ...(request.status === 'contacted' ? [{
      id: 'contacted',
      type: 'contacted' as const,
      timestamp: new Date(request.updatedAt),
      title: 'Cliente Contactado',
      description: 'Se ha establecido contacto con el cliente',
      icon: <Phone className="h-4 w-4" />,
      iconColor: 'text-purple-600'
    }] : [])
  ].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

  const displayEvents = showAllEvents ? timelineEvents : timelineEvents.slice(-3)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'border-sky-200 bg-sky-50 text-sky-700'
      case 'in_progress': return 'border-amber-200 bg-amber-50 text-amber-700'
      case 'reviewing': return 'border-purple-200 bg-purple-50 text-purple-700'
      case 'quoted': return 'border-green-200 bg-green-50 text-green-700'
      case 'contacted': return 'border-indigo-200 bg-indigo-50 text-indigo-700'
      case 'closed': return 'border-emerald-200 bg-emerald-50 text-emerald-700'
      case 'rejected': return 'border-red-200 bg-red-50 text-red-700'
      default: return 'border-gray-200 bg-gray-50 text-gray-700'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'new': return 'Nueva'
      case 'in_progress': return 'En gestión'
      case 'reviewing': return 'En revisión'
      case 'quoted': return 'Cotizada'
      case 'contacted': return 'Contactado'
      case 'closed': return 'Cerrada'
      case 'rejected': return 'Rechazada'
      default: return status
    }
  }

  return (
    <Card className={cn("w-full", className)}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold">Línea de Tiempo</h3>
            <p className="text-sm text-muted-foreground">
              Seguimiento de eventos y cambios en la solicitud
            </p>
          </div>
          <Badge className={getStatusColor(request.status)}>
            {getStatusLabel(request.status)}
          </Badge>
        </div>

        {/* Información de contacto rápida */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <div className="text-sm">
              <p className="font-medium">{request.customerName}</p>
              <p className="text-muted-foreground">{request.customerEmail}</p>
            </div>
          </div>
          {request.customerPhone && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{request.customerPhone}</span>
            </div>
          )}
          {request.company && (
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{request.company}</span>
            </div>
          )}
        </div>

        {/* Línea de tiempo */}
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
          
          <div className="space-y-6">
            {displayEvents.map((event) => (
              <div key={event.id} className="relative flex items-start gap-4">
                <div className={cn(
                  "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 bg-background",
                  event.iconColor.replace('text-', 'border-')
                )}>
                  {event.icon}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium">{event.title}</p>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Fecha del evento: ${format(event.timestamp, "PPP 'a las' p", { locale: es })}`}>
                          <Calendar className="h-3 w-3" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{format(event.timestamp, "PPP 'a las' p", { locale: es })}</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-2">
                    {event.description}
                  </p>

                  {event.user && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <User className="h-3 w-3" />
                      <span>Procesado por: {event.user.firstName} {event.user.lastName}</span>
                    </div>
                  )}

                  {event.metadata && (
                    <div className="mt-2 space-y-1">
                      {event.metadata.source && (
                        <div className="text-xs text-muted-foreground">
                          Origen: {event.metadata.source === 'storefront' ? 'Tienda online' : event.metadata.source}
                        </div>
                      )}
                      {event.metadata.itemsCount && (
                        <div className="text-xs text-muted-foreground">
                          Items: {event.metadata.itemsCount} productos
                        </div>
                      )}
                      {event.metadata.totalAmount && (
                        <div className="text-xs text-muted-foreground">
                          Total: {new Intl.NumberFormat("es-BO", {
                            style: "currency",
                            currency: "BOB",
                          }).format(event.metadata.totalAmount)}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground mt-1">
                    {format(event.timestamp, "dd MMM yyyy, HH:mm", { locale: es })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Botón para mostrar más eventos */}
        {timelineEvents.length > 3 && (
          <div className="mt-6 text-center">
            <Button
              variant="outline"
              onClick={() => setShowAllEvents(!showAllEvents)}
            >
              {showAllEvents ? 'Mostrar menos' : `Mostrar todos (${timelineEvents.length})`}
            </Button>
          </div>
        )}

        {/* Notas de estado */}
        {request.statusNotes && (
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-2">
              <MessageSquare className="h-4 w-4 text-amber-600 mt-0.5" />
              <div>
                <p className="font-medium text-amber-800">Notas de seguimiento</p>
                <p className="text-sm text-amber-700 mt-1">{request.statusNotes}</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
