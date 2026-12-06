import { useEffect, useState } from "react"
import { usePathname, useRouter } from "expo-router"
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { AppTabIcon } from "./app-tab-icon"
import { APP_TAB_BAR_HEIGHT, APP_TAB_BAR_MIN_BOTTOM, getActiveAppTab } from "./app-tab-bar-layout"
import { useTheme, useThemeStyles } from "../theme-provider"

const appTabs = [
  {
    href: "/sales",
    label: "Ventas",
    icon: { ios: "chart.bar.fill", android: "bar_chart", web: "bar_chart" },
  },
  {
    href: "/inventory",
    label: "Inventario",
    icon: { ios: "archivebox.fill", android: "warehouse", web: "warehouse" },
  },
  {
    href: "/dashboard",
    label: "Inicio",
    icon: { ios: "house.fill", android: "home", web: "home" },
  },
  {
    href: "/cash",
    label: "Caja",
    icon: { ios: "banknote.fill", android: "point_of_sale", web: "point_of_sale" },
  },
  {
    href: "/quotations",
    label: "Cotizaciones",
    icon: { ios: "doc.text.fill", android: "request_quote", web: "request_quote" },
  },
] as const

export function AppTabBar() {
  const pathname = usePathname()
  const router = useRouter()
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)
  const insets = useSafeAreaInsets()
  const { colors, mode } = useTheme()
  const styles = useThemeStyles(createStyles)
  const activeTab = getActiveAppTab(pathname)

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => setIsKeyboardVisible(true))
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => setIsKeyboardVisible(false))

    return () => {
      showSubscription.remove()
      hideSubscription.remove()
    }
  }, [])

  if (isKeyboardVisible) return null

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        mode === "light" && styles.lightModeShadow,
        {
          backgroundColor: colors.surface,
          bottom: Math.max(insets.bottom, APP_TAB_BAR_MIN_BOTTOM),
          height: APP_TAB_BAR_HEIGHT,
        },
      ]}
    >
      {appTabs.map((tab) => {
        const isActive = activeTab === tab.href
        const color = isActive ? colors.accent : colors.muted

        return (
          <Pressable
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            key={tab.href}
            onPress={() => router.navigate(tab.href)}
            style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
          >
            <AppTabIcon color={color} name={tab.icon} />
            <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.label, { color }]}>
              {tab.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    bar: {
      alignItems: "center",
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      borderRadius: 24,
      elevation: 12,
      flexDirection: "row",
      left: 0,
      paddingHorizontal: 4,
      paddingVertical: 8,
      position: "absolute",
      right: 0,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.24,
      shadowRadius: 12,
      zIndex: 10,
    },
    lightModeShadow: { elevation: 8, shadowOpacity: 0.12 },
    tab: { alignItems: "center", flex: 1, justifyContent: "center", paddingVertical: 2 },
    tabPressed: { opacity: 0.7 },
    label: { fontSize: 10, fontWeight: "600", marginTop: 3 },
  })
}