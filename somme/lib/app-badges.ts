import { logger } from "@/lib/server/logger";
/**
 * App Badges - Gestor de notificaciones en el icono de la app
 * 
 * Este módulo maneja los badges que aparecen en el icono de la app instalada (PWA)
 * Muestra el número de notificaciones sin leer directamente en el icono del escritorio/home
 * Compatible con: Chrome, Edge, Windows 11+, Samsung Internet, Android
 */

const CONFIG = {
  BADGES_PREFIX: '🏷️',
  STORAGE_KEY: 'app-badge-count',
  MAX_BADGE_NUMBER: 999, // Para no mostrar números muy grandes
} as const

const badgesPrefix = `${CONFIG.BADGES_PREFIX} AppBadges`

/**
 * Interfaz para el estado de los badges
 */
export interface BadgeState {
  count: number
  isSupported: boolean
  isActive: boolean
}

/**
 * Sistema de gestión de badges de la app
 * Actualiza el icono de la app instalada con el número de notificaciones sin leer
 */
class AppBadges {
  private static instance: AppBadges
  private badgeCount: number = 0
  private isSupported: boolean = false

  /**
   * Obtiene la instancia singleton de AppBadges
   */
  static getInstance(): AppBadges {
    if (!AppBadges.instance) {
      AppBadges.instance = new AppBadges()
      AppBadges.instance.initialize()
    }
    return AppBadges.instance
  }

  /**
   * Inicializa el sistema de badges
   */
  private initialize(): void {
    if (typeof window === 'undefined') return

    // Verificar soporte de setAppBadge API
    this.isSupported = 'setAppBadge' in navigator && 'clearAppBadge' in navigator

    if (!this.isSupported) {
    
      return
    }

    // Restaurar el badge desde localStorage si existe
    const savedCount = localStorage.getItem(CONFIG.STORAGE_KEY)
    if (savedCount) {
      const count = parseInt(savedCount, 10)
      if (!isNaN(count) && count > 0) {
        this.badgeCount = count
        this.updateBadge()
      }
    }

    // Limpiar badge cuando la ventana/tab se enfoca (el usuario vio las notificaciones)
    window.addEventListener('focus', () => this.onWindowFocus())
  }

  /**
   * Verifica si la API de badges está disponible
   */
  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'setAppBadge' in navigator
  }

  /**
   * Incrementa el contador de badges (nueva notificación)
   */
  async incrementBadge(): Promise<void> {
    try {
      if (!this.isSupported) {
        logger.warn(`${badgesPrefix} API de badges no disponible`)
        return
      }

      this.badgeCount = Math.min(this.badgeCount + 1, CONFIG.MAX_BADGE_NUMBER)
      await this.updateBadge()
      this.saveBadgeCount()

     
    } catch (error) {
      logger.error(`${badgesPrefix} Error incrementando badge:`, error)
    }
  }

  /**
   * Establece el contador de badges a un valor específico
   */
  async setBadgeCount(count: number): Promise<void> {
    try {
      if (!this.isSupported) {
        logger.warn(`${badgesPrefix} API de badges no disponible`)
        return
      }

      if (count < 0) {
        logger.warn(`${badgesPrefix} El contador de badges no puede ser negativo`)
        return
      }

      this.badgeCount = Math.min(count, CONFIG.MAX_BADGE_NUMBER)
      await this.updateBadge()
      this.saveBadgeCount()

     
    } catch (error) {
      logger.error(`${badgesPrefix} Error estableciendo badge:`, error)
    }
  }

  /**
   * Decrementa el contador de badges
   */
  async decrementBadge(): Promise<void> {
    try {
      if (!this.isSupported) {
        logger.warn(`${badgesPrefix} API de badges no disponible`)
        return
      }

      this.badgeCount = Math.max(this.badgeCount - 1, 0)
      await this.updateBadge()
      this.saveBadgeCount()

     
    } catch (error) {
      logger.error(`${badgesPrefix} Error decrementando badge:`, error)
    }
  }

  /**
   * Limpia el badge (lo oculta)
   */
  async clearBadge(): Promise<void> {
    try {
      if (!this.isSupported) {
        logger.warn(`${badgesPrefix} API de badges no disponible`)
        return
      }

      this.badgeCount = 0
      await navigator.clearAppBadge()
      this.saveBadgeCount()

    
    } catch (error) {
      logger.error(`${badgesPrefix} Error limpiando badge:`, error)
    }
  }

  /**
   * Obtiene el estado actual del badge
   */
  getBadgeState(): BadgeState {
    return {
      count: this.badgeCount,
      isSupported: this.isSupported,
      isActive: this.badgeCount > 0,
    }
  }

  /**
   * Obtiene el contador actual de badges
   */
  getBadgeCount(): number {
    return this.badgeCount
  }

  /**
   * Actualiza el badge en la UI del sistema
   */
  private async updateBadge(): Promise<void> {
    if (!this.isSupported) return

    try {
      if (this.badgeCount === 0) {
        await navigator.clearAppBadge()
      } else {
        await navigator.setAppBadge(this.badgeCount)
      }
    } catch (error) {
      logger.error(`${badgesPrefix} Error actualizando badge en la UI:`, error)
    }
  }

  /**
   * Guarda el contador de badges en localStorage
   */
  private saveBadgeCount(): void {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, this.badgeCount.toString())
    } catch (error) {
      logger.warn(`${badgesPrefix} Error guardando badge en localStorage:`, error)
    }
  }

  /**
   * Callback cuando la ventana recibe focus (usuario vio las notificaciones)
   */
  private onWindowFocus(): void {
    // Opcionalmente, limpiar el badge cuando el usuario enfoca la ventana
    // Descomenta la línea siguiente si deseas este comportamiento
    // this.clearBadge()
  }

  /**
   * Sincroniza el badge con el número de notificaciones sin leer
   * Útil para cuando se marcan notificaciones como leídas
   */
  async syncWithUnreadCount(unreadCount: number): Promise<void> {
    await this.setBadgeCount(unreadCount)
  }
}

/**
 * Hook/Export de la instancia
 */
export const appBadges = AppBadges.getInstance()

/**
 * Funciones de utilidad para usar directamente
 */
export async function incrementAppBadge(): Promise<void> {
  return appBadges.incrementBadge()
}

export async function setAppBadge(count: number): Promise<void> {
  return appBadges.setBadgeCount(count)
}

export async function decrementAppBadge(): Promise<void> {
  return appBadges.decrementBadge()
}

export async function clearAppBadge(): Promise<void> {
  return appBadges.clearBadge()
}

export function getAppBadgeState(): BadgeState {
  return appBadges.getBadgeState()
}

export function getAppBadgeCount(): number {
  return appBadges.getBadgeCount()
}

export function isBadgesSupported(): boolean {
  return AppBadges.isSupported()
}

/**
 * Hook de React para usar los badges
 */
export function useAppBadges() {
  return {
    increment: incrementAppBadge,
    set: setAppBadge,
    decrement: decrementAppBadge,
    clear: clearAppBadge,
    getState: getAppBadgeState,
    getCount: getAppBadgeCount,
    isSupported: isBadgesSupported(),
  }
}
