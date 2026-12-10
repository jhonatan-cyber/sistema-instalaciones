import { useEffect, useState, useRef, useCallback } from "react";
import { usePWANotifications } from "@/lib/pwa-notifications";
import { useNotificationStatus } from "@/hooks/use-notification-status";

interface AutoNotificationsOptions {
  enabled?: boolean;
  delay?: number;
  maxRetries?: number;
  retryDelay?: number;
}

export function useAutoNotifications({
  enabled = true,
  delay = 3000,
  maxRetries = 3,
  retryDelay = 5000,
}: AutoNotificationsOptions = {}) {
  const { requestPermission, subscribeToPush } = usePWANotifications();
  const { status, refresh: refreshStatus } = useNotificationStatus();
  const [isAttempting, setIsAttempting] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lastAttempt, setLastAttempt] = useState<Date | null>(null);


  const enabledRef = useRef(enabled);
  const attemptsRef = useRef(attempts);
  const isAttemptingRef = useRef(isAttempting);
  const timersRef = useRef<{
    timeout?: NodeJS.Timeout;
    interval?: NodeJS.Timeout;
  }>({});


  useEffect(() => {
    enabledRef.current = enabled;
    attemptsRef.current = attempts;
    isAttemptingRef.current = isAttempting;
  }, [enabled, attempts, isAttempting]);

  const attemptAutoActivation = useCallback(async (): Promise<boolean> => {
    if (!enabledRef.current || isAttemptingRef.current) return false;


    if (status.isActive || status.permission === "denied") return false;


    if (attemptsRef.current >= maxRetries) return false;


    if (lastAttempt && Date.now() - lastAttempt.getTime() < retryDelay) {
      return false;
    }

    setIsAttempting(true);
    setAttempts((prev) => prev + 1);
    setLastAttempt(new Date());

    try {

      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        return false;
      }


      try {
        const registration = await navigator.serviceWorker.ready;
        const existingSubscription =
          await registration.pushManager.getSubscription();

        if (existingSubscription) {
          localStorage.setItem("notifications-subscribed", "true");
          refreshStatus();
          return true;
        }
      } catch  {

      }


      if (Notification.permission === "default") {
        const permission = await requestPermission();

        if (permission !== "granted") {
          return false;
        }
      } else if (Notification.permission !== "granted") {
        return false;
      }


      try {
        const subscribed = await subscribeToPush();

        if (subscribed) {
          localStorage.setItem("notifications-subscribed", "true");
          localStorage.setItem("notifications-auto-activated", "true");
          refreshStatus();


          if (Notification.permission === "granted") {
            new Notification("🔔 Notificaciones activadas", {
              body: "Recibirás alertas importantes automáticamente.",
              icon: "/icons/manifest-icon-192.maskable.png",
              tag: "auto-activation",
              silent: true,
            });
          }

          return true;
        }

        return false;
      } catch (subscribeError) {

        if (
          subscribeError instanceof Error &&
          (
            subscribeError.message.includes("Unauthorized") ||
            subscribeError.message.includes("push service error") ||
            subscribeError.message.includes("no active Service Worker") ||
            subscribeError.message.includes("servicio push del navegador")
          )
        ) {
          setAttempts(maxRetries);
          return false;
        }


        return false;
      }
    } catch  {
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


    if (status.isActive || status.permission === "denied") return;


    const wasAutoActivated =
      localStorage.getItem("notifications-auto-activated") === "true";
    if (wasAutoActivated) return;


    const dismissedUntil = localStorage.getItem(
      "notifications-dismissed-until",
    );
    if (dismissedUntil && Date.now() < parseInt(dismissedUntil)) return;


    if (timersRef.current.timeout) {
      clearTimeout(timersRef.current.timeout);
    }
    if (timersRef.current.interval) {
      clearInterval(timersRef.current.interval);
    }


    timersRef.current.timeout = setTimeout(() => {
      attemptAutoActivation();
    }, delay);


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
