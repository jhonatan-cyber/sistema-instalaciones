"use client";

import { useEffect, useState } from "react";

export default function ClearSwCachePage() {
  const [status, setStatus] = useState("Iniciando limpieza del almacenamiento local...");

  useEffect(() => {
    async function clearBrowserData(): Promise<void> {
      try {
        if ("serviceWorker" in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((registration) => registration.unregister()));
          setStatus(`${registrations.length} service worker(s) desregistrado(s).`);
        }

        if ("caches" in window) {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
          setStatus((current) => `${current} ${cacheNames.length} caché(s) eliminada(s).`);
        }

        localStorage.clear();
        sessionStorage.clear();

        if ("indexedDB" in window) {
          try {
            const databases = await indexedDB.databases();
            for (const database of databases) {
              if (database.name) indexedDB.deleteDatabase(database.name);
            }
          } catch {
            setStatus("Los demás datos se limpiaron; no se pudo limpiar IndexedDB.");
          }
        }

        setStatus("Limpieza completada. Cierra y vuelve a abrir la aplicación.");
      } catch {
        setStatus("No se pudo completar la limpieza. Revisa la consola del navegador.");
      }
    }

    void clearBrowserData();
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-3 p-6">
      <h1 className="text-2xl font-semibold">Limpieza de datos locales</h1>
      <p role="status" aria-live="polite" className="text-muted-foreground">
        {status}
      </p>
    </main>
  );
}