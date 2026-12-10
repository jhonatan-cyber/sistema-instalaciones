import { StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { OptionSelector } from "../../components/option-selector"
import { ScreenHeader } from "../../components/screen-header"
import { SectionHeading } from "../../components/section-heading"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileAttendance, MobileBranch } from "../../types/mobile"

export function TeamView({
  branches,
  branchId,
  branchName,
  todayDate,
  todayAttendance,
  attendanceError,
  isLoading,
  isRefreshing,
  isWorking,
  onSelectBranch,
  onRefresh,
  onAttendance,
}: {
  branches: MobileBranch[]
  branchId: string
  branchName: string
  todayDate: string
  todayAttendance: MobileAttendance | null
  attendanceError: string | null
  isLoading: boolean
  isRefreshing: boolean
  isWorking: boolean
  onSelectBranch: (branchId: string) => void
  onRefresh: () => void
  onAttendance: () => void
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const attendanceLabel = todayAttendance?.checkOut
    ? "Jornada completada"
    : todayAttendance?.checkIn
      ? `Entrada ${new Date(todayAttendance.checkIn).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })}`
      : "Aún no registraste tu entrada"
  const attendanceActionLabel = isWorking
    ? "Guardando…"
    : todayAttendance?.checkIn && !todayAttendance.checkOut
      ? "Registrar salida"
      : todayAttendance?.checkOut
        ? "Jornada finalizada"
        : "Registrar entrada"

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Asistencia" subtitle="Control de tu jornada laboral." />
        {branches.length > 1 ? (
          <View style={styles.branchOptions}>
            <OptionSelector
              accessibilityLabel="Seleccionar sucursal"
              onSelect={onSelectBranch}
              options={branches.map((branch) => ({ value: branch.id, label: branch.name }))}
              selectedValue={branchId}
            />
          </View>
        ) : (
          <Text style={styles.currentBranch}>{branchName || "Sucursal asignada"}</Text>
        )}

        <SectionHeading title="Asistencia" note={todayAttendance?.date || todayDate} />
        <View style={styles.card}>
          {attendanceError ? <Text style={styles.error}>{attendanceError}</Text> : null}
          <Text style={styles.cardTitle}>{attendanceLabel}</Text>
          <Text style={styles.cardBody}>El registro queda asociado a tu usuario.</Text>
          <AppButton
            disabled={isLoading || isWorking || Boolean(todayAttendance?.checkOut)}
            onPress={onAttendance}
          >
            <Text style={styles.primaryButtonLabel}>{attendanceActionLabel}</Text>
          </AppButton>
        </View>
        {isLoading ? <Text style={styles.loadingHint}>Actualizando asistencia…</Text> : null}
      </AppScrollRevealScrollView>
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingHorizontal: 20 },
    branchOptions: { marginBottom: 4 },
    currentBranch: { color: colors.muted, fontSize: 11, marginBottom: 4 },
    card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 12, padding: 16 },
    cardTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
    cardBody: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    primaryButtonLabel: { color: colors.accentText, fontSize: 12, fontWeight: "700" },
    error: { color: colors.danger, fontSize: 11, lineHeight: 17 },
    loadingHint: { color: colors.muted, fontSize: 10, marginTop: 16, textAlign: "center" },
  })
}