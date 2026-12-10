import { logger } from "@/lib/server/logger";
import { useMemo } from 'react'
import { pwaDB, PageVisit, UsagePattern } from './pwa-db'const analyticsLogPrefix = '📊 [PWA ANALYTICS]'
const CONFIG = {
  MAX_VISITS_FOR_STATS: 10000,
  MAX_RECENT_VISITS: 1000,
  RETENTION_DAYS: 30,
  CLEANUP_INTERVAL_MS: 24 * 60 * 60 * 1000, // 24 horas
  HIGH_PRIORITY_LIMIT: 10,
  SHORTCUT_LIMIT: 4,
} as const

interface CurrentVisit {
  id: string
  path: string
  startTime: number
}

class PWAAnalytics {
  private static instance: PWAAnalytics
  private patterns: Map<string, UsagePattern> = new Map()
  private currentVisit: CurrentVisit | null = null
  private isInitialized = false
  private cleanupTimer: NodeJS.Timeout | null = null

  static getInstance(): PWAAnalytics {
    if (!PWAAnalytics.instance) {
      PWAAnalytics.instance = new PWAAnalytics()
    }
    return PWAAnalytics.instance
  }

  constructor() {
    // Solo inicializar en el cliente
    if (typeof window !== 'undefined' && !this.isInitialized) {
      this.isInitialized = true
      this.initialize()
    }
  }

  private async initialize(): Promise<void> {
    try {
      await this.loadFromStorage()
      this.setupEventListeners()
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error inicializando analytics:`, error)
    }
  }

  /**
   * Registra visita a una página
   * @param path Ruta de la página
   */
  async trackPageVisit(path: string): Promise<void> {
    // Solo ejecutar en el cliente
    if (typeof window === 'undefined' || !path) return

    try {
      const now = Date.now()
      const isOffline = !navigator.onLine

      // Finalizar visita anterior si existe
      if (this.currentVisit) {
        await this.finishCurrentVisit(isOffline)
      }

      // Iniciar nueva visita
      const visitId = this.generateVisitId(now)
      this.currentVisit = { id: visitId, path, startTime: now }

      // Actualizar patrones
      await this.updatePattern(path, isOffline)

      // Notificar al service worker
      this.notifyServiceWorker(path)

      logger.debug(`${analyticsLogPrefix} Visitando: ${path}`)
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error en trackPageVisit:`, error)
    }
  }

  /**
   * Finaliza la visita actual
   */
  private async finishCurrentVisit(isOffline: boolean): Promise<void> {
    if (!this.currentVisit) return

    try {
      const duration = Date.now() - this.currentVisit.startTime
      const visitData: PageVisit = {
        id: this.currentVisit.id,
        path: this.currentVisit.path,
        timestamp: this.currentVisit.startTime,
        duration,
        isOffline,
        cacheHit: false,
      }
      await pwaDB.addVisit(visitData)
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error finalizando visita:`, error)
    }
  }

  /**
   * Genera un ID único para la visita
   */
  private generateVisitId(timestamp: number): string {
    return `visit-${timestamp}-${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Actualiza el patrón de uso para una ruta
   */
  private async updatePattern(path: string, isOffline: boolean): Promise<void> {
    try {
      const existing = (await pwaDB.getPattern(path)) || {
        path,
        visits: 0,
        avgDuration: 0,
        lastVisit: 0,
        priority: 0,
        offlineAccess: 0,
      }

      existing.visits++
      existing.lastVisit = Date.now()
      existing.offlineAccess += isOffline ? 1 : 0
      existing.priority = this.calculatePriority(existing)

      this.patterns.set(path, existing)
      await pwaDB.updatePattern(existing)
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error actualizando patrón:`, error)
    }
  }

  /**
   * Calcula la prioridad de cache basada en frecuencia, recencia y acceso offline
   */
  private calculatePriority(pattern: UsagePattern): number {
    const now = Date.now()
    const daysSinceLastVisit = (now - pattern.lastVisit) / (1000 * 60 * 60 * 24)
    const offlineRatio = pattern.visits > 0 ? pattern.offlineAccess / pattern.visits : 0

    // Fórmula ponderada: frecuencia (0.4) + recencia (0.4) + acceso offline (0.2)
    const frequency = Math.min(pattern.visits / 10, 1)
    const recency = Math.max(0, 1 - daysSinceLastVisit / CONFIG.RETENTION_DAYS)
    const offlineWeight = offlineRatio * 2

    return (frequency * 0.4 + recency * 0.4 + offlineWeight * 0.2) * 100
  }

  /**
   * Obtiene las páginas de mayor prioridad para pre-cache
   */
  getHighPriorityPages(limit: number = CONFIG.HIGH_PRIORITY_LIMIT): string[] {
    if (this.patterns.size === 0) return []

    return Array.from(this.patterns.values())
      .sort((a, b) => b.priority - a.priority)
      .slice(0, Math.max(1, limit))
      .map((p) => p.path)
  }

  /**
   * Obtiene estadísticas de uso
   */
  async getUsageStats(): Promise<{
    totalVisits: number
    uniquePages: number
    offlineVisits: number
    topPages: UsagePattern[]
  }> {
    try {
      const visits = await pwaDB.getVisits(CONFIG.MAX_VISITS_FOR_STATS)
      const totalVisits = visits.length
      const uniquePages = this.patterns.size
      const offlineVisits = visits.filter((v) => v.isOffline).length
      const topPages = Array.from(this.patterns.values())
        .sort((a, b) => b.visits - a.visits)
        .slice(0, 5)

      return { totalVisits, uniquePages, offlineVisits, topPages }
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error obteniendo estadísticas:`, error)
      return { totalVisits: 0, uniquePages: 0, offlineVisits: 0, topPages: [] }
    }
  }

  /**
   * Calcula accesos directos dinámicos basados en patrones de uso
   */
  getDynamicShortcuts(): { name: string; url: string; icon: string }[] {
    try {
      const staticShortcuts = [
        { name: 'Nueva Venta', url: '/sales/new', icon: 'plus-circle' },
        { name: 'Registrar Entrada', url: '/attendance/check-in', icon: 'clock' },
        { name: 'Escanear Producto', url: '/inventory/scan', icon: 'scan' },
      ]

      const topPages = this.getHighPriorityPages(CONFIG.SHORTCUT_LIMIT)

      const dynamicShortcuts = topPages
        .map((path) => this.pathToShortcut(path))
        .filter((s) => s !== null) as { name: string; url: string; icon: string }[]

      // Combinar y eliminar duplicados
      const allShortcuts = [...staticShortcuts, ...dynamicShortcuts]
      const uniqueByUrl = Array.from(
        new Map(allShortcuts.map((s) => [s.url, s])).values()
      )

      return uniqueByUrl.slice(0, CONFIG.SHORTCUT_LIMIT)
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error en getDynamicShortcuts:`, error)
      return []
    }
  }

  /**
   * Convierte una ruta a un atajo
   */
  private pathToShortcut(
    path: string
  ): { name: string; url: string; icon: string } | null {
    const shortcuts: Record<string, { name: string; url: string; icon: string }> = {
      sales: { name: 'Ventas Recientes', url: '/sales', icon: 'shopping-bag' },
      inventory: { name: 'Inventario', url: '/inventory', icon: 'package' },
      installations: { name: 'Instalaciones', url: '/installations', icon: 'wrench' },
      attendance: { name: 'Asistencia', url: '/attendance', icon: 'users' },
      purchases: { name: 'Compras', url: '/purchases', icon: 'shopping-cart' },
      payroll: { name: 'Nómina', url: '/payrolls', icon: 'dollar-sign' },
    }

    for (const [key, shortcut] of Object.entries(shortcuts)) {
      if (path.includes(key)) {
        return shortcut
      }
    }

    return null
  }

  /**
   * Notifica al service worker sobre patrones de uso
   */
  private notifyServiceWorker(currentPath: string): void {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !navigator.serviceWorker.controller
    ) {
      return
    }

    try {
      const highPriorityPages = this.getHighPriorityPages()
      navigator.serviceWorker.controller.postMessage({
        type: 'UPDATE_CACHE_PRIORITIES',
        data: {
          currentPath,
          highPriorityPages,
          patterns: Array.from(this.patterns.entries()),
        },
      })
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error notificando SW:`, error)
    }
  }

  /**
   * Configura event listeners del navegador
   */
  private setupEventListeners(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    // Detectar cambios de visibilidad
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.currentVisit) {
        this.onPageHidden()
      }
    })

    // Limpiar datos antiguos periódicamente
    this.cleanupTimer = setInterval(
      () => this.cleanOldData(),
      CONFIG.CLEANUP_INTERVAL_MS
    )

    // Limpiar al descargar la página
    window.addEventListener('beforeunload', () => {
      if (this.currentVisit) {
        this.finishCurrentVisit(!navigator.onLine).catch((error) => {
          logger.error(`${analyticsLogPrefix} Error al descargar:`, error)
        })
      }
    })
  }

  /**
   * Se ejecuta cuando la página pierde el foco
   */
  private async onPageHidden(): Promise<void> {
    if (!this.currentVisit) return

    try {
      const duration = Date.now() - this.currentVisit.startTime
      const pattern = this.patterns.get(this.currentVisit.path)

      if (pattern) {
        // Actualizar duración promedio
        pattern.avgDuration =
          (pattern.avgDuration * (pattern.visits - 1) + duration) / pattern.visits
        this.patterns.set(this.currentVisit.path, pattern)
        await pwaDB.updatePattern(pattern)
      }
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error en onPageHidden:`, error)
    }
  }

  /**
   * Limpia datos antiguos (más de 30 días)
   */
  private async cleanOldData(): Promise<void> {
    try {
      const retentionMs = CONFIG.RETENTION_DAYS * 24 * 60 * 60 * 1000
      const retentionDate = Date.now() - retentionMs

      // Limpiar visitas y patrones antiguos
      await Promise.all([
        pwaDB.deleteOldVisits(retentionDate),
        pwaDB.deleteOldPatterns(retentionDate),
      ])

      // Recargar patrones en memoria
      const currentPatterns = await pwaDB.getAllPatterns()
      this.patterns = new Map(currentPatterns.map((p) => [p.path, p]))

      logger.debug(`${analyticsLogPrefix} Datos antiguos limpiados`)
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error limpiando datos:`, error)
    }
  }

  /**
   * Carga patrones desde IndexedDB
   */
  private async loadFromStorage(): Promise<void> {
    if (typeof window === 'undefined') return

    try {
      const patterns = await pwaDB.getAllPatterns()
      if (patterns && patterns.length > 0) {
        this.patterns = new Map(patterns.map((p) => [p.path, p]))
        logger.debug(
          `${analyticsLogPrefix} Cargados ${patterns.length} patrones de storage`
        )
      }
    } catch (error) {
      logger.warn(`${analyticsLogPrefix} Error cargando storage:`, error)
    }
  }

  /**
   * Exporta datos para análisis
   */
  async exportData(): Promise<{
    visits: PageVisit[]
    patterns: [string, UsagePattern][]
    stats: {
      totalVisits: number
      uniquePages: number
      offlineVisits: number
      topPages: UsagePattern[]
    }
  }> {
    try {
      const visits = await pwaDB.getVisits(CONFIG.MAX_RECENT_VISITS)
      const stats = await this.getUsageStats()
      return {
        visits,
        patterns: Array.from(this.patterns.entries()),
        stats,
      }
    } catch (error) {
      logger.error(`${analyticsLogPrefix} Error exportando datos:`, error)
      return {
        visits: [],
        patterns: [],
        stats: { totalVisits: 0, uniquePages: 0, offlineVisits: 0, topPages: [] },
      }
    }
  }

  /**
   * Limpiar recursos al destruir
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }

  }
}

/**
 * Hook de React para usar Analytics en componentes
 */
export function usePWAAnalytics() {
  const analytics = PWAAnalytics.getInstance()

  return useMemo(
    () => ({
      trackPageVisit: (path: string) => analytics.trackPageVisit(path),
      getUsageStats: () => analytics.getUsageStats(),
      getHighPriorityPages: (limit?: number) =>
        analytics.getHighPriorityPages(limit),
      getDynamicShortcuts: () => analytics.getDynamicShortcuts(),
      exportData: () => analytics.exportData(),
    }),
    []
  )
}

export default PWAAnalytics

