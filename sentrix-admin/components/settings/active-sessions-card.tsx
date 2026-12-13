import {
  Activity,
  Clock,
  Globe,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ActiveSession } from "./privacy-security-settings-model";

export function ActiveSessionsCard({
  activeSessions,
  isLoadingSessions,
  onRevokeAll,
  onRevokeSession,
}: {
  activeSessions: ActiveSession[];
  isLoadingSessions: boolean;
  onRevokeAll: () => void;
  onRevokeSession: (session: ActiveSession) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Sesiones Activas
        </CardTitle>
        <CardDescription>
          Gestiona las sesiones activas en tus dispositivos
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoadingSessions ? (
          <div className="text-center py-8 text-muted-foreground">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-current mx-auto mb-2"></div>
            <p>Cargando sesiones activas...</p>
          </div>
        ) : activeSessions.length > 0 ? (
          <>
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm text-muted-foreground">
                {activeSessions.length} sesion(es) activa(s)
              </p>
              {activeSessions.length > 1 && (
                <Button variant="outline" size="sm" onClick={onRevokeAll}>
                  Cerrar todas las demas sesiones
                </Button>
              )}
            </div>
            {activeSessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-muted">
                    {session.device?.includes("iPhone") ||
                    session.device?.includes("Android") ? (
                      <Smartphone className="h-5 w-5 text-muted-foreground" />
                    ) : session.device?.includes("iPad") ||
                      session.device?.includes("Tablet") ? (
                      <Tablet className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <Monitor className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">
                      {session.device || "Dispositivo desconocido"}
                    </p>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        {session.location || "Ubicacion desconocida"}
                      </span>
                      <span className="hidden sm:inline"> - </span>
                      <span>{session.browser || "Navegador desconocido"}</span>
                      <span className="hidden sm:inline"> - </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {session.lastActive || "Desconocido"}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      IP: {session.ipAddress || "127.0.0.1"} - ID:{" "}
                      {session.sessionId?.substring(0, 12) || "Unknown"}...
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {session.current && (
                    <Badge variant="default" className="shrink-0">
                      Sesion Actual
                    </Badge>
                  )}
                  {!session.current && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRevokeSession(session)}
                      className="shrink-0"
                    >
                      Cerrar Sesion
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No hay sesiones activas</p>
            <p className="text-xs mt-1">
              Las sesiones apareceran aqui cuando inicies sesion
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
