"use client"
import { logger } from "@/lib/server/logger";

import { useEffect } from "react"
import { useAppBadges } from "@/hooks/use-app-badges"
import { fetchNotifications } from "@/modules/notifications/interface/api/client"
import { useAuth } from "@/lib/auth-context"
/**
 * BadgeSyncManager - Componente que sincroniza automáticamente los badges
 * 
 * Este componente debe colocarse en el layout raíz de la aplicación para:
 * - Sincronizar badges cuando la ventana obtiene el foco (posible que el usuario vio las notificaciones)
 * - Sincronizar badges cuando la ventana pierde el foco (para mantener actualizado el ícono)
 * - Limpiar el badge cuando la tab está inactiva (se recomienda que el usuario vea las notificaciones)
 * 
 * @example
 * // En layout.tsx
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <BadgeSyncManager />
 *         {children}
 *       </body>
 *     </html>
 *   )
 * }
 */
export function BadgeSyncManager() {
  const { user } = useAuth()
  const { set: setBadge, clear: clearBadge, isSupported } = useAppBadges()

  useEffect(() => {
    if (!user || !isSupported) return

    /**
     * Sincronizar badges cuando la ventana obtiene el foco
     * Asumimos que el usuario vio las notificaciones
     */
    const handleFocus = async () => {
      try {
        const data = await fetchNotifications()
        if (data.unreadCount === 0) {
          clearBadge()
        } else {
          setBadge(data.unreadCount)
        }
      } catch (error) {
        logger.error("Error syncing badges on focus:", error)
      }
    }

    /**
     * Cuando la ventana pierde el foco, podemos mantener el badge actualizado
     */
    const handleBlur = async () => {
      try {
        const data = await fetchNotifications()
        if (data.unreadCount > 0) {
          setBadge(data.unreadCount)
        }
      } catch (error) {
        logger.error("Error syncing badges on blur:", error)
      }
    }

    window.addEventListener("focus", handleFocus)
    window.addEventListener("blur", handleBlur)

    // Sincronizar al montar el componente
    handleFocus()

    return () => {
      window.removeEventListener("focus", handleFocus)
      window.removeEventListener("blur", handleBlur)
    }
  }, [user, setBadge, clearBadge, isSupported])

  return null
}
