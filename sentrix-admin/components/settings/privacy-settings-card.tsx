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
import { Eye } from "lucide-react";
import type {
  PrivacySecuritySettings,
  UpdatePrivacySetting,
} from "./privacy-security-settings-model";
import { visibilityOptions } from "./privacy-security-settings-model";

export function PrivacySettingsCard({
  settings,
  updateSetting,
}: {
  settings: PrivacySecuritySettings;
  updateSetting: UpdatePrivacySetting;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="h-5 w-5" />
          Privacidad
        </CardTitle>
        <CardDescription>
          Controla quien puede ver tu informacion y como se comparte
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="profileVisibility">Visibilidad del Perfil</Label>
          <Select
            value={settings.profileVisibility}
            onValueChange={(value) =>
              updateSetting(
                "profileVisibility",
                value as PrivacySecuritySettings["profileVisibility"],
              )
            }
          >
            <SelectTrigger className="rounded-full">
              <SelectValue placeholder="Selecciona visibilidad" />
            </SelectTrigger>
            <SelectContent>
              {visibilityOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex flex-col">
                    <span>{option.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="showEmail">Mostrar Email</Label>
              <p className="text-sm text-muted-foreground">
                Permitir que otros vean tu direccion de email
              </p>
            </div>
            <Switch
              id="showEmail"
              checked={settings.showEmail}
              onCheckedChange={(checked) => updateSetting("showEmail", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="showPhone">Mostrar Telefono</Label>
              <p className="text-sm text-muted-foreground">
                Permitir que otros vean tu numero de telefono
              </p>
            </div>
            <Switch
              id="showPhone"
              checked={settings.showPhone}
              onCheckedChange={(checked) => updateSetting("showPhone", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="dataSharing">Compartir Datos Analiticos</Label>
              <p className="text-sm text-muted-foreground">
                Ayudarnos a mejorar compartiendo datos de uso anonimos
              </p>
            </div>
            <Switch
              id="dataSharing"
              checked={settings.dataSharing}
              onCheckedChange={(checked) =>
                updateSetting("dataSharing", checked)
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="sessionManagement">Gestion de Sesiones</Label>
              <p className="text-sm text-muted-foreground">
                Permitir ver y cerrar sesiones activas
              </p>
            </div>
            <Switch
              id="sessionManagement"
              checked={settings.sessionManagement}
              onCheckedChange={(checked) =>
                updateSetting("sessionManagement", checked)
              }
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
