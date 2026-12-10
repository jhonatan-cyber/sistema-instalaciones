import { logger } from "@/lib/server/logger";
import { dbLogPrefix, PWADBCore } from "./pwa-db-core";
import { db } from "./pwa-db-instance";
import type { CachedClient, CachedProduct, CachedUser } from "./pwa-db-types";

export class PWADBCacheCatalog extends PWADBCore {





  async cacheProducts(products: CachedProduct[]): Promise<string> {
    return this.cacheRecords(db.cachedProducts, products, "products");
  }




  async getCachedProducts(): Promise<CachedProduct[]> {
    return this.getCachedRecords(db.cachedProducts, "productos");
  }




  async getCachedProduct(id: string): Promise<CachedProduct | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedProducts.get(id);
  }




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




  async markProductDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedProducts, id);
  }




  async getUnsyncedProducts(): Promise<CachedProduct[]> {
    return this.getUnsyncedRecords(db.cachedProducts, "productos");
  }




  async clearProductsCache(): Promise<void> {
    await this.clearCache(db.cachedProducts);
  }






  async cacheClients(clients: CachedClient[]): Promise<string> {
    return this.cacheRecords(db.cachedClients, clients, "clients");
  }




  async getCachedClients(): Promise<CachedClient[]> {
    return this.getCachedRecords(db.cachedClients, "clientes");
  }




  async getCachedClient(id: string): Promise<CachedClient | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedClients.get(id);
  }




  async markClientDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedClients, id);
  }




  async getUnsyncedClients(): Promise<CachedClient[]> {
    return this.getUnsyncedRecords(db.cachedClients, "clientes");
  }




  async clearClientsCache(): Promise<void> {
    await this.clearCache(db.cachedClients);
  }






  async cacheUsers(users: CachedUser[]): Promise<string> {
    return this.cacheRecords(db.cachedUsers, users, "users");
  }




  async getCachedUsers(): Promise<CachedUser[]> {
    return this.getCachedRecords(db.cachedUsers, "usuarios");
  }




  async getCachedUser(id: string): Promise<CachedUser | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedUsers.get(id);
  }




  async getUnsyncedUsers(): Promise<CachedUser[]> {
    return this.getUnsyncedRecords(db.cachedUsers, "usuarios");
  }




  async markUserDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedUsers, id);
  }




  async clearUsersCache(): Promise<void> {
    await this.clearCache(db.cachedUsers);
  }
}
