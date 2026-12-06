"use client";

import { useAutoNotifications } from "@/hooks/use-auto-notifications";
import { useAuth } from "@/lib/auth-context";

interface AutoNotificationsProps {
  enabled?: boolean;
  delay?: number;
  maxRetries?: number;
}

export function AutoNotifications({
  enabled = true,
  delay = 3000,
  maxRetries = 3,
}: AutoNotificationsProps) {
  const { user } = useAuth();

  // Solo intentar activar si hay usuario autenticado
  const shouldEnable = enabled && !!user;

  const {
    isAttempting,
    attempts,
    maxRetries: max,
  } = useAutoNotifications({
    enabled: shouldEnable,
    delay,
    maxRetries,
  });

  // Este componente no renderiza nada visible
  // Solo maneja la lógica de activación automática en el fondo

  return null;
}
