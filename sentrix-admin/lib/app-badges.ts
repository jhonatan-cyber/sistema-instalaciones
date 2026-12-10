import { logger } from "@/lib/server/logger";








const CONFIG = {
  BADGES_PREFIX: '🏷️',
  STORAGE_KEY: 'app-badge-count',
  MAX_BADGE_NUMBER: 999,
} as const

const badgesPrefix = `${CONFIG.BADGES_PREFIX} AppBadges`




export interface BadgeState {
  count: number
  isSupported: boolean
  isActive: boolean
}





class AppBadges {
  private static instance: AppBadges
  private badgeCount: number = 0
  private isSupported: boolean = false




  static getInstance(): AppBadges {
    if (!AppBadges.instance) {
      AppBadges.instance = new AppBadges()
      AppBadges.instance.initialize()
    }
    return AppBadges.instance
  }




  private initialize(): void {
    if (typeof window === 'undefined') return


    this.isSupported = 'setAppBadge' in navigator && 'clearAppBadge' in navigator

    if (!this.isSupported) {

      return
    }


    const savedCount = localStorage.getItem(CONFIG.STORAGE_KEY)
    if (savedCount) {
      const count = parseInt(savedCount, 10)
      if (!isNaN(count) && count > 0) {
        this.badgeCount = count
        this.updateBadge()
      }
    }


    window.addEventListener('focus', () => this.onWindowFocus())
  }




  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'setAppBadge' in navigator
  }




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




  getBadgeState(): BadgeState {
    return {
      count: this.badgeCount,
      isSupported: this.isSupported,
      isActive: this.badgeCount > 0,
    }
  }




  getBadgeCount(): number {
    return this.badgeCount
  }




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




  private saveBadgeCount(): void {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, this.badgeCount.toString())
    } catch (error) {
      logger.warn(`${badgesPrefix} Error guardando badge en localStorage:`, error)
    }
  }




  private onWindowFocus(): void {



  }





  async syncWithUnreadCount(unreadCount: number): Promise<void> {
    await this.setBadgeCount(unreadCount)
  }
}




export const appBadges = AppBadges.getInstance()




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
