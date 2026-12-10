"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"

/**
 * Componente que maneja la navegación desde notificaciones push
 * Escucha mensajes del Service Worker cuando se hace clic en una notificación
 */
export function NotificationNavigation() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading } = useAuth()

  // Manejar redirección desde URL (cuando la app se abre desde notificación cerrada)
  useEffect(() => {
    if (isLoading) return

    const redirectParam = searchParams.get('redirect')
    if (redirectParam && user) {
 
      // Navegar después de autenticarse
      const timer = setTimeout(() => {
        router.push(redirectParam)
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [searchParams, user, isLoading, router])

  // Manejar mensajes del Service Worker (cuando la app ya está abierta)
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return
    }

    const handleMessage = (event: MessageEvent) => {


      // Manejar navegación desde notificación
      if (event.data?.type === 'NOTIFICATION_NAVIGATE' && event.data?.url) {
      
        router.push(event.data.url)
      }
    }

    // Escuchar mensajes del Service Worker
    navigator.serviceWorker.addEventListener('message', handleMessage)

   

    return () => {
      navigator.serviceWorker.removeEventListener('message', handleMessage)
    }
  }, [router])

  return null // Este componente no renderiza nada
}
