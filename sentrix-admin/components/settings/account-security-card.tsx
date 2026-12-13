import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Shield } from "lucide-react";
import type {
  PrivacySecuritySettings,
  UpdatePrivacySetting,
} from "./privacy-security-settings-model";
import {
  passwordChangeOptions,
  sessionTimeoutOptions,
} from "./privacy-security-settings-model";

export function AccountSecurityCard({
  onDisable2FA,
  onEnable2FA,
  settings,
  updateSetting,
}: {
  onDisable2FA: () => void;
  onEnable2FA: () => void;
  settings: PrivacySecuritySettings;
  updateSetting: UpdatePrivacySetting;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Seguridad de Cuenta
        </CardTitle>
        <CardDescription>
          Configura las opciones de seguridad para proteger tu cuenta
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="twoFactorEnabled">
                Autenticacion de Dos Factores
              </Label>
              <p className="text-sm text-muted-foreground">
                Anade una capa extra de seguridad a tu cuenta
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="twoFactorEnabled"
                checked={settings.twoFactorEnabled}
                onCheckedChange={(checked) =>
                  checked ? onEnable2FA() : onDisable2FA()
                }
              />
              {settings.twoFactorEnabled && (
                <Badge variant="default" className="text-xs">
                  Activo
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="loginNotifications">
                Notificaciones de Inicio
              </Label>
              <p className="text-sm text-muted-foreground">
                Recibe alertas cuando inicies sesion en nuevos dispositivos
              </p>
            </div>
            <Switch
              id="loginNotifications"
              checked={settings.loginNotifications}
              onCheckedChange={(checked) =>
                updateSetting("loginNotifications", checked)
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="suspiciousActivityAlert">
                Alertas de Actividad Sospechosa
              </Label>
              <p className="text-sm text-muted-foreground">
                Notifica sobre actividades inusuales en tu cuenta
              </p>
            </div>
            <Switch
              id="suspiciousActivityAlert"
              checked={settings.suspiciousActivityAlert}
              onCheckedChange={(checked) =>
                updateSetting("suspiciousActivityAlert", checked)
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="requirePasswordChange">
                Cambiar Contrasena Periodicamente
              </Label>
              <p className="text-sm text-muted-foreground">
                Requiere actualizar tu contrasena cada cierto tiempo
              </p>
            </div>
            <Switch
              id="requirePasswordChange"
              checked={settings.requirePasswordChange}
              onCheckedChange={(checked) =>
                updateSetting("requirePasswordChange", checked)
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="sessionTimeout">Tiempo de Espera de Sesion</Label>
            <Select
              value={settings.sessionTimeout.toString()}
              onValueChange={(value) =>
                updateSetting("sessionTimeout", parseInt(value))
              }
            >
              <SelectTrigger className="rounded-full">
                <SelectValue placeholder="Selecciona tiempo de espera" />
              </SelectTrigger>
              <SelectContent>
                {sessionTimeoutOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value.toString()}
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {settings.requirePasswordChange && (
            <div className="space-y-2">
              <Label htmlFor="passwordChangeDays">Frecuencia de Cambio</Label>
              <Select
                value={settings.passwordChangeDays.toString()}
                onValueChange={(value) =>
                  updateSetting("passwordChangeDays", parseInt(value))
                }
              >
                <SelectTrigger className="rounded-full">
                  <SelectValue placeholder="Selecciona frecuencia" />
                </SelectTrigger>
                <SelectContent>
                  {passwordChangeOptions.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value.toString()}
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
