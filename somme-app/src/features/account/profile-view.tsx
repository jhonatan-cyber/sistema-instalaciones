import { ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { useThemeStyles } from "../../theme-provider"

export function ProfileView({
  initial,
  fullName,
  email,
  role,
  branchId,
}: {
  initial: string
  fullName: string
  email: string
  role: string
  branchId: string
}) {
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}>
        <Text style={styles.eyebrow}>CUENTA</Text>
        <View style={styles.profileCard}>
          <View style={styles.avatar}><Text style={styles.avatarInitial}>{initial}</Text></View>
          <Text style={styles.title}>Perfil</Text>
          <Text style={styles.subtitle}>Información de tu cuenta de SOMME.</Text>
        </View>
        <View style={styles.details}>
          <ProfileDetail label="Nombre" value={fullName} />
          <ProfileDetail label="Correo electrónico" value={email} />
          <ProfileDetail label="Rol" value={role} />
          <ProfileDetail label="ID de sucursal" value={branchId} />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function ProfileDetail({ label, value }: { label: string; value: string }) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { padding: 20, paddingBottom: 36 },
    eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "700", letterSpacing: 1.4, paddingTop: 8 },
    profileCard: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, marginTop: 28, padding: 24 },
    avatar: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderRadius: 32, height: 64, justifyContent: "center", width: 64 },
    avatarInitial: { color: colors.accent, fontSize: 24, fontWeight: "700" },
    title: { color: colors.text, fontSize: 22, fontWeight: "600", marginTop: 16 },
    subtitle: { color: colors.muted, fontSize: 12, marginTop: 6, textAlign: "center" },
    details: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, marginTop: 16, paddingHorizontal: 16 },
    detailRow: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, gap: 7, paddingVertical: 15 },
    detailLabel: { color: colors.muted, fontSize: 11 },
    detailValue: { color: colors.text, fontSize: 13, fontWeight: "500" },
  })
}