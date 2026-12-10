import { logger } from "@/lib/server/logger";
// Script para limpiar COMPLETAMENTE el cache y service workers
// Ejecutar en la consola del navegador para eliminar todo

(async function completeCleanup() {
  logger.info('🧹 LIMPIEZA COMPLETA - Eliminando todo...');
  
  try {
    // 1. Desregistrar TODOS los service workers
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      
      for (const registration of registrations) {
        logger.info('🗑️ Desregistrando Service Worker:', registration.scope);
        await registration.unregister();
      }
      
      logger.info(`✅ ${registrations.length} Service Worker(s) desregistrado(s)`);
    }
    
    // 2. Limpiar TODOS los caches
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      
      for (const cacheName of cacheNames) {
        logger.info('🗑️ Eliminando cache:', cacheName);
        await caches.delete(cacheName);
      }
      
      logger.info(`✅ ${cacheNames.length} cache(s) eliminado(s)`);
    }
    
    // 3. Limpiar TODO el localStorage
    logger.info('🗑️ Limpiando localStorage completo...');
    localStorage.clear();
    logger.info('✅ localStorage limpiado');
    
    // 4. Limpiar sessionStorage
    logger.info('🗑️ Limpiando sessionStorage...');
    sessionStorage.clear();
    logger.info('✅ sessionStorage limpiado');
    
    // 5. Limpiar IndexedDB si existe
    if ('indexedDB' in window) {
      try {
        const databases = await indexedDB.databases();
        for (const db of databases) {
          if (db.name) {
            logger.info('🗑️ Eliminando IndexedDB:', db.name);
            indexedDB.deleteDatabase(db.name);
          }
        }
        logger.info('✅ IndexedDB limpiado');
      } catch (e) {
        logger.info('⚠️ No se pudo limpiar IndexedDB:', e);
      }
    }
    
    // 6. Forzar recarga completa
    logger.info('🔄 Forzando recarga completa...');
    setTimeout(() => {
      window.location.href = window.location.href + '?nocache=' + Date.now();
    }, 1000);
    
  } catch (error) {
    logger.error('❌ Error durante la limpieza completa:', error);
  }
})();

logger.info('📋 INSTRUCCIONES:');
logger.info('1. Ejecuta este script');
logger.info('2. Espera a que recargue');
logger.info('3. Si sigue recargando, cierra y abre el navegador');
logger.info('4. Como último recurso, borra los datos del sitio manualmente');