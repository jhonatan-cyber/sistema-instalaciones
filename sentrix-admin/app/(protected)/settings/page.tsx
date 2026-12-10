"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Palette, Bell, Shield, Database, QrCode } from "lucide-react";
import { ThemeAppearanceSettings } from "@/components/settings/theme-appearance-settings";
import { NotificationSettings } from "@/components/settings/notification-settings";

import { PrivacySecuritySettings } from "@/components/settings/privacy-security-settings";
import { PWASettings } from "@/components/settings/pwa-settings";
import { DatabaseBackupSettings } from "@/components/settings/database-backup-settings";
import { StorefrontSettings } from "@/components/settings/storefront-settings";
import { PricingSettings } from "@/components/settings/pricing-settings";

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("appearance");
  if (!user) {
    return <div className="p-6">Cargando...</div>;
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Configuraciones</h1>
          <p className="text-muted-foreground">
            Personaliza tu experiencia y preferencias del sistema
          </p>
        </div>
      </div>

      {/* Tabs para configuraciones */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <div className="flex justify-center">
          <TabsList className="grid w-full max-w-4xl grid-cols-7">
            <TabsTrigger value="pricing">Precios</TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Apariencia</span>
            </TabsTrigger>
            <TabsTrigger
              value="notifications"
              className="flex items-center gap-2"
            >
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Notificaciones</span>
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Privacidad</span>
            </TabsTrigger>
            <TabsTrigger value="offline" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              <span className="hidden sm:inline">Offline</span>
            </TabsTrigger>
            <TabsTrigger value="backup" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              <span className="hidden sm:inline">Backup</span>
            </TabsTrigger>
            <TabsTrigger value="storefront" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">Storefront</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Apariencia y Tema */}
        <TabsContent value="appearance" className="space-y-4">
          <ThemeAppearanceSettings />
        </TabsContent>

        {/* Notificaciones */}
        <TabsContent value="notifications" className="space-y-4">
          <NotificationSettings />
        </TabsContent>

        {/* Privacidad y Seguridad */}
        <TabsContent value="privacy" className="space-y-4">
          <PrivacySecuritySettings />
        </TabsContent>

        {/* Configuración Offline y PWA */}
        <TabsContent value="offline" className="space-y-4">
          <PWASettings />
        </TabsContent>

        {/* Backup y Restore de Base de Datos */}
        <TabsContent value="backup" className="space-y-4">
          <DatabaseBackupSettings />
        </TabsContent>

        <TabsContent value="pricing" className="space-y-4">
          <PricingSettings />
        </TabsContent>
        <TabsContent value="storefront" className="space-y-4">
          <StorefrontSettings />
        </TabsContent>
      </Tabs>

      {/* Información del Sistema */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Información del Sistema
          </CardTitle>
          <CardDescription>
            Detalles sobre tu cuenta y el estado del sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Usuario</p>
              <p className="text-sm text-muted-foreground">
                {user.firstName} {user.lastName}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Rol</p>
              <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                {user.role}
              </Badge>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Correo</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Estado</p>
              <Badge
                variant={user.status === "active" ? "default" : "destructive"}
              >
                {user.status === "active" ? "Activo" : "Inactivo"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
