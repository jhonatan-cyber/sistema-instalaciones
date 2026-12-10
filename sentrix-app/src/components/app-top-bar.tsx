import { useState } from "react"
import { usePathname, useRouter } from "expo-router"
import { SymbolView } from "expo-symbols"
import { Modal, Pressable, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useAuth } from "../auth/auth-provider"
import { useScreenHeader } from "./screen-header"
import { AppDrawerButton } from "./app-drawer"
import { useAppToast } from "./app-toast"
import { useTheme, useThemeStyles } from "../theme-provider"

export function AppTopBar() {
  const { user, logout } = useAuth()
  const { colors, mode, toggleTheme } = useTheme()
  const pathname = usePathname()
  const screenHeading = useScreenHeader(pathname) ?? getFallbackScreenHeading(pathname)
  const router = useRouter()
  const { showToast } = useAppToast()
  const insets = useSafeAreaInsets()
  const styles = useThemeStyles(createStyles)
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)

  async function handleLogout() {
    try {
      await logout()
    } catch {
      showToast("No se pudo borrar la sesión de este dispositivo. Intenta nuevamente.", "error")
    }
  }

  function navigateFromAccountMenu(href: "/profile" | "/settings") {
    setIsAccountMenuOpen(false)
    router.push(href)
  }

  return (
    <View style={styles.container}>
      <View style={styles.brand}>
        <AppDrawerButton />
        <View style={styles.heading}>
          <Text numberOfLines={1} style={styles.headingTitle}>{screenHeading.title}</Text>
          <Text numberOfLines={2} style={styles.headingSubtitle}>{screenHeading.subtitle}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Cambiar a modo ${mode === "dark" ? "claro" : "oscuro"}`}
          onPress={toggleTheme}
          style={({ pressed }) => [styles.actionButton, pressed && styles.buttonPressed]}
        >
          <SymbolView
            name={mode === "dark"
              ? { ios: "sun.max.fill", android: "light_mode", web: "light_mode" }
              : { ios: "moon.fill", android: "dark_mode", web: "dark_mode" }}
            size={19}
            tintColor={colors.accent}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir opciones de cuenta"
          accessibilityHint="Muestra perfil, configuración y cierre de sesión"
          onPress={() => setIsAccountMenuOpen(true)}
          style={({ pressed }) => [styles.actionButton, pressed && styles.buttonPressed]}
        >
          <Text style={styles.avatarText}>{user?.firstName?.[0]?.toUpperCase() || "S"}</Text>
        </Pressable>
      </View>
      <Modal
        animationType="fade"
        onRequestClose={() => setIsAccountMenuOpen(false)}
        transparent
        visible={isAccountMenuOpen}
      >
        <View style={[styles.accountModal, { paddingTop: Math.max(insets.top + 60, 72) }]}>
          <Pressable
            accessibilityLabel="Cerrar opciones de cuenta"
            accessibilityRole="button"
            onPress={() => setIsAccountMenuOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.accountMenu}>
            <Text style={styles.accountName} numberOfLines={1}>
              {[user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Cuenta"}
            </Text>
            <Text style={styles.accountEmail} numberOfLines={1}>{user?.email || "Sesión activa"}</Text>
            <View style={styles.accountDivider} />
            <Pressable
              accessibilityRole="button"
              onPress={() => navigateFromAccountMenu("/profile")}
              style={({ pressed }) => [styles.accountOption, pressed && styles.accountOptionPressed]}
            >
              <SymbolView
                name={{ ios: "person.crop.circle", android: "account_circle", web: "account_circle" }}
                size={20}
                tintColor={colors.muted}
              />
              <Text style={styles.accountOptionLabel}>Perfil</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigateFromAccountMenu("/settings")}
              style={({ pressed }) => [styles.accountOption, pressed && styles.accountOptionPressed]}
            >
              <SymbolView
                name={{ ios: "gearshape", android: "settings", web: "settings" }}
                size={20}
                tintColor={colors.muted}
              />
              <Text style={styles.accountOptionLabel}>Configuración</Text>
            </Pressable>
            <View style={styles.accountDivider} />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setIsAccountMenuOpen(false)
                void handleLogout()
              }}
              style={({ pressed }) => [styles.accountOption, pressed && styles.accountOptionPressed]}
            >
              <SymbolView
                name={{ ios: "rectangle.portrait.and.arrow.right", android: "logout", web: "logout" }}
                size={20}
                tintColor={colors.danger}
              />
              <Text style={styles.accountLogoutLabel}>Cerrar sesión</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  )
}

function getFallbackScreenHeading(pathname: string) {
  const section = pathname.split("/").filter(Boolean)[0] ?? "dashboard"
  const headings: Record<string, { title: string; subtitle: string }> = {
    attendance: { title: "Asistencia", subtitle: "Registro de jornada del equipo" },
    branches: { title: "Sucursales", subtitle: "Administración de sucursales y almacenes" },
    brands: { title: "Marcas", subtitle: "Marcas y productos vinculados" },
    cash: { title: "Caja", subtitle: "Control e historial de caja" },
    categories: { title: "Categorías", subtitle: "Organiza el catálogo de productos" },
    clients: { title: "Clientes", subtitle: "Relaciones comerciales" },
    dashboard: { title: "Resumen", subtitle: "Indicadores principales del negocio" },
    expenses: { title: "Gastos", subtitle: "Control de gastos de la sucursal" },
    inventory: { title: "Inventario", subtitle: "Existencias por categoría y sucursal" },
    learning: { title: "Guías y glosario", subtitle: "Recursos técnicos para consulta" },
    modules: { title: "Más módulos", subtitle: "Funciones adicionales disponibles según tus permisos" },
    notifications: { title: "Avisos", subtitle: "Notificaciones de tu negocio" },
    permissions: { title: "Permisos", subtitle: "Accesos disponibles para cada rol" },
    products: { title: "Productos", subtitle: "Catálogo y existencias" },
    profile: { title: "Perfil", subtitle: "Información de tu cuenta de SENTRIX" },
    purchases: { title: "Compras", subtitle: "Registro y seguimiento de compras" },
    quotations: { title: "Cotizaciones", subtitle: "Actividad comercial" },
    roles: { title: "Roles", subtitle: "Permisos y accesos del equipo" },
    sales: { title: "Ventas", subtitle: "Actividad comercial" },
    settings: { title: "Configuración", subtitle: "Preferencias y opciones del negocio" },
    suppliers: { title: "Proveedores", subtitle: "Contactos y datos de proveedores" },
    sync: { title: "Sincronización", subtitle: "Estado de los datos sin conexión" },
    team: { title: "Usuarios", subtitle: "Gestión del equipo" },
  }

  return headings[section] ?? headings.dashboard
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    container: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
      flexDirection: "row",
      marginBottom: 8,
      justifyContent: "space-between",
      minHeight: 70,
      paddingHorizontal: 16,
      zIndex: 1,
    },
    brand: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12, minWidth: 0 },
    heading: { flex: 1, gap: 2, minWidth: 0 },
    headingTitle: { color: colors.text, fontSize: 14, fontWeight: "700", lineHeight: 18 },
    headingSubtitle: { color: colors.muted, fontSize: 10, lineHeight: 13 },
    actions: { alignItems: "center", flexDirection: "row", gap: 8 },
    actionButton: {
      alignItems: "center",
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.border,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    buttonPressed: { backgroundColor: colors.border, transform: [{ scale: 0.96 }] },
    avatarText: { color: colors.accentInk, fontSize: 16, fontWeight: "700" },
    accountModal: { alignItems: "flex-end", backgroundColor: "rgba(0, 0, 0, 0.48)", flex: 1, paddingHorizontal: 20 },
    accountMenu: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, elevation: 12, maxWidth: 320, padding: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.24, shadowRadius: 12, width: "100%" },
    accountName: { color: colors.text, fontSize: 14, fontWeight: "600", paddingHorizontal: 10, paddingTop: 7 },
    accountEmail: { color: colors.muted, fontSize: 11, paddingHorizontal: 10, paddingTop: 4 },
    accountDivider: { backgroundColor: colors.border, height: StyleSheet.hairlineWidth, marginVertical: 8 },
    accountOption: { alignItems: "center", borderRadius: 10, flexDirection: "row", gap: 12, minHeight: 46, paddingHorizontal: 10 },
    accountOptionPressed: { backgroundColor: colors.surfaceRaised },
    accountOptionLabel: { color: colors.text, fontSize: 13, fontWeight: "500" },
    accountLogoutLabel: { color: colors.danger, fontSize: 13, fontWeight: "600" },
  })
}