/**
 * Hook de React para gestionar App Badges
 * Permite usar badges de notificación en el icono de la app instalada (PWA)
 */

'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  incrementAppBadge,
  decrementAppBadge,
  setAppBadge,
  clearAppBadge,
  getAppBadgeCount,
  getAppBadgeState,
  isBadgesSupported,
  type BadgeState,
} from '@/lib/app-badges'

export interface UseAppBadgesOptions {
  /**
   * Sincronizar automáticamente cuando el componente monta
   */
  autoSync?: boolean

  /**
   * Número inicial de badges (útil si vienes de un servidor)
   */
  initialCount?: number
}

/**
 * Hook para gestionar badges de la app
 * Proporciona métodos para incrementar, decrementar, establecer y limpiar badges
 *
 * @example
 * function MyComponent() {
 *   const { increment, clear, count, isSupported } = useAppBadges()
 *
 *   return (
 *     <div>
 *       {isSupported && <p>Notificaciones: {count}</p>}
 *       <button onClick={() => increment()}>+1 Notificación</button>
 *       <button onClick={() => clear()}>Limpiar</button>
 *     </div>
 *   )
 * }
 */
export function useAppBadges(options: UseAppBadgesOptions = {}) {
  const { autoSync = false, initialCount = 0 } = options

  const [count, setCount] = useState(initialCount)
  const [isSupported, setIsSupported] = useState(false)

  // Inicializar soporte
  useEffect(() => {
    setIsSupported(isBadgesSupported())

    // Si se proporciona un conteo inicial, establecerlo
    if (initialCount > 0) {
      setAppBadge(initialCount)
    }

    // Sincronizar con el conteo actual
    if (autoSync) {
      const currentCount = getAppBadgeCount()
      setCount(currentCount)
    }
  }, [initialCount, autoSync])

  const handleIncrement = useCallback(async () => {
    await incrementAppBadge()
    setCount((prev) => prev + 1)
  }, [])

  const handleDecrement = useCallback(async () => {
    await decrementAppBadge()
    setCount((prev) => Math.max(prev - 1, 0))
  }, [])

  const handleSet = useCallback(async (newCount: number) => {
    await setAppBadge(newCount)
    setCount(newCount)
  }, [])

  const handleClear = useCallback(async () => {
    await clearAppBadge()
    setCount(0)
  }, [])

  const getState = useCallback(() => {
    return getAppBadgeState()
  }, [])

  return {
    count,
    isSupported,
    increment: handleIncrement,
    decrement: handleDecrement,
    set: handleSet,
    clear: handleClear,
    getState,
  }
}

/**
 * Hook para sincronizar badges con notificaciones sin leer
 * Útil para actualizar el badge basado en un contador externo
 *
 * @example
 * function NotificationCenter() {
 *   const { unreadCount } = useNotifications()
 *   useSyncBadgeWithUnread(unreadCount)
 *
 *   return <div>Notificaciones: {unreadCount}</div>
 * }
 */
export function useSyncBadgeWithUnread(unreadCount: number) {
  useEffect(() => {
    const syncBadge = async () => {
      await setAppBadge(unreadCount)
    }

    syncBadge()
  }, [unreadCount])
}
