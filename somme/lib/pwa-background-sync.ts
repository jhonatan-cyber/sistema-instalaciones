import { pwaDB, SyncItem as SyncData, SyncPhotoData } from "./pwa-db";
import { getPWACompression } from "./pwa-compression";
import { logger } from "@/lib/server/logger";
import { reportOperationalEvent } from "@/lib/operational-events";

const syncLogPrefix = "🔄 [SYNC]";

const CONFIG = {
  CLEANUP_INTERVAL_MS: 30 * 1000, // 30 segundos
  RETENTION_DAYS: 7,
  DEFAULT_MAX_RETRIES: 3,
  SYNC_TAG: "background-sync",
} as const;

interface SyncManager {
  register(tag: string): Promise<void>;
  getTags(): Promise<string[]>;
}

interface ServiceWorkerRegistrationWithSync extends ServiceWorkerRegistration {
  readonly sync: SyncManager;
}

class PWABackgroundSync {
  private static instance: PWABackgroundSync;
  private pendingSync: Map<string, SyncData> = new Map();
  private syncInProgress = false;
  private isInitialized = false;
  private cleanupTimer: NodeJS.Timeout | null = null;
  private syncTimer: NodeJS.Timeout | null = null;

  static getInstance(): PWABackgroundSync {
    if (!PWABackgroundSync.instance) {
      PWABackgroundSync.instance = new PWABackgroundSync();
    }
    return PWABackgroundSync.instance;
  }

  constructor() {
    if (typeof window !== "undefined" && !this.isInitialized) {
      this.isInitialized = true;
      this.initialize();
    }
  }

  private async initialize(): Promise<void> {
    try {
      await this.loadPendingSync();
      this.setupEventListeners();
    } catch (error) {
      logger.error(`${syncLogPrefix} Error inicializando:`, error);
    }
  }

  /**
   * Agrega datos a la cola de sincronización
   * @param type Tipo de sincronización
   * @param data Datos a sincronizar
   * @param maxRetries Máximo número de reintentos
   * @returns ID único del item de sincronización
   */
  async addToSync(
    type: SyncData["type"],
    data: SyncData["data"],
    maxRetries: number = CONFIG.DEFAULT_MAX_RETRIES,
  ): Promise<string> {
    if (!type || !data) {
      throw new Error(`${syncLogPrefix} type y data son requeridos`);
    }

    const id = this.generateSyncId(type);

    try {
      // Comprimir imagen si es necesario
      const syncDataContent = await this.prepareDataForSync(type, data);

      const syncData: SyncData = {
        id,
        type,
        data: syncDataContent,
        timestamp: Date.now(),
        retries: 0,
        maxRetries,
      };

      this.pendingSync.set(id, syncData);
      await pwaDB.addToSync(syncData);

      // Intentar sincronizar inmediatamente si hay conexión
      if (navigator.onLine) {
        void this.processPendingSync();
      } else {
        await this.registerBackgroundSync();
      }

      return id;
    } catch (error) {
      logger.error(`${syncLogPrefix} Error agregando ${type}:`, error);
      throw error;
    }
  }

  /**
   * Genera un ID único para un item de sincronización
   */
  private generateSyncId(type: string): string {
    return `${type}-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  /**
   * Prepara los datos para sincronización
   */
  private async prepareDataForSync(
    type: SyncData["type"],
    data: SyncData["data"],
  ): Promise<SyncData["data"]> {
    if (type === "photo") {
      const photoData = data as SyncPhotoData;
      if (photoData.file && photoData.file instanceof File) {
        return this.compressImageForSync(photoData);
      }
    }
    return data;
  }

  /**
   * Comprime imagen para sincronización
   */
  private async compressImageForSync(data: SyncPhotoData): Promise<SyncPhotoData> {
    try {
      const compression = getPWACompression();
      const file = data.file as File;
      const compressedFile = await compression.compressImage(file);
      return {
        ...data,
        file: compressedFile,
        originalSize: file.size,
        compressedSize: compressedFile.size,
      };
    } catch (error) {
      logger.warn(`${syncLogPrefix} Error comprimiendo imagen:`, error);
      return data;
    }
  }

  /**
   * Procesa la cola de sincronización pendiente
   */
  private async processPendingSync(): Promise<void> {
    if (this.syncInProgress || this.pendingSync.size === 0) {
      return;
    }

    this.syncInProgress = true;

    try {
      const items = Array.from(this.pendingSync.entries());
      logger.debug(`${syncLogPrefix} Procesando ${items.length} items`);

      for (const [id, syncData] of items) {
        await this.processSingleItem(id, syncData);
      }
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Procesa un item de sincronización individual
   */
  private async processSingleItem(
    id: string,
    syncData: SyncData,
  ): Promise<void> {
    try {
      await this.syncItem(syncData);
      this.pendingSync.delete(id);
      await pwaDB.deleteSyncItem(id);
      this.notifyServiceWorkerSuccess(syncData);
    } catch (error) {
      logger.error(`❌ ${syncLogPrefix} Error en ${syncData.type}:`, error);
      await this.handleSyncError(id, syncData);
    }
  }

  /**
   * Maneja errores de sincronización
   */
  private async handleSyncError(id: string, syncData: SyncData): Promise<void> {
    syncData.retries++;

    if (syncData.retries >= syncData.maxRetries) {
      logger.error(
        `🚫 ${syncLogPrefix} Máximo de reintentos alcanzado: ${id}`,
      );
      reportOperationalEvent({
        level: "error",
        category: "sync",
        message: "Máximo de reintentos de sincronización alcanzado",
        metadata: { syncId: id, retries: syncData.retries },
      });
      this.pendingSync.delete(id);
      await pwaDB.deleteSyncItem(id);
    } else {
      this.pendingSync.set(id, syncData);
      await pwaDB.addToSync(syncData);
    }
  }

  /**
   * Sincroniza un item basado en su tipo
   */
  private async syncItem(syncData: SyncData): Promise<void> {
    const { type, data } = syncData;

    const syncHandlers: Record<
      SyncData["type"],
      (data: SyncData["data"]) => Promise<void>
    > = {
      sale: (d) => this.syncWithEndpoint(d, "sale", "/api/sales"),
      attendance: (d) => this.syncAttendance(d),
      installation: (d) =>
        this.syncWithEndpoint(d, "installation", "/api/installations"),
      expense: (d) => this.syncWithEndpoint(d, "expense", "/api/expenses"),
      photo: (d) => this.syncPhoto(d as SyncPhotoData),
    };

    const handler = syncHandlers[type];
    if (!handler) {
      throw new Error(`${syncLogPrefix} Tipo no soportado: ${type}`);
    }

    await handler(data);
  }

  /**
   * Sincroniza con endpoints JSON genéricos
   */
  private async syncWithEndpoint(
    data: SyncData["data"],
    type: string,
    url: string,
  ): Promise<void> {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        isOfflineSync: true,
        originalTimestamp: data.timestamp,
      }),
    });

    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
  }

  /**
   * Sincroniza asistencia con endpoint dinámico
   */
  private async syncAttendance(data: SyncData["data"]): Promise<void> {
    const endpoint =
      data.type === "check-in"
        ? "/api/attendances/check-in"
        : "/api/attendances/check-out";

    await this.syncWithEndpoint(data, "attendance", endpoint);
  }

  /**
   * Sincroniza fotos con FormData
   */
  private async syncPhoto(photoData: SyncPhotoData): Promise<void> {
    const formData = new FormData();

    // Agregar archivo
    const file = await this.getPhotoFile(photoData);
    if (file) {
      formData.append("file", file, photoData.filename || "photo.webp");
    }

    // Agregar metadata
    formData.append(
      "metadata",
      JSON.stringify({
        installationId: photoData.installationId,
        type: photoData.type,
        timestamp: photoData.timestamp,
        originalSize: photoData.originalSize,
        compressedSize: photoData.compressedSize,
      }),
    );

    const response = await fetch("/api/uploads", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
  }

  /**
   * Obtiene el archivo de foto (Blob o File)
   */
  private async getPhotoFile(
    photoData: SyncPhotoData,
  ): Promise<Blob | File | null> {
    const file = photoData.file;
    if (file && file instanceof Blob) {
      return file;
    }    if (photoData.base64) {
      const response = await fetch(photoData.base64);
      return await response.blob();
    }

    return null;
  }

  /**
   * Notifica al service worker del éxito de sincronización
   */
  private notifyServiceWorkerSuccess(syncData: SyncData): void {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !navigator.serviceWorker.controller
    ) {
      return;
    }

    navigator.serviceWorker.controller.postMessage({
      type: "SYNC_SUCCESS",
      data: { syncType: syncData.type, id: syncData.id },
    });
  }

  /**
   * Registra background sync con el service worker
   */
  private async registerBackgroundSync(): Promise<void> {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("sync" in window.ServiceWorkerRegistration.prototype)
    ) {
      return;
    }

    try {
      const registration = (await navigator.serviceWorker
        .ready) as ServiceWorkerRegistrationWithSync;
      await registration.sync.register(CONFIG.SYNC_TAG);
    } catch (error) {
      logger.error(`${syncLogPrefix} Error registrando:`, error);
    }
  }

  /**
   * Configura event listeners del navegador
   */
  private setupEventListeners(): void {
    if (typeof window === "undefined") return;

    // Sincronizar cuando vuelva la conexión
    const onlineHandler = () => {
      void this.processPendingSync();
    };

    window.addEventListener("online", onlineHandler);

    // Escuchar mensajes del service worker
    if ("serviceWorker" in navigator) {
      const messageHandler = (event: MessageEvent) => {
        if (event.data?.type === "BACKGROUND_SYNC") {
          void this.processPendingSync();
        }
      };

      navigator.serviceWorker.addEventListener("message", messageHandler);
    }

    // Sincronizar periódicamente
    this.syncTimer = setInterval(() => {
      if (navigator.onLine && this.pendingSync.size > 0) {
        void this.processPendingSync();
      }
    }, CONFIG.CLEANUP_INTERVAL_MS);

    // Limpiar datos antiguos periódicamente
    this.cleanupTimer = setInterval(
      () => void this.cleanOldItems(),
      CONFIG.CLEANUP_INTERVAL_MS * 24, // Cada 24 horas
    );
  }

  /**
   * Carga la cola de sincronización desde IndexedDB
   */
  private async loadPendingSync(): Promise<void> {
    try {
      const savedItems = await pwaDB.getAllSyncItems();
      if (savedItems && savedItems.length > 0) {
        this.pendingSync = new Map(savedItems.map((item) => [item.id, item]));
      }
    } catch (error) {
      logger.error(`${syncLogPrefix} Error cargando pendientes:`, error);
    }
  }

  /**
   * Obtiene estadísticas de la cola de sincronización
   */
  getSyncStats(): {
    pendingItems: number;
    itemsByType: Record<string, number>;
    oldestItem?: SyncData;
    oldestAgeMinutes?: number;
  } {
    const items = Array.from(this.pendingSync.values());
    if (items.length === 0) {
      return { pendingItems: 0, itemsByType: {} };
    }

    const itemsByType = items.reduce(
      (acc, item) => {
        acc[item.type] = (acc[item.type] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const oldestItem = items.sort((a, b) => a.timestamp - b.timestamp)[0];
    const oldestAgeMinutes = oldestItem
      ? Math.floor((Date.now() - oldestItem.timestamp) / (1000 * 60))
      : undefined;

    return {
      pendingItems: items.length,
      itemsByType,
      oldestItem,
      oldestAgeMinutes,
    };
  }

  /**
   * Limpia items antiguos de la cola
   */
  async cleanOldItems(): Promise<void> {
    const retentionMs = CONFIG.RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const cutoffTime = Date.now() - retentionMs;
    let cleaned = 0;

    for (const [id, item] of this.pendingSync.entries()) {
      if (item.timestamp < cutoffTime) {
        this.pendingSync.delete(id);
        await pwaDB.deleteSyncItem(id);
        cleaned++;
      }
    }
  }

  /**
   * Fuerza sincronización manual de todos los items pendientes
   */
  async forceSync(): Promise<void> {
    await this.processPendingSync();
  }

  /**
   * Limpia recursos al destruir
   */
  destroy(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }
}

/**
 * Hook de React para usar Background Sync en componentes
 */
export function usePWABackgroundSync() {
  const sync = PWABackgroundSync.getInstance();

  return {
    addToSync: (
      type: SyncData["type"],
      data: SyncData["data"],
      maxRetries?: number,
    ) => sync.addToSync(type, data, maxRetries),
    getSyncStats: () => sync.getSyncStats(),
    forceSync: () => sync.forceSync(),
    cleanOldItems: () => sync.cleanOldItems(),
  };
}

export default PWABackgroundSync;
