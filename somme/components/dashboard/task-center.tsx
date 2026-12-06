"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Package,
  CreditCard,
  Wrench,
  ShoppingCart,
  TrendingUp,
  AlertCircle,
} from "lucide-react"
import type { DashboardOperationalAlert } from "@/lib/types"

interface TaskCenterProps {
  alerts: DashboardOperationalAlert[]
}

const SEVERITY_CONFIG = {
  high: {
    icon: AlertTriangle,
    badge: "destructive",
    label: "Urgente",
    borderColor: "border-l-red-500",
    bgColor: "bg-red-50 dark:bg-red-950/30",
  } as const,
  medium: {
    icon: Clock,
    badge: "secondary",
    label: "Pendiente",
    borderColor: "border-l-amber-500",
    bgColor: "bg-amber-50 dark:bg-amber-950/30",
  } as const,
  info: {
    icon: CheckCircle2,
    badge: "outline",
    label: "Info",
    borderColor: "border-l-blue-500",
    bgColor: "bg-blue-50 dark:bg-blue-950/30",
  } as const,
} as const

function getAlertIcon(id: string) {
  if (id.includes("stock") || id.includes("critical")) return Package
  if (id.includes("cash")) return CreditCard
  if (id.includes("install")) return Wrench
  if (id.includes("purchase")) return ShoppingCart
  if (id.includes("commission")) return TrendingUp
  return AlertCircle
}

export function TaskCenter({ alerts }: TaskCenterProps) {
  if (alerts.length === 0) {
    return (
      <Card>
        <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            Centro de Tareas
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
            <p className="text-sm font-medium">Todo al día</p>
            <p className="text-xs text-muted-foreground">
              No hay tareas pendientes que requieran atención
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Sort by severity: high → medium → info
  const severityOrder = { high: 0, medium: 1, info: 2 }
  const sorted = [...alerts].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  )

  // Group counts by severity
  const highCount = sorted.filter((a) => a.severity === "high").length
  const mediumCount = sorted.filter((a) => a.severity === "medium").length

  return (
    <Card>
      <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
        <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
          <AlertCircle className="h-4 w-4 text-primary" />
          Centro de Tareas
          <div className="flex items-center gap-1 ml-auto">
            {highCount > 0 && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                {highCount} urgente{highCount > 1 ? "s" : ""}
              </Badge>
            )}
            {mediumCount > 0 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {mediumCount} pendiente{mediumCount > 1 ? "s" : ""}
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-2">
        {sorted.map((alert) => {
          const config = SEVERITY_CONFIG[alert.severity]
          const Icon = getAlertIcon(alert.id)
          const SeverityIcon = config.icon

          return (
            <Link
              key={alert.id}
              href={alert.href || "#"}
              className={`flex items-start gap-3 p-3 rounded-lg border-l-4 ${config.borderColor} ${config.bgColor} hover:shadow-sm transition-all group`}
            >
              <div className="mt-0.5 shrink-0">
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-semibold truncate">{alert.title}</p>
                  <Badge
                    variant={config.badge as "destructive" | "secondary" | "outline"}
                    className="text-[10px] shrink-0"
                  >
                    <SeverityIcon className="h-2.5 w-2.5 mr-0.5" />
                    {config.label}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{alert.description}</p>
                {alert.metric !== undefined && (
                  <p className="text-xs font-mono font-semibold mt-1 text-foreground/70">
                    {alert.metric}
                  </p>
                )}
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0 mt-1 transition-colors" />
            </Link>
          )
        })}

        {sorted.length > 5 && (
          <p className="text-xs text-muted-foreground text-center pt-2">
            y {sorted.length - 5} tarea{sorted.length - 5 > 1 ? "s" : ""} más...
          </p>
        )}
      </CardContent>
    </Card>
  )
}
