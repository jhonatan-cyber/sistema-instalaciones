import * as SecureStore from "expo-secure-store"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { themeColors, type ThemeColors, type ThemeMode } from "./theme"

const THEME_STORAGE_KEY = "somme.mobile.theme-mode"

type ThemeContextValue = {
  colors: ThemeColors
  mode: ThemeMode
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("dark")

  useEffect(() => {
    let active = true

    SecureStore.getItemAsync(THEME_STORAGE_KEY)
      .then((storedMode) => {
        if (active && (storedMode === "light" || storedMode === "dark")) setMode(storedMode)
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setMode((currentMode) => {
      const nextMode = currentMode === "dark" ? "light" : "dark"
      void SecureStore.setItemAsync(THEME_STORAGE_KEY, nextMode).catch(() => undefined)
      return nextMode
    })
  }, [])

  const value = useMemo(
    () => ({ colors: themeColors[mode], mode, toggleTheme }),
    [mode, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error("useTheme debe usarse dentro de ThemeProvider")
  return context
}

export function useThemeStyles<T>(createStyles: (colors: ThemeColors) => T): T {
  const { colors } = useTheme()
  return useMemo(() => createStyles(colors), [colors, createStyles])
}