import { dbLogPrefix } from "./pwa-db-core";
import { PWADBCacheCatalog } from "./pwa-db-cache-catalog";
import { db } from "./pwa-db-instance";
import type {
  CachedAttendance,
  CachedCashRecord,
  CachedExpense,
  CachedInstallation,
  CachedPayroll,
  CachedPurchase,
  CachedQuotation,
  CachedSale,
} from "./pwa-db-types";

export class PWADBCacheOperations extends PWADBCacheCatalog {





  async cacheSales(sales: CachedSale[]): Promise<string> {
    return this.cacheRecords(db.cachedSales, sales, "sales");
  }




  async getCachedSales(): Promise<CachedSale[]> {
    return this.getCachedRecords(db.cachedSales, "ventas");
  }




  async getCachedSale(id: string): Promise<CachedSale | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedSales.get(id);
  }




  async getUnsyncedSales(): Promise<CachedSale[]> {
    return this.getUnsyncedRecords(db.cachedSales, "ventas");
  }




  async markSaleDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedSales, id);
  }




  async clearSalesCache(): Promise<void> {
    await this.clearCache(db.cachedSales);
  }






  async cacheInstallations(
    installations: CachedInstallation[],
  ): Promise<string> {
    return this.cacheRecords(
      db.cachedInstallations,
      installations,
      "installations",
    );
  }




  async getCachedInstallations(): Promise<CachedInstallation[]> {
    return this.getCachedRecords(db.cachedInstallations, "instalaciones");
  }




  async getCachedInstallation(
    id: string,
  ): Promise<CachedInstallation | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedInstallations.get(id);
  }




  async getUnsyncedInstallations(): Promise<CachedInstallation[]> {
    return this.getUnsyncedRecords(db.cachedInstallations, "instalaciones");
  }




  async markInstallationDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedInstallations, id);
  }




  async clearInstallationsCache(): Promise<void> {
    await this.clearCache(db.cachedInstallations);
  }






  async cacheAttendances(attendances: CachedAttendance[]): Promise<string> {
    return this.cacheRecords(db.cachedAttendances, attendances, "attendances");
  }




  async getCachedAttendances(): Promise<CachedAttendance[]> {
    return this.getCachedRecords(db.cachedAttendances, "asistencias");
  }




  async getUnsyncedAttendances(): Promise<CachedAttendance[]> {
    return this.getUnsyncedRecords(db.cachedAttendances, "asistencias");
  }




  async markAttendanceDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedAttendances, id);
  }




  async clearAttendancesCache(): Promise<void> {
    await this.clearCache(db.cachedAttendances);
  }






  async cacheExpenses(expenses: CachedExpense[]): Promise<string> {
    return this.cacheRecords(db.cachedExpenses, expenses, "expenses");
  }




  async getCachedExpenses(): Promise<CachedExpense[]> {
    return this.getCachedRecords(db.cachedExpenses, "gastos");
  }




  async getUnsyncedExpenses(): Promise<CachedExpense[]> {
    return this.getUnsyncedRecords(db.cachedExpenses, "gastos");
  }




  async markExpenseDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedExpenses, id);
  }




  async clearExpensesCache(): Promise<void> {
    await this.clearCache(db.cachedExpenses);
  }






  async cacheCashRecords(cashRecords: CachedCashRecord[]): Promise<string> {
    return this.cacheRecords(db.cachedCashRecords, cashRecords, "cashRecords");
  }




  async getCachedCashRecords(): Promise<CachedCashRecord[]> {
    return this.getCachedRecords(db.cachedCashRecords, "registros de caja");
  }




  async getUnsyncedCashRecords(): Promise<CachedCashRecord[]> {
    return this.getUnsyncedRecords(db.cachedCashRecords, "registros de caja");
  }




  async markCashRecordDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedCashRecords, id);
  }




  async clearCashRecordsCache(): Promise<void> {
    await this.clearCache(db.cachedCashRecords);
  }






  async cachePayrolls(payrolls: CachedPayroll[]): Promise<string> {
    return this.cacheRecords(db.cachedPayrolls, payrolls, "payrolls");
  }




  async getCachedPayrolls(): Promise<CachedPayroll[]> {
    return this.getCachedRecords(db.cachedPayrolls, "nóminas");
  }




  async getUnsyncedPayrolls(): Promise<CachedPayroll[]> {
    return this.getUnsyncedRecords(db.cachedPayrolls, "nóminas");
  }




  async markPayrollDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedPayrolls, id);
  }




  async clearPayrollsCache(): Promise<void> {
    await this.clearCache(db.cachedPayrolls);
  }






  async cacheQuotations(quotations: CachedQuotation[]): Promise<string> {
    return this.cacheRecords(db.cachedQuotations, quotations, "quotations");
  }




  async getCachedQuotations(): Promise<CachedQuotation[]> {
    return this.getCachedRecords(db.cachedQuotations, "cotizaciones");
  }




  async getUnsyncedQuotations(): Promise<CachedQuotation[]> {
    return this.getUnsyncedRecords(db.cachedQuotations, "cotizaciones");
  }




  async markQuotationDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedQuotations, id);
  }




  async clearQuotationsCache(): Promise<void> {
    await this.clearCache(db.cachedQuotations);
  }






  async cachePurchases(purchases: CachedPurchase[]): Promise<string> {
    return this.cacheRecords(db.cachedPurchases, purchases, "purchases");
  }




  async getCachedPurchases(): Promise<CachedPurchase[]> {
    return this.getCachedRecords(db.cachedPurchases, "compras");
  }




  async getUnsyncedPurchases(): Promise<CachedPurchase[]> {
    return this.getUnsyncedRecords(db.cachedPurchases, "compras");
  }




  async markPurchaseDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedPurchases, id);
  }




  async clearPurchasesCache(): Promise<void> {
    await this.clearCache(db.cachedPurchases);
  }
}
