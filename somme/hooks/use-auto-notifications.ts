import { useEffect, useState, useRef, useCallback } from "react";
import { usePWANotifications } from "@/lib/pwa-notifications";
import { useNotificationStatus } from "@/hooks/use-notification-status";

interface AutoNotificationsOptions {
  enabled?: boolean;
  delay?: number; // Delay en milisegundos antes de intentar activar
  maxRetries?: number;
  retryDelay?: number;
}

export function useAutoNotifications({
  enabled = true,
  delay = 3000, // 3 segundos por defecto
  maxRetries = 3,
  retryDelay = 5000, // 5 segundos entre reintentos
}: AutoNotificationsOptions = {}) {
  const { requestPermission, subscribeToPush } = usePWANotifications();
  const { status, refresh: refreshStatus } = useNotificationStatus();
  const [isAttempting, setIsAttempting] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lastAttempt, setLastAttempt] = useState<Date | null>(null);

  // Usar refs para evitar re-renders infinitos
  const enabledRef = useRef(enabled);
  const attemptsRef = useRef(attempts);
  const isAttemptingRef = useRef(isAttempting);
  const timersRef = useRef<{
    timeout?: NodeJS.Timeout;
    interval?: NodeJS.Timeout;
  }>({});

  // Actualizar refs cuando cambien los valores
  useEffect(() => {
    enabledRef.current = enabled;
    attemptsRef.current = attempts;
    isAttemptingRef.current = isAttempting;
  }, [enabled, attempts, isAttempting]);

  const attemptAutoActivation = useCallback(async (): Promise<boolean> => {
    if (!enabledRef.current || isAttemptingRef.current) return false;

    // No intentar si ya está activo o fue denegado
    if (status.isActive || status.permission === "denied") return false;

    // No intentar si ya se hicieron muchos intentos
    if (attemptsRef.current >= maxRetries) return false;

    // Verificar si ya pasó suficiente tiempo desde el último intento
    if (lastAttempt && Date.now() - lastAttempt.getTime() < retryDelay) {
      return false;
    }

    setIsAttempting(true);
    setAttempts((prev) => prev + 1);
    setLastAttempt(new Date());

    try {
      // Verificar soporte del navegador
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        return false;
      }

      // Verificar si ya existe una suscripción
      try {
        const registration = await navigator.serviceWorker.ready;
        const existingSubscription =
          await registration.pushManager.getSubscription();

        if (existingSubscription) {
          localStorage.setItem("notifications-subscribed", "true");
          refreshStatus();
          return true;
        }
      } catch (error) {
        // noop: si falla esta verificación inicial, seguimos con el flujo controlado de activación
      }

      // Solo intentar si los permisos están en default (no han sido respondidos)
      if (Notification.permission === "default") {
        const permission = await requestPermission();

        if (permission !== "granted") {
          return false;
        }
      } else if (Notification.permission !== "granted") {
        return false;
      }

      // Intentar suscribirse
      try {
        const subscribed = await subscribeToPush();

        if (subscribed) {
          localStorage.setItem("notifications-subscribed", "true");
          localStorage.setItem("notifications-auto-activated", "true");
          refreshStatus();

          // Mostrar notificación de éxito discreta
          if (Notification.permission === "granted") {
            new Notification("🔔 Notificaciones activadas", {
              body: "Recibirás alertas importantes automáticamente.",
              icon: "/icons/manifest-icon-192.maskable.png",
              tag: "auto-activation",
              silent: true, // Notificación silenciosa
            });
          }

          return true;
        }

        return false;
      } catch (subscribeError) {
        // Si es error de autorización o de servicio push del navegador, no reintentar
        if (
          subscribeError instanceof Error &&
          (
            subscribeError.message.includes("Unauthorized") ||
            subscribeError.message.includes("push service error") ||
            subscribeError.message.includes("no active Service Worker") ||
            subscribeError.message.includes("servicio push del navegador")
          )
        ) {
          setAttempts(maxRetries); // Marcar como máximo intentos para no reintentar
          return false;
        }

        // Para otros errores, permitir reintentos
        return false;
      }
    } catch (error) {
      return false;
    } finally {
      setIsAttempting(false);
    }
  }, [
    status.isActive,
    status.permission,
    maxRetries,
    lastAttempt,
    retryDelay,
    requestPermission,
    subscribeToPush,
    refreshStatus,
  ]);

  // Efecto principal - solo se ejecuta una vez al montar
  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      if (timersRef.current.timeout) {
        clearTimeout(timersRef.current.timeout);
        timersRef.current.timeout = undefined;
      }
      if (timersRef.current.interval) {
        clearInterval(timersRef.current.interval);
        timersRef.current.interval = undefined;
      }
      return;
    }

    // No intentar si ya está activo o fue denegado permanentemente
    if (status.isActive || status.permission === "denied") return;

    // No intentar si ya se activó automáticamente antes
    const wasAutoActivated =
      localStorage.getItem("notifications-auto-activated") === "true";
    if (wasAutoActivated) return;

    // No intentar si fue rechazado recientemente por el usuario
    const dismissedUntil = localStorage.getItem(
      "notifications-dismissed-until",
    );
    if (dismissedUntil && Date.now() < parseInt(dismissedUntil)) return;

    // Limpiar timers anteriores
    if (timersRef.current.timeout) {
      clearTimeout(timersRef.current.timeout);
    }
    if (timersRef.current.interval) {
      clearInterval(timersRef.current.interval);
    }

    // Programar intento automático inicial
    timersRef.current.timeout = setTimeout(() => {
      attemptAutoActivation();
    }, delay);

    // Programar reintentos periódicos
    timersRef.current.interval = setInterval(() => {
      if (
        !isAttemptingRef.current &&
        attemptsRef.current < maxRetries &&
        enabledRef.current &&
        !status.isActive &&
        status.permission !== "denied"
      ) {
        attemptAutoActivation();
      }
    }, retryDelay * 2);

    // Cleanup
    return () => {
      if (timersRef.current.timeout) {
        clearTimeout(timersRef.current.timeout);
      }
      if (timersRef.current.interval) {
        clearInterval(timersRef.current.interval);
      }
    };
  }, [
    attemptAutoActivation,
    delay,
    enabled,
    maxRetries,
    retryDelay,
    status.isActive,
    status.permission,
  ]);

  // Cleanup al desmontar
  useEffect(() => {
    return () => {
      if (timersRef.current.timeout) {
        clearTimeout(timersRef.current.timeout);
      }
      if (timersRef.current.interval) {
        clearInterval(timersRef.current.interval);
      }
    };
  }, []);

  return {
    isAttempting,
    attempts,
    maxRetries,
    lastAttempt,
    canRetry: attempts < maxRetries && !isAttempting,
    manualActivation: attemptAutoActivation,
  };
}
