export type AppearanceTheme = "light" | "dark" | "system"
export type AppearanceFontSize = "small" | "medium" | "large" | "extra-large"
export type AppearanceLayoutDensity = "compact" | "comfortable" | "spacious"

export type AppearanceSettings = {
  theme: AppearanceTheme
  fontSize: AppearanceFontSize
  sidebarCollapsed: boolean
  compactMode: boolean
  animationsEnabled: boolean
  highContrast: boolean
  layoutDensity: AppearanceLayoutDensity
}

export const APPEARANCE_SETTINGS_STORAGE_KEY = "appearanceSettings"
export const APPEARANCE_SETTINGS_EVENT = "appearance-settings-updated"

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  theme: "system",
  fontSize: "medium",
  sidebarCollapsed: false,
  compactMode: false,
  animationsEnabled: true,
  highContrast: false,
  layoutDensity: "comfortable",
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export function normalizeAppearanceSettings(input: unknown): AppearanceSettings {
  if (!isObject(input)) {
    return { ...DEFAULT_APPEARANCE_SETTINGS }
  }

  const theme = input.theme
  const fontSize = input.fontSize
  const layoutDensity = input.layoutDensity

  return {
    theme: theme === "light" || theme === "dark" || theme === "system" ? theme : DEFAULT_APPEARANCE_SETTINGS.theme,
    fontSize:
      fontSize === "small" || fontSize === "medium" || fontSize === "large" || fontSize === "extra-large"
        ? fontSize
        : DEFAULT_APPEARANCE_SETTINGS.fontSize,
    sidebarCollapsed:
      typeof input.sidebarCollapsed === "boolean"
        ? input.sidebarCollapsed
        : DEFAULT_APPEARANCE_SETTINGS.sidebarCollapsed,
    compactMode: typeof input.compactMode === "boolean" ? input.compactMode : DEFAULT_APPEARANCE_SETTINGS.compactMode,
    animationsEnabled:
      typeof input.animationsEnabled === "boolean"
        ? input.animationsEnabled
        : DEFAULT_APPEARANCE_SETTINGS.animationsEnabled,
    highContrast:
      typeof input.highContrast === "boolean" ? input.highContrast : DEFAULT_APPEARANCE_SETTINGS.highContrast,
    layoutDensity:
      layoutDensity === "compact" || layoutDensity === "comfortable" || layoutDensity === "spacious"
        ? layoutDensity
        : DEFAULT_APPEARANCE_SETTINGS.layoutDensity,
  }
}

export function loadAppearanceSettings(): AppearanceSettings {
  if (typeof window === "undefined") {
    return { ...DEFAULT_APPEARANCE_SETTINGS }
  }

  try {
    const savedSettings = window.localStorage.getItem(APPEARANCE_SETTINGS_STORAGE_KEY)
    if (!savedSettings) {
      return { ...DEFAULT_APPEARANCE_SETTINGS }
    }

    return normalizeAppearanceSettings(JSON.parse(savedSettings))
  } catch {
    return { ...DEFAULT_APPEARANCE_SETTINGS }
  }
}

export function saveAppearanceSettings(settings: AppearanceSettings) {
  if (typeof window === "undefined") return

  window.localStorage.setItem(APPEARANCE_SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  window.dispatchEvent(new CustomEvent(APPEARANCE_SETTINGS_EVENT, { detail: settings }))
}

export function clearAppearanceSettings() {
  if (typeof window === "undefined") return

  window.localStorage.removeItem(APPEARANCE_SETTINGS_STORAGE_KEY)
  window.dispatchEvent(new CustomEvent(APPEARANCE_SETTINGS_EVENT, { detail: { ...DEFAULT_APPEARANCE_SETTINGS } }))
}

export function getRootFontSize(fontSize: AppearanceFontSize): string {
  if (fontSize === "small") return "14px"
  if (fontSize === "large") return "18px"
  if (fontSize === "extra-large") return "20px"
  return "16px"
}

export function applyAppearanceSettings(settings: AppearanceSettings) {
  if (typeof document === "undefined") return

  const root = document.documentElement

  root.style.fontSize = getRootFontSize(settings.fontSize)
  root.setAttribute("data-layout-density", settings.layoutDensity)
  root.classList.toggle("ui-compact", settings.compactMode)
  root.classList.toggle("high-contrast", settings.highContrast)
  root.classList.toggle("reduce-motion", !settings.animationsEnabled)
}
