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
import { Button } from "@/components/ui/button";
import { Database, Download, Trash2 } from "lucide-react";
import type {
  PrivacySecuritySettings,
  UpdatePrivacySetting,
} from "./privacy-security-settings-model";
import { dataRetentionOptions } from "./privacy-security-settings-model";

export function DataManagementCard({
  isDeleting,
  isExporting,
  onDeleteAccount,
  onExportData,
  settings,
  updateSetting,
}: {
  isDeleting: boolean;
  isExporting: boolean;
  onDeleteAccount: () => void;
  onExportData: () => void;
  settings: PrivacySecuritySettings;
  updateSetting: UpdatePrivacySetting;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Gestion de Datos
        </CardTitle>
        <CardDescription>
          Controla tus datos personales y tu cuenta
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="dataRetention">Retencion de Datos</Label>
          <Select
            value={settings.dataRetention.toString()}
            onValueChange={(value) =>
              updateSetting("dataRetention", parseInt(value))
            }
          >
            <SelectTrigger className="rounded-full">
              <SelectValue placeholder="Selecciona periodo de retencion" />
            </SelectTrigger>
            <SelectContent>
              {dataRetentionOptions.map((option) => (
                <SelectItem key={option.value} value={option.value.toString()}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="dataExport">Exportar Datos</Label>
              <p className="text-sm text-muted-foreground">
                Descargar una copia de tu informacion personal
              </p>
            </div>
            <Switch
              id="dataExport"
              checked={settings.dataExport}
              onCheckedChange={(checked) =>
                updateSetting("dataExport", checked)
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="accountDeletion">Eliminar Cuenta</Label>
              <p className="text-sm text-muted-foreground">
                Permite la eliminacion permanente de tu cuenta
              </p>
            </div>
            <Switch
              id="accountDeletion"
              checked={settings.accountDeletion}
              onCheckedChange={(checked) =>
                updateSetting("accountDeletion", checked)
              }
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-4">
          <Button
            variant="outline"
            onClick={onExportData}
            disabled={!settings.dataExport || isExporting}
            className="flex items-center gap-2"
          >
            {isExporting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Exportando...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Exportar Mis Datos
              </>
            )}
          </Button>

          {settings.accountDeletion && (
            <Button
              variant="destructive"
              onClick={onDeleteAccount}
              disabled={isDeleting}
              className="flex items-center gap-2"
            >
              {isDeleting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Eliminando...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Eliminar Cuenta
                </>
              )}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
