"use client"

import { useState, useEffect } from "react"
import { Bell, BellRing } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { usePWANotifications } from "@/lib/pwa-notifications"
import { useNotificationStatus } from "@/hooks/use-notification-status"
import { useEnableNotificationsDialog } from "@/hooks/use-enable-notifications-dialog"
import { useAutoNotifications } from "@/hooks/use-auto-notifications"
import { logger } from "@/lib/server/logger"

export function EnableNotificationsDialog() {
  const { isOpen, hideDialog } = useEnableNotificationsDialog()
  const [showDialog, setShowDialog] = useState(false)
  const { requestPermission, subscribeToPush } = usePWANotifications()
  const { refresh: refreshNotificationStatus } = useNotificationStatus()
  const { attempts, maxRetries } = useAutoNotifications({ enabled: false })
  const [hasSubscribed, setHasSubscribed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)


  const shouldShow = showDialog || isOpen

  useEffect(() => {

    const checkNotificationStatus = async () => {
      if (typeof window === "undefined" || !("Notification" in window)) return


      const hasSubscribedBefore = typeof window !== "undefined" && localStorage.getItem('notifications-subscribed') === 'true'
      if (hasSubscribedBefore) {
        setHasSubscribed(true)
        return
      }


      if (Notification.permission === "granted") {
        try {
          const registration = await navigator.serviceWorker.ready
          const subscription = await registration.pushManager.getSubscription()
          if (subscription) {

            setHasSubscribed(true)
            if (typeof window !== "undefined") {
              localStorage.setItem('notifications-subscribed', 'true')
            }
            return
          }
        } catch  {

        }
      }



      if (Notification.permission === "default") {
        const wasAutoActivated = localStorage.getItem('notifications-auto-activated') === 'true'
        const autoActivationFailed = attempts >= maxRetries && !wasAutoActivated

        if (autoActivationFailed) {
          const timer = setTimeout(() => {
            setShowDialog(true)
          }, 10000)
          return () => clearTimeout(timer)
        }
      }
    }

    checkNotificationStatus()
  }, [])

  const handleEnable = async () => {
    setIsLoading(true)
    setError(null)

    try {



      if (!('Notification' in window)) {
        throw new Error('Este navegador no soporta notificaciones')
      }

      if (!('serviceWorker' in navigator)) {
        throw new Error('Este navegador no soporta service workers')
      }




      try {
        const registrations = await navigator.serviceWorker.getRegistrations()


        if (registrations.length === 0) {

          try {
            const registration = await navigator.serviceWorker.register('/sw.js', {
              scope: '/'
            })



            if (registration.installing) {

              await Promise.race([
                new Promise((resolve) => {
                  const worker = registration.installing
                  const checkState = () => {
                    if (worker && worker.state === 'activated') {

                      resolve(true)
                    } else if (worker && worker.state === 'redundant') {

                      resolve(true)
                    }
                  }

                  if (worker) {
                    worker.addEventListener('statechange', checkState)
                    checkState()
                  } else {
                    resolve(true)
                  }
                }),
                new Promise((resolve) => setTimeout(() => {

                  resolve(true)
                }, 5000))
              ])
            } else if (registration.waiting) {


              registration.waiting.postMessage({ type: 'SKIP_WAITING' })
            }
          } catch (registerError) {
            logger.error('Error registrando service worker', { error: registerError })
            const errorMessage = registerError instanceof Error ? registerError.message : 'Error desconocido'
            throw new Error(`No se pudo registrar el service worker: ${errorMessage}`, {
              cause: registerError,
            })
          }
        }


        const registration = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Service Worker timeout - tardÃ³ mÃ¡s de 10 segundos')), 10000)
          )
        ]) as ServiceWorkerRegistration



        const permission = await requestPermission()


        if (permission !== "granted") {
          setError("Permisos de notificaciÃ³n denegados. Puedes habilitarlos desde la configuraciÃ³n del navegador.")
          return
        }



        const existingSubscription = await registration.pushManager.getSubscription()
        if (existingSubscription) {

          setHasSubscribed(true)
          setShowDialog(false)
          hideDialog()
          if (typeof window !== "undefined") {
            localStorage.setItem('notifications-subscribed', 'true')
          }


          refreshNotificationStatus()


          new Notification('Â¡Notificaciones ya estaban activas!', {
            body: 'Las notificaciones push ya estaban configuradas.',
            icon: '/icons/manifest-icon-192.maskable.png'
          })
          return
        }



        let subscribed;
        try {
          subscribed = await subscribeToPush()
        } catch (subscribeError) {
          logger.error('subscribeToPush lanzó error', { error: subscribeError })
          subscribed = false
        }


        if (subscribed) {

          setHasSubscribed(true)
          setError(null)
          setShowDialog(false)
          hideDialog()
          if (typeof window !== "undefined") {
            localStorage.setItem('notifications-subscribed', 'true')
          }


          refreshNotificationStatus()


          new Notification('Â¡Notificaciones activadas!', {
            body: 'Ahora recibirÃ¡s alertas importantes en tiempo real.',
            icon: '/icons/manifest-icon-192.maskable.png'
          })
        } else {


          if (typeof window !== "undefined") {
            localStorage.removeItem('notifications-subscribed')
          }
          setError("No se pudo completar la suscripciÃ³n. Verifica tu conexiÃ³n e intÃ©ntalo de nuevo.")

          refreshNotificationStatus()
        }
      } catch (swError) {
        logger.error('Error con service worker', { error: swError })
        const errorMessage = swError instanceof Error ? swError.message : 'Error desconocido'
        throw new Error(`Problema con service worker: ${errorMessage}`, {
          cause: swError,
        })
      }
    } catch (error) {
      logger.error("Error enabling notifications", { error })
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      setError(`Error: ${errorMessage}`)
    } finally {

      setIsLoading(false)
    }
  }

  const handleDismiss = () => {
    setShowDialog(false)
    hideDialog()

    if (typeof window !== "undefined") {
      const dismissedUntil = Date.now() + (24 * 60 * 60 * 1000)
      localStorage.setItem('notifications-dismissed-until', dismissedUntil.toString())
    }
  }


  if (hasSubscribed) {
    return null
  }


  if (typeof window !== "undefined") {
    const dismissedUntil = localStorage.getItem('notifications-dismissed-until')
    if (dismissedUntil && Date.now() < parseInt(dismissedUntil)) {
      return null
    }
  }


  if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "denied") {
    return null
  }

  return (
    <Dialog open={shouldShow} onOpenChange={(open) => {
      setShowDialog(open)
      if (!open) hideDialog()
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BellRing className="h-5 w-5" />
            Activa las notificaciones
          </DialogTitle>
          <DialogDescription>
            Recibe alertas en tiempo real cuando te asignen instalaciones nuevas.
            Te mantendrÃ¡s informado incluso cuando la app estÃ© cerrada.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4">
          {error && (
            <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-lg">
              <p className="text-sm text-destructive mb-2">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setError(null)}
                className="text-xs"
              >
                Reintentar
              </Button>
            </div>
          )}
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm text-muted-foreground">
              <strong>En mÃ³vil:</strong> Las notificaciones push te alertarÃ¡n incluso cuando la app estÃ© cerrada.
            </p>
          </div>
        </div>
        <DialogFooter className="sm:justify-between">
          <Button
            variant="outline"
            onClick={handleDismiss}
            disabled={isLoading}
          >
            DespuÃ©s
          </Button>
          <Button onClick={handleEnable} disabled={isLoading}>
            {isLoading ? (
              <>
                <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Activando...
              </>
            ) : (
              <>
                <Bell className="h-4 w-4 mr-2" />
                Activar notificaciones
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}




