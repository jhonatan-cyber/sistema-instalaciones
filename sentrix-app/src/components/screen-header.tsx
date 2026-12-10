import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { usePathname } from "expo-router"
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native"
import { useThemeStyles } from "../theme-provider"

type ScreenHeading = { title: string; subtitle?: string }

type ScreenHeaderContextValue = {
  headings: Record<string, ScreenHeading>
  setHeading: (pathname: string, heading: ScreenHeading | null) => void
}

const ScreenHeaderContext = createContext<ScreenHeaderContextValue | null>(null)

export function ScreenHeaderProvider({ children }: { children: ReactNode }) {
  const [headings, setHeadings] = useState<Record<string, ScreenHeading>>({})
  const setHeading = useCallback((pathname: string, heading: ScreenHeading | null) => {
    setHeadings((current) => {
      if (heading) return { ...current, [pathname]: heading }
      if (!current[pathname]) return current

      const next = { ...current }
      delete next[pathname]
      return next
    })
  }, [])

  return (
    <ScreenHeaderContext.Provider value={{ headings, setHeading }}>
      {children}
    </ScreenHeaderContext.Provider>
  )
}

export function useScreenHeader(pathname: string) {
  const context = useContext(ScreenHeaderContext)
  return context?.headings[pathname]
}

export function ScreenHeader({
  title,
  subtitle,
  style,
}: {
  title: string
  subtitle?: string
  style?: StyleProp<ViewStyle>
}) {
  const pathname = usePathname()
  const setHeading = useContext(ScreenHeaderContext)?.setHeading
  const styles = useThemeStyles(createStyles)

  useEffect(() => {
    if (!setHeading) return
    setHeading(pathname, { title, subtitle })
    return () => setHeading(pathname, null)
  }, [pathname, setHeading, subtitle, title])

  if (setHeading) return null

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    container: { gap: 8, paddingBottom: 20, paddingTop: 20 },
    title: { color: colors.text, fontSize: 28, fontWeight: "600", letterSpacing: -0.8 },
    subtitle: { color: colors.muted, fontSize: 13 },
  })
}