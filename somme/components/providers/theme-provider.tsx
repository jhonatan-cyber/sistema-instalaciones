'use client'

import * as React from 'react'
import {
  ThemeProvider as NextThemesProvider,
  type ThemeProviderProps,
} from 'next-themes'
import { applyAppearanceSettings, loadAppearanceSettings } from '@/lib/appearance-settings'

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  React.useEffect(() => {
    const settings = loadAppearanceSettings()
    applyAppearanceSettings(settings)
  }, [])

  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}
