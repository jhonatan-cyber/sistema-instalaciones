import { logger } from "@/lib/server/logger";
import type { Table } from "dexie";
import { db } from "./pwa-db-instance";
import type { PageVisit, SyncItem, UsagePattern } from "./pwa-db-types";

export const dbLogPrefix = "💾 [DB]";

export class PWADBCore {
  protected async cacheRecords<
    T extends { lastSynced: number; isDirty: boolean },
  >(table: Table<T>, records: T[], collectionName: string): Promise<string> {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error(
        `${dbLogPrefix} ${collectionName} debe ser un array no vacío`,
      );
    }

    const now = Date.now();
    return (await table.bulkPut(
      records.map((record) => ({
        ...record,
        lastSynced: now,
        isDirty: false,
      })),
    )) as string;
  }

  protected async getCachedRecords<T>(
    table: Table<T>,
    entityName: string,
  ): Promise<T[]> {
    try {
      return await table.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo ${entityName}:`, error);
      return [];
    }
  }

  protected async getUnsyncedRecords<T extends { isDirty: boolean }>(
    table: Table<T>,
    entityName: string,
  ): Promise<T[]> {
    try {
      return await table.filter((record) => record.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo ${entityName} sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  protected async markRecordDirty<T extends { isDirty: boolean }>(
    table: Table<T>,
    id: string,
  ): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return table.update(id, (record) => {
      record.isDirty = true;
    });
  }

  protected async clearCache<T>(table: Table<T>): Promise<void> {
    await table.clear();
  }

  /**
   * Solicita almacenamiento persistente al navegador
   */
  async requestPersistentStorage(): Promise<{
    persisted: boolean;
    quota: StorageEstimate;
  }> {
    if (
      typeof navigator === "undefined" ||
      !navigator.storage ||
      !navigator.storage.persist
    ) {
      return { persisted: false, quota: {} };
    }

    try {
      const isPersisted = await navigator.storage.persisted();

      if (!isPersisted) {
        await navigator.storage.persist();
      }

      const quota = await navigator.storage.estimate();
      return {
        persisted: await navigator.storage.persisted(),
        quota,
      };
    } catch (error) {
      logger.error(`${dbLogPrefix} Error solicitando persistencia:`, error);
      return { persisted: false, quota: {} };
    }
  }

  // ========== SYNC QUEUE ==========

  /**
   * Agrega un item a la cola de sincronización
   */
  async addToSync(item: SyncItem): Promise<string> {
    if (!item?.id) throw new Error(`${dbLogPrefix} SyncItem debe tener id`);
    return db.syncQueue.put(item);
  }

  /**
   * Obtiene todos los items pendientes de sincronización
   */
  async getAllSyncItems(): Promise<SyncItem[]> {
    try {
      return await db.syncQueue.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo sync items:`, error);
      return [];
    }
  }

  /**
   * Elimina un item de la cola de sincronización
   */
  async deleteSyncItem(id: string): Promise<void> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.syncQueue.delete(id);
  }

  /**
   * Limpia toda la cola de sincronización
   */
  async clearSyncQueue(): Promise<void> {
    await db.syncQueue.clear();
  }

  // ========== ANALYTICS VISITS ==========

  /**
   * Registra una visita a una página
   */
  async addVisit(visit: PageVisit): Promise<string> {
    if (!visit?.id) throw new Error(`${dbLogPrefix} PageVisit debe tener id`);
    return db.analyticsVisits.put(visit);
  }

  /**
   * Obtiene las visitas más recientes
   */
  async getVisits(limit: number = 1000): Promise<PageVisit[]> {
    try {
      return await db.analyticsVisits
        .orderBy("timestamp")
        .reverse()
        .limit(Math.max(1, limit))
        .toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo visitas:`, error);
      return [];
    }
  }

  /**
   * Elimina visitas anteriores a un timestamp
   */
  async deleteOldVisits(timestampThreshold: number): Promise<number> {
    if (timestampThreshold <= 0) {
      throw new Error(`${dbLogPrefix} timestampThreshold debe ser positivo`);
    }
    return db.analyticsVisits
      .where("timestamp")
      .below(timestampThreshold)
      .delete();
  }

  // ========== ANALYTICS PATTERNS ==========

  /**
   * Actualiza un patrón de uso
   */
  async updatePattern(pattern: UsagePattern): Promise<string> {
    if (!pattern?.path)
      throw new Error(`${dbLogPrefix} UsagePattern debe tener path`);
    return db.analyticsPatterns.put(pattern);
  }

  /**
   * Obtiene el patrón de una ruta específica
   */
  async getPattern(path: string): Promise<UsagePattern | undefined> {
    if (!path) throw new Error(`${dbLogPrefix} path es requerido`);
    return db.analyticsPatterns.get(path);
  }

  /**
   * Obtiene todos los patrones registrados
   */
  async getAllPatterns(): Promise<UsagePattern[]> {
    try {
      return await db.analyticsPatterns.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo patrones:`, error);
      return [];
    }
  }

  /**
   * Elimina patrones anteriores a un timestamp
   */
  async deleteOldPatterns(timestampThreshold: number): Promise<number> {
    if (timestampThreshold <= 0) {
      throw new Error(`${dbLogPrefix} timestampThreshold debe ser positivo`);
    }
    return db.analyticsPatterns
      .where("lastVisit")
      .below(timestampThreshold)
      .delete();
  }
}
