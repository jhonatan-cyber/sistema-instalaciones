"use client"

import { useEffect, useMemo, useState } from "react"
import { Eye, LayoutGrid, Laptop, Moon, Palette, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  applyAppearanceSettings,
  clearAppearanceSettings,
  DEFAULT_APPEARANCE_SETTINGS,
  loadAppearanceSettings,
  saveAppearanceSettings,
  type AppearanceSettings,
} from "@/lib/appearance-settings"

export function ThemeAppearanceSettings() {
  const { resolvedTheme, setTheme } = useTheme()
  const [isSaving, setIsSaving] = useState(false)
  const [settings, setSettings] = useState<AppearanceSettings>(DEFAULT_APPEARANCE_SETTINGS)

  useEffect(() => {
    const loaded = loadAppearanceSettings()
    setSettings(loaded)
    applyAppearanceSettings(loaded)
    setTheme(loaded.theme)
  }, [setTheme])

  const updateSetting = <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => {
    const next = { ...settings, [key]: value } as AppearanceSettings
    setSettings(next)
    applyAppearanceSettings(next)
    saveAppearanceSettings(next)

    if (key === "theme") {
      setTheme(value as AppearanceSettings["theme"])
    }
  }

  const handleSaveSettings = async () => {
    setIsSaving(true)
    try {
      saveAppearanceSettings(settings)
      applyAppearanceSettings(settings)
      setTheme(settings.theme)

      toast.success("Apariencia actualizada", {
        description: "Los cambios han sido aplicados correctamente",
      })
    } catch {
      toast.error("Error al guardar apariencia")
    } finally {
      setIsSaving(false)
    }
  }

  useEffect(() => {
    const onSaveAll = () => {
      void handleSaveSettings()
    }
    window.addEventListener("settings-save-all", onSaveAll)
    return () => window.removeEventListener("settings-save-all", onSaveAll)
  })

  const handleResetSettings = () => {
    setSettings(DEFAULT_APPEARANCE_SETTINGS)
    clearAppearanceSettings()
    applyAppearanceSettings(DEFAULT_APPEARANCE_SETTINGS)
    setTheme(DEFAULT_APPEARANCE_SETTINGS.theme)
    toast.success("Apariencia restablecida")
  }

  const themeOptions = useMemo(
    () => [
      { value: "light", label: "Claro", icon: Sun },
      { value: "dark", label: "Oscuro", icon: Moon },
      { value: "system", label: "Sistema", icon: Laptop },
    ],
    [],
  )

  const fontSizeOptions = useMemo(
    () => [
      { value: "small", label: "Pequeno" },
      { value: "medium", label: "Mediano" },
      { value: "large", label: "Grande" },
      { value: "extra-large", label: "Extra grande" },
    ],
    [],
  )

  const densityOptions = useMemo(
    () => [
      { value: "compact", label: "Compacto" },
      { value: "comfortable", label: "Comodo" },
      { value: "spacious", label: "Espacioso" },
    ],
    [],
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Tema
          </CardTitle>
          <CardDescription>Selecciona el tema visual que prefieras para la interfaz.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <RadioGroup
            value={settings.theme}
            onValueChange={(value) => updateSetting("theme", value as AppearanceSettings["theme"])}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {themeOptions.map((option) => {
              const Icon = option.icon
              const isCurrent =
                option.value === "system" ? settings.theme === "system" : resolvedTheme === option.value

              return (
                <div key={option.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={option.value} id={option.value} />
                  <Label
                    htmlFor={option.value}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg border p-3 hover:bg-accent"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{option.label}</span>
                    {isCurrent ? (
                      <Badge variant="secondary" className="ml-auto">
                        Actual
                      </Badge>
                    ) : null}
                  </Label>
                </div>
              )
            })}
          </RadioGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Tipografia y tamano
          </CardTitle>
          <CardDescription>Ajusta el tamano de fuente y la densidad visual.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fontSize">Tamano de fuente</Label>
            <Select
              value={settings.fontSize}
              onValueChange={(value) => updateSetting("fontSize", value as AppearanceSettings["fontSize"])}
            >
              <SelectTrigger id="fontSize" className="rounded-full">
                <SelectValue placeholder="Selecciona tamano de fuente" />
              </SelectTrigger>
              <SelectContent>
                {fontSizeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="layoutDensity">Densidad de interfaz</Label>
            <Select
              value={settings.layoutDensity}
              onValueChange={(value) =>
                updateSetting("layoutDensity", value as AppearanceSettings["layoutDensity"])
              }
            >
              <SelectTrigger id="layoutDensity" className="rounded-full">
                <SelectValue placeholder="Selecciona densidad" />
              </SelectTrigger>
              <SelectContent>
                {densityOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5" />
            Layout y espaciado
          </CardTitle>
          <CardDescription>Configura como se distribuyen los elementos en pantalla.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="sidebarCollapsed">Sidebar contraido por defecto</Label>
              <p className="text-sm text-muted-foreground">Inicia con el menu lateral compacto.</p>
            </div>
            <Switch
              id="sidebarCollapsed"
              checked={settings.sidebarCollapsed}
              onCheckedChange={(checked) => updateSetting("sidebarCollapsed", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="compactMode">Modo compacto</Label>
              <p className="text-sm text-muted-foreground">Reduce espaciados en paneles y tablas.</p>
            </div>
            <Switch
              id="compactMode"
              checked={settings.compactMode}
              onCheckedChange={(checked) => updateSetting("compactMode", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="animationsEnabled">Animaciones</Label>
              <p className="text-sm text-muted-foreground">Activa o desactiva transiciones visuales.</p>
            </div>
            <Switch
              id="animationsEnabled"
              checked={settings.animationsEnabled}
              onCheckedChange={(checked) => updateSetting("animationsEnabled", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="highContrast">Alto contraste</Label>
              <p className="text-sm text-muted-foreground">Mejora la legibilidad del contenido.</p>
            </div>
            <Switch
              id="highContrast"
              checked={settings.highContrast}
              onCheckedChange={(checked) => updateSetting("highContrast", checked)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vista previa</CardTitle>
          <CardDescription>Previsualiza como se veran tus configuraciones.</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={`rounded-lg border p-4 ${settings.compactMode ? "space-y-2" : "space-y-3"} ${settings.highContrast ? "border-2" : "border"}`}
            style={{
              fontSize:
                settings.fontSize === "small"
                  ? "0.875rem"
                  : settings.fontSize === "medium"
                    ? "1rem"
                    : settings.fontSize === "large"
                      ? "1.125rem"
                      : "1.25rem",
            }}
          >
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-primary" />
              <div className="flex-1">
                <div className={`w-3/4 rounded bg-muted ${settings.compactMode ? "h-3" : "h-4"}`} />
                <div
                  className={`w-1/2 rounded bg-muted ${settings.compactMode ? "mt-1 h-2" : "mt-1 h-3"}`}
                />
              </div>
            </div>
            <div
              className={`grid gap-2 ${settings.layoutDensity === "compact" ? "grid-cols-4" : settings.layoutDensity === "spacious" ? "grid-cols-2" : "grid-cols-3"}`}
            >
              {Array.from(
                { length: settings.layoutDensity === "compact" ? 4 : settings.layoutDensity === "spacious" ? 2 : 3 },
                (_, index) => (
                  <div
                    key={index}
                    className={`rounded bg-muted ${settings.compactMode ? "h-12" : settings.layoutDensity === "spacious" ? "h-20" : "h-16"}`}
                  />
                ),
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" className="rounded-full" onClick={handleResetSettings}>
          Restablecer
        </Button>
        <Button onClick={handleSaveSettings} disabled={isSaving} className="rounded-full">
          {isSaving ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Guardando...
            </>
          ) : (
            <>
              <Palette className="mr-2 h-4 w-4" />
              Aplicar cambios
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
