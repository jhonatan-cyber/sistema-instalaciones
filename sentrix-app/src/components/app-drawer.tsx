import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname, useRouter, type Href } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppSearchInput } from "./app-search-input";
import type { MobileModuleId } from "../features/modules/module-view-model";
import { useTheme, useThemeStyles } from "../theme-provider";
import { drawerSections, type MenuHref } from "./app-drawer-navigation";

const DrawerContext = createContext<(() => void) | null>(null);

export function AppDrawerProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, mode } = useTheme();
  const styles = useThemeStyles(createStyles);
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredMenuSections = drawerSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        item.label.toLowerCase().includes(normalizedSearchQuery),
      ),
    }))
    .filter((section) => section.items.length > 0);

  function openDrawer() {
    setSearchQuery("");
    setIsOpen(true);
  }

  function navigateTo(href: MenuHref) {
    setIsOpen(false);
    router.push(href as Href);
  }

  function navigateToModule(moduleId: MobileModuleId) {
    setIsOpen(false);
    router.push({
      pathname: "/modules/[module]",
      params: { module: moduleId },
    });
  }

  return (
    <DrawerContext.Provider value={openDrawer}>
      {children}
      <Modal
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
        transparent
        visible={isOpen}
      >
        <View style={styles.modalContent}>
          <View
            style={[
              styles.drawer,
              mode === "light" && styles.lightModeDrawerShadow,
              {
                paddingBottom: Math.max(insets.bottom, 20),
                paddingTop: Math.max(insets.top, 24),
              },
            ]}
          >
            <View style={styles.brandRow}>
              <Image
                accessible={false}
                resizeMode="contain"
                source={require("../../assets/images/icon.png")}
                style={styles.brandLogo}
              />
              <View style={styles.brandCopy}>
                <Text style={styles.brandName}>SENTRIX</Text>
                <Text style={styles.brandCaption}>GESTIÓN MÓVIL</Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar menú"
                accessibilityRole="button"
                onPress={() => setIsOpen(false)}
                style={({ pressed }) => [
                  styles.closeButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <SymbolView
                  name={{ ios: "xmark", android: "close", web: "close" }}
                  size={18}
                  tintColor={colors.accent}
                />
              </Pressable>
            </View>

            <AppSearchInput
              accessibilityLabel="Buscar en el menú"
              containerStyle={styles.searchContainer}
              onChangeText={setSearchQuery}
              placeholder="Buscar en el menú"
              returnKeyType="search"
              value={searchQuery}
            />

            <ScrollView
              contentContainerStyle={styles.menuContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.menuScroll}
            >
              {filteredMenuSections.length > 0 ? (
                filteredMenuSections.map((section) => (
                  <View key={section.label} style={styles.menuSection}>
                    <Text style={styles.sectionLabel}>{section.label}</Text>
                    <View style={styles.menuList}>
                      {section.items.map((item) => {
                        const isActive =
                          pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);

                        return (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected: isActive }}
                            key={item.href}
                            onPress={() => {
                              if ("moduleId" in item)
                                navigateToModule(item.moduleId);
                              else navigateTo(item.href);
                            }}
                            style={({ pressed }) => [
                              styles.menuItem,
                              isActive && styles.menuItemActive,
                              pressed && styles.menuItemPressed,
                            ]}
                          >
                            <SymbolView
                              name={item.icon}
                              size={19}
                              tintColor={
                                isActive ? colors.accent : colors.muted
                              }
                            />
                            <Text
                              style={[
                                styles.menuLabel,
                                isActive && styles.menuLabelActive,
                              ]}
                            >
                              {item.label}
                            </Text>
                            {isActive ? (
                              <View style={styles.activeMarker} />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.emptySearchText}>
                  No se encontraron opciones.
                </Text>
              )}
            </ScrollView>

            <View style={styles.drawerFooter}>
              <View style={styles.footerDivider} />
              <Text style={styles.footerText}>Tu negocio, siempre a mano.</Text>
            </View>
          </View>
          <Pressable
            accessibilityLabel="Cerrar menú lateral"
            accessibilityRole="button"
            onPress={() => setIsOpen(false)}
            style={styles.scrim}
          />
        </View>
      </Modal>
    </DrawerContext.Provider>
  );
}

export function AppDrawerButton() {
  const openDrawer = useContext(DrawerContext);
  const { colors } = useTheme();
  const styles = useThemeStyles(createStyles);

  if (!openDrawer)
    throw new Error("AppDrawerButton debe usarse dentro de AppDrawerProvider");

  return (
    <Pressable
      accessibilityHint="Abre la navegación de la aplicación"
      accessibilityLabel="Abrir menú de navegación"
      accessibilityRole="button"
      onPress={openDrawer}
      style={({ pressed }) => [
        styles.menuButton,
        pressed && styles.buttonPressed,
      ]}
    >
      <SymbolView
        name={{ ios: "line.3.horizontal", android: "menu", web: "menu" }}
        size={21}
        tintColor={colors.accent}
      />
    </Pressable>
  );
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    modalContent: {
      backgroundColor: "rgba(0, 0, 0, 0.58)",
      flex: 1,
      flexDirection: "row",
    },
    scrim: { flex: 1 },
    drawer: {
      backgroundColor: colors.background,
      borderBottomRightRadius: 24,
      borderRightColor: colors.border,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      width: "84%",
      maxWidth: 340,
    },
    lightModeDrawerShadow: {
      elevation: 8,
      shadowColor: "#000",
      shadowOffset: { width: 4, height: 0 },
      shadowOpacity: 0.12,
      shadowRadius: 14,
    },
    brandRow: {
      alignItems: "center",
      flexDirection: "row",
      gap: 12,
      marginBottom: 28,
    },
    brandLogo: {
      backgroundColor: "#000000",
      borderRadius: 13,
      height: 42,
      width: 42,
    },
    brandCopy: { flex: 1, gap: 3 },
    brandName: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "800",
      letterSpacing: 1.5,
    },
    brandCaption: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "600",
      letterSpacing: 1.2,
    },
    closeButton: {
      alignItems: "center",
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.border,
      borderRadius: 20,
      borderWidth: 1,
      height: 40,
      justifyContent: "center",
      width: 40,
    },
    searchContainer: { marginBottom: 18 },
    sectionLabel: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "700",
      letterSpacing: 1.4,
      marginBottom: 8,
    },
    menuScroll: { flex: 1, minHeight: 0 },
    menuContent: { paddingBottom: 12 },
    menuSection: { marginBottom: 16 },
    menuList: { gap: 4 },
    emptySearchText: {
      color: colors.muted,
      fontSize: 13,
      paddingHorizontal: 13,
      paddingVertical: 14,
    },
    menuItem: {
      alignItems: "center",
      borderRadius: 12,
      flexDirection: "row",
      gap: 14,
      minHeight: 48,
      paddingHorizontal: 13,
    },
    menuItemActive: { backgroundColor: colors.surfaceRaised },
    menuItemPressed: { opacity: 0.7 },
    menuLabel: {
      color: colors.muted,
      flex: 1,
      fontSize: 13,
      fontWeight: "500",
    },
    menuLabelActive: { color: colors.text, fontWeight: "600" },
    activeMarker: {
      backgroundColor: colors.accent,
      borderRadius: 2,
      height: 18,
      width: 3,
    },
    drawerFooter: { marginTop: 4 },
    footerDivider: {
      backgroundColor: colors.border,
      height: StyleSheet.hairlineWidth,
      marginBottom: 15,
    },
    footerText: { color: colors.muted, fontSize: 11 },
    menuButton: {
      alignItems: "center",
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.border,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    buttonPressed: { opacity: 0.72, transform: [{ scale: 0.97 }] },
  });
}
