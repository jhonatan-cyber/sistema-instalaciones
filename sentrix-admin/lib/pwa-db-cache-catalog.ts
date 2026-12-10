import { logger } from "@/lib/server/logger";
import { dbLogPrefix, PWADBCore } from "./pwa-db-core";
import { db } from "./pwa-db-instance";
import type { CachedClient, CachedProduct, CachedUser } from "./pwa-db-types";

export class PWADBCacheCatalog extends PWADBCore {
  // ========== CACHED PRODUCTS ==========

  /**
   * Almacena productos en caché
   */
  async cacheProducts(products: CachedProduct[]): Promise<string> {
    return this.cacheRecords(db.cachedProducts, products, "products");
  }

  /**
   * Obtiene todos los productos en caché
   */
  async getCachedProducts(): Promise<CachedProduct[]> {
    return this.getCachedRecords(db.cachedProducts, "productos");
  }

  /**
   * Obtiene un producto específico del caché
   */
  async getCachedProduct(id: string): Promise<CachedProduct | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedProducts.get(id);
  }

  /**
   * Obtiene productos de una categoría
   */
  async getCachedProductsByCategory(
    categoryId: string,
  ): Promise<CachedProduct[]> {
    if (!categoryId) throw new Error(`${dbLogPrefix} categoryId es requerido`);
    try {
      return await db.cachedProducts
        .where("categoryId")
        .equals(categoryId)
        .toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo productos por categoría:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca un producto como modificado
   */
  async markProductDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedProducts, id);
  }

  /**
   * Obtiene productos no sincronizados
   */
  async getUnsyncedProducts(): Promise<CachedProduct[]> {
    return this.getUnsyncedRecords(db.cachedProducts, "productos");
  }

  /**
   * Limpia el caché de productos
   */
  async clearProductsCache(): Promise<void> {
    await this.clearCache(db.cachedProducts);
  }

  // ========== CACHED CLIENTS ==========

  /**
   * Almacena clientes en caché
   */
  async cacheClients(clients: CachedClient[]): Promise<string> {
    return this.cacheRecords(db.cachedClients, clients, "clients");
  }

  /**
   * Obtiene todos los clientes en caché
   */
  async getCachedClients(): Promise<CachedClient[]> {
    return this.getCachedRecords(db.cachedClients, "clientes");
  }

  /**
   * Obtiene un cliente específico del caché
   */
  async getCachedClient(id: string): Promise<CachedClient | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedClients.get(id);
  }

  /**
   * Marca un cliente como modificado
   */
  async markClientDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedClients, id);
  }

  /**
   * Obtiene clientes no sincronizados
   */
  async getUnsyncedClients(): Promise<CachedClient[]> {
    return this.getUnsyncedRecords(db.cachedClients, "clientes");
  }

  /**
   * Limpia el caché de clientes
   */
  async clearClientsCache(): Promise<void> {
    await this.clearCache(db.cachedClients);
  }

  // ========== CACHED USERS ==========

  /**
   * Almacena usuarios en caché
   */
  async cacheUsers(users: CachedUser[]): Promise<string> {
    return this.cacheRecords(db.cachedUsers, users, "users");
  }

  /**
   * Obtiene todos los usuarios en caché
   */
  async getCachedUsers(): Promise<CachedUser[]> {
    return this.getCachedRecords(db.cachedUsers, "usuarios");
  }

  /**
   * Obtiene un usuario específico del caché
   */
  async getCachedUser(id: string): Promise<CachedUser | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedUsers.get(id);
  }

  /**
   * Obtiene usuarios no sincronizados
   */
  async getUnsyncedUsers(): Promise<CachedUser[]> {
    return this.getUnsyncedRecords(db.cachedUsers, "usuarios");
  }

  /**
   * Marca un usuario como modificado
   */
  async markUserDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedUsers, id);
  }

  /**
   * Limpia el caché de usuarios
   */
  async clearUsersCache(): Promise<void> {
    await this.clearCache(db.cachedUsers);
  }
}
