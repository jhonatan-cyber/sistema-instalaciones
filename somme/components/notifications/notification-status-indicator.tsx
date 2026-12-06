"use client"

import { Bell, BellOff, BellRing } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useNotificationStatus } from "@/hooks/use-notification-status"
import { useEffect, useState } from "react"

interface NotificationStatusIndicatorProps {
  showLabel?: boolean
  size?: "sm" | "md" | "lg"
  onClick?: () => void
}

export function NotificationStatusIndicator({ 
  showLabel = false, 
  size = "md",
  onClick
}: NotificationStatusIndicatorProps) {
  const { status } = useNotificationStatus()
  const [isTouchDevice, setIsTouchDevice] = useState(false)

  useEffect(() => {
    // Detectar si es dispositivo táctil - múltiples métodos para mejorar compatibilidad
    const detectTouch = () => {
      const hasTouch = 'ontouchstart' in window || 
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      setIsTouchDevice(hasTouch)
    }
    
    detectTouch()
    
    // También verificar al cambiar el tamaño de pantalla (por si cambia orientación)
    window.addEventListener('resize', detectTouch)
    return () => window.removeEventListener('resize', detectTouch)
  }, [])

  if (!status.isSupported) {
    return null
  }

  const getStatusInfo = () => {
    if (status.permission === "denied") {
      return {
        icon: BellOff,
        color: "text-red-500",
        bgColor: "bg-red-500/10",
        label: "Bloqueadas",
        tooltip: "Las notificaciones están bloqueadas. Puedes habilitarlas desde la configuración del navegador."
      }
    }

    if (status.isActive) {
      return {
        icon: BellRing,
        color: "text-green-500",
        bgColor: "bg-green-500/10",
        label: "Activas",
        tooltip: "Las notificaciones push están activas. Recibirás alertas en tiempo real."
      }
    }

    return {
      icon: Bell,
      color: "text-yellow-500",
      bgColor: "bg-yellow-500/10",
      label: "Inactivas",
      tooltip: "Las notificaciones no están configuradas. Toca para activarlas."
    }
  }

  const statusInfo = getStatusInfo()
  const IconComponent = statusInfo.icon

  const iconSize = size === "sm" ? 16 : size === "lg" ? 24 : 20

  const indicatorContent = (
    <div 
      className={`flex items-center gap-2 ${statusInfo.bgColor} rounded-full px-2 py-1 ${
        onClick && !status.isActive ? 'cursor-pointer active:opacity-70 transition-opacity' : ''
      }`}
    >
      <IconComponent 
        size={iconSize} 
        className={statusInfo.color}
      />
      {showLabel && (
        <span className={`text-xs font-medium ${statusInfo.color}`}>
          {statusInfo.label}
        </span>
      )}
    </div>
  )

  // Si hay onClick, renderizar como botón para mejor soporte táctil/click
  if (onClick) {
    return (
      <button 
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onClick()
        }}
        disabled={status.isActive}
        className="flex items-center justify-center bg-transparent border-none p-0 m-0 touch-manipulation cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ touchAction: 'manipulation' }}
        type="button"
        aria-label={statusInfo.label}
      >
        {indicatorContent}
      </button>
    )
  }

  // Modo desktop: usar tooltip
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          {indicatorContent}
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-sm">{statusInfo.tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}