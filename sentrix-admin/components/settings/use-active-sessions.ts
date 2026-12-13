import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import type { ActiveSession } from "./privacy-security-settings-model";

export function useActiveSessions(enabled: boolean) {
  const { user } = useAuth();
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);

  const loadActiveSessions = async () => {
    if (!user) return;

    setIsLoadingSessions(true);
    try {
      const response = await fetch("/api/sessions/active", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setActiveSessions(data.data || []);
      } else {
        setActiveSessions([]);
      }
    } catch {
      setActiveSessions([]);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (enabled && user) {
      loadActiveSessions();
    }
  }, [enabled, user]);

  const handleRevokeSession = async (sessionToRevoke: ActiveSession) => {
    if (!user) return;

    try {
      const response = await fetch("/api/sessions/active", {
        method: "DELETE",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: sessionToRevoke.sessionId,
        }),
      });

      if (response.ok) {
        setActiveSessions((prev) =>
          prev.filter((session) => session.id !== sessionToRevoke.id),
        );
        toast.success("Sesion revocada", {
          description: "La sesion ha sido cerrada exitosamente",
        });
      } else {
        const error = await response.json();
        toast.error("Error al revocar sesion", {
          description: error.error || "Ocurrio un error",
        });
      }
    } catch {
      toast.error("Error al revocar sesion");
    }
  };

  const handleRevokeAllSessions = async () => {
    if (!user) return;

    if (
      !confirm(
        "¿Estas seguro de que deseas cerrar todas las demas sesiones? Esta accion no se puede deshacer.",
      )
    ) {
      return;
    }

    try {
      const response = await fetch("/api/sessions/active", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result = await response.json();
        loadActiveSessions();
        toast.success("Sesiones cerradas", {
          description:
            result.message || "Todas las demas sesiones han sido cerradas",
        });
      } else {
        const error = await response.json();
        toast.error("Error al cerrar sesiones", {
          description: error.error || "Ocurrio un error",
        });
      }
    } catch {
      toast.error("Error al cerrar sesiones");
    }
  };

  return {
    activeSessions,
    handleRevokeAllSessions,
    handleRevokeSession,
    isLoadingSessions,
    loadActiveSessions,
  };
}
