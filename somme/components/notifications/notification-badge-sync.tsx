/**
 * Badge de notificaciones para el componente de notificaciones
 * Sincroniza automáticamente el badge del icono con las notificaciones sin leer
 */

'use client'

import { useEffect } from 'react'
import { useSyncBadgeWithUnread } from '@/hooks/use-app-badges'

interface NotificationBadgeSyncProps {
  /**
   * Número de notificaciones sin leer
   */
  unreadCount: number

  /**
   * Habilitar/deshabilitar la sincronización
   */
  enabled?: boolean
}

/**
 * Componente que sincroniza automáticamente el badge del icono con las notificaciones sin leer
 * Se debe colocar en un componente padre que tenga acceso al contador de notificaciones
 *
 * @example
 * function NotificationHub() {
 *   const { unreadCount } = useNotifications()
 *
 *   return (
 *     <>
 *       <NotificationBadgeSync unreadCount={unreadCount} />
 *       <NotificationsList />
 *     </>
 *   )
 * }
 */
export function NotificationBadgeSync({
  unreadCount,
  enabled = true,
}: NotificationBadgeSyncProps) {
  // Solo sincronizar cuando está habilitado
  useSyncBadgeWithUnread(enabled ? unreadCount : 0)

  return null
}
