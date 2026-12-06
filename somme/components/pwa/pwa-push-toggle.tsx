"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Bell, BellOff, Loader2 } from "lucide-react"
import { usePWANotifications } from "@/lib/pwa-notifications"
import { toast } from "sonner"

export function PWAPushToggle() {
  const { subscribeToPush, requestPermission } = usePWANotifications()
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSupported, setIsSupported] = useState(false)

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      setIsSupported(true)
      void checkSubscription()
    }
  }, [])

  const checkSubscription = async () => {
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      setIsSubscribed(!!subscription)
    } catch {
      setIsSubscribed(false)
    }
  }

  const handleSubscribe = async () => {
    setIsLoading(true)
    try {
      const permission = await requestPermission()
      if (permission === "granted") {
        const success = await subscribeToPush()
        if (success) {
          setIsSubscribed(true)
          toast.success("Notificaciones activadas correctamente")
        } else {
          toast.error("Error al activar notificaciones")
        }
      } else {
        toast.error("Permiso de notificaciones denegado")
      }
    } catch {
      toast.error("Ocurrio un error inesperado")
    } finally {
      setIsLoading(false)
    }
  }

  if (!isSupported) return null

  return (
    <Button
      variant={isSubscribed ? "secondary" : "default"}
      size="sm"
      onClick={handleSubscribe}
      disabled={isSubscribed || isLoading}
      className="rounded-full"
    >
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : isSubscribed ? (
        <Bell className="mr-2 h-4 w-4" />
      ) : (
        <BellOff className="mr-2 h-4 w-4" />
      )}
      {isSubscribed ? "Notificaciones activadas" : "Activar notificaciones"}
    </Button>
  )
}
