import { Link } from "expo-router"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { SaleSummaryRow } from "../../components/sale-summary-row"
import { ScreenHeader } from "../../components/screen-header"
import { SectionHeading } from "../../components/section-heading"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { DashboardStats } from "../../types/mobile"
import type { MobileFinancialReport, MobileReportsAnalytics } from "../../lib/mobile-modules-api"

const currency = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
  maximumFractionDigits: 0,
})

export function DashboardView({
  analytics,
  financialReport,
  stats,
  displayName,
  error,
  isLoading,
  onReload,
}: {
  analytics: MobileReportsAnalytics | null
  financialReport: MobileFinancialReport | null
  stats: DashboardStats
  displayName: string
  error: string | null
  isLoading: boolean
  onReload: () => void
}) {
  const { colors, mode } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onReload}
            refreshing={isLoading}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Resumen" subtitle={`Hola, ${displayName}`} />

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>TU NEGOCIO, EN MOVIMIENTO</Text>
          <Text style={styles.heroTitle}>Una vista clara para decidir mejor.</Text>
          <Text style={styles.heroBody}>Resumen actualizado con la información de tu sucursal.</Text>
        </View>

        <Link href="/learning" asChild>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.learningLink, pressed && styles.linkPressed]}>
            <View style={styles.learningBadge}>
              <Text style={styles.learningBadgeText}>PoE</Text>
              <Text style={styles.learningBadgeArrow}>›</Text>
              <Text style={styles.learningBadgeText}>NVR</Text>
            </View>
            <View style={styles.learningCopy}>
              <Text style={styles.learningTitle}>Guías y glosario</Text>
              <Text style={styles.learningBody}>Consulta términos y pasos de instalación sin conexión.</Text>
            </View>
            <Text style={styles.learningAction}>›</Text>
          </Pressable>
        </Link>

        {error ? <Text accessibilityLiveRegion="polite" style={styles.warning}>{error}</Text> : null}

        <SectionHeading title="Hoy" note="Indicadores principales" />
        <View style={styles.metrics}>
          <MetricCard
            detail={`${stats.todaySalesCount} transacciones`}
            highlighted={mode === "light"}
            label="Ventas"
            value={currency.format(stats.todaySalesTotal)}
          />
          <MetricCard label="Productos" value={String(stats.totalProducts)} detail="En catálogo" />
          <MetricCard label="Stock bajo" value={String(stats.lowStockCount)} detail="Revisar niveles" alert={stats.lowStockCount > 0} />
          <MetricCard label="Comisiones" value={currency.format(stats.pendingCommissionsTotal)} detail={`${stats.pendingCommissionsCount} pendientes`} />
        </View>

        <SectionHeading
          title="Alertas"
          action={
            <Link href="/inventory" asChild>
              <Pressable accessibilityRole="button" style={({ pressed }) => pressed && styles.linkPressed}>
                <Text style={styles.sectionLink}>Ver inventario</Text>
              </Pressable>
            </Link>
          }
        />
        {stats.operationalAlerts.length ? (
          <AppScrollRevealGroup>
            {stats.operationalAlerts.slice(0, 5).map((alert, index) => (
              <AppScrollRevealItem index={index} key={alert.id}>
                <View style={styles.alertRow}>
                  <View style={[styles.alertDot, alert.severity === "high" && styles.alertDotHigh]} />
                  <View style={styles.alertText}>
                    <Text style={styles.alertTitle}>{alert.title}</Text>
                    <Text style={styles.alertDescription}>{alert.description}</Text>
                  </View>
                  <Text style={styles.alertMetric}>{alert.metric}</Text>
                </View>
              </AppScrollRevealItem>
            ))}
          </AppScrollRevealGroup>
        ) : (
          <View style={styles.emptyAlerts}>
            <Text style={styles.emptyAlertsTitle}>Todo está al día</Text>
            <Text style={styles.emptyAlertsBody}>No hay alertas operativas pendientes.</Text>
          </View>
        )}

        <SectionHeading title="Actividad reciente" note="Últimas ventas" />
        <AppScrollRevealGroup>
          {stats.recentSales.slice(0, 4).map((sale, index) => (
            <AppScrollRevealItem index={index} key={sale.id}>
              <SaleSummaryRow
                clientName={sale.clientName}
                detail={new Date(sale.createdAt).toLocaleDateString("es-BO")}
                maximumFractionDigits={0}
                total={sale.total}
                variant="compact"
              />
            </AppScrollRevealItem>
          ))}
        </AppScrollRevealGroup>

        {analytics ? (
          <>
            <SectionHeading title="Análisis del periodo" note="Ventas del mes · tendencias y rendimiento" />
            <View style={styles.metrics}>
              <MetricCard label="Valor promedio" value={currency.format(analytics.averageOrderValue)} detail="Por pedido" />
              <MetricCard label="Retención" value={`${analytics.customerRetention.toFixed(1)}%`} detail="Clientes recurrentes" />
              <MetricCard label="Conversión" value={`${analytics.conversionRate.toFixed(1)}%`} detail="Pedidos completados" />
            </View>

            <SectionHeading title="Tendencia de ventas" note="Ventas y pronóstico" />
            <View style={styles.analyticsCard}>
              {analytics.salesTrend.slice(-7).map((point) => {
                const maxSales = Math.max(1, ...analytics.salesTrend.slice(-7).map((item) => item.sales))
                return (
                  <View key={point.date} style={styles.trendRow}>
                    <Text style={styles.trendDate}>{new Date(`${point.date}T12:00:00`).toLocaleDateString("es-BO", { day: "2-digit", month: "short" })}</Text>
                    <View style={styles.trendTrack}>
                      <View style={[styles.trendBar, { width: `${Math.max(3, (point.sales / maxSales) * 100)}%` }]} />
                    </View>
                    <Text style={styles.trendValue}>{currency.format(point.sales)}</Text>
                  </View>
                )
              })}
              {!analytics.salesTrend.length ? <Text style={styles.analyticsEmpty}>No hay ventas registradas en este periodo.</Text> : null}
            </View>

            <SectionHeading title="Desempeño por sucursal" note="Ventas y pedidos" />
            <View style={styles.analyticsCard}>
              {[...analytics.branchPerformance].sort((a, b) => b.sales - a.sales).slice(0, 5).map((branch) => (
                <View key={branch.branch} style={styles.rankRow}>
                  <Text numberOfLines={1} style={styles.rankName}>{branch.branch}</Text>
                  <Text style={styles.rankValue}>{currency.format(branch.sales)} · {branch.orders} pedidos</Text>
                </View>
              ))}
              {!analytics.branchPerformance.length ? <Text style={styles.analyticsEmpty}>Sin ventas por sucursal para este periodo.</Text> : null}
            </View>

            <SectionHeading title="Productos destacados" note="Por importe vendido" />
            <View style={styles.analyticsCard}>
              {[...analytics.productPerformance].sort((a, b) => b.sales - a.sales).slice(0, 5).map((product) => (
                <View key={product.product} style={styles.rankRow}>
                  <Text numberOfLines={1} style={styles.rankName}>{product.product}</Text>
                  <Text style={styles.rankValue}>{currency.format(product.sales)} · {product.quantity} unidades</Text>
                </View>
              ))}
              {!analytics.productPerformance.length ? <Text style={styles.analyticsEmpty}>Sin productos vendidos para este periodo.</Text> : null}
            </View>
          </>
        ) : null}

        {financialReport ? (
          <>
            <SectionHeading title="Resumen financiero" note="Resultados del mes actual" />
            <View style={styles.metrics}>
              <MetricCard label="Ingresos" value={currency.format(financialReport.totalIncome)} detail="Ventas y otros ingresos" />
              <MetricCard label="Gastos" value={currency.format(financialReport.totalExpenses)} detail="Gastos operativos" />
              <MetricCard label="Compras" value={currency.format(financialReport.totalPurchases)} detail="Abastecimiento" />
              <MetricCard label="Utilidad neta" value={currency.format(financialReport.netProfit)} detail={`Margen ${financialReport.profitMargin.toFixed(1)}%`} alert={financialReport.netProfit < 0} />
            </View>
            <SectionHeading title="Flujo diario" note="Ingresos, egresos y utilidad" />
            <View style={styles.analyticsCard}>
              {financialReport.incomeByDay.slice(-7).map((day) => (
                <View key={day.date} style={styles.rankRow}>
                  <Text style={styles.trendDate}>{new Date(`${day.date}T12:00:00`).toLocaleDateString("es-BO", { day: "2-digit", month: "short" })}</Text>
                  <Text style={styles.rankValue}>+{currency.format(day.income)} · −{currency.format(day.expenses)}</Text>
                  <Text style={styles.trendValue}>{currency.format(day.profit)}</Text>
                </View>
              ))}
              {!financialReport.incomeByDay.length ? <Text style={styles.analyticsEmpty}>No hay movimientos financieros en este periodo.</Text> : null}
            </View>
          </>
        ) : null}

      </AppScrollRevealScrollView>
    </SafeAreaView>
  )
}

function MetricCard({
  label,
  value,
  detail,
  highlighted = false,
  alert = false,
}: {
  label: string
  value: string
  detail: string
  highlighted?: boolean
  alert?: boolean
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={[styles.metricCard, highlighted && styles.metricCardHighlighted]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text
        style={[styles.metricValue, highlighted && styles.metricValueHighlighted, alert && styles.metricAlert]}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text style={styles.metricDetail}>{detail}</Text>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingBottom: 28, paddingHorizontal: 20 },
    hero: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, gap: 12, padding: 22 },
    heroLabel: { color: colors.accentInk, fontSize: 9, fontWeight: "700", letterSpacing: 1.5 },
    heroTitle: { color: colors.text, fontSize: 24, fontWeight: "600", letterSpacing: -0.6, lineHeight: 31 },
    heroBody: { color: colors.muted, fontSize: 13, lineHeight: 20 },
    learningLink: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, flexDirection: "row", gap: 12, padding: 14 },
    learningBadge: { alignItems: "center", backgroundColor: colors.accentSurface, borderRadius: 12, flexDirection: "row", gap: 3, paddingHorizontal: 9, paddingVertical: 11 },
    learningBadgeText: { color: colors.accentInk, fontSize: 9, fontWeight: "700" },
    learningBadgeArrow: { color: colors.muted, fontSize: 12 },
    learningCopy: { flex: 1, gap: 4 },
    learningTitle: { color: colors.text, fontSize: 12, fontWeight: "700" },
    learningBody: { color: colors.muted, fontSize: 10, lineHeight: 15 },
    learningAction: { color: colors.accentInk, fontSize: 21 },
    warning: { color: colors.danger, fontSize: 12, lineHeight: 18, marginTop: 12 },
    sectionLink: { color: colors.accentInk, fontSize: 12, fontWeight: "600" },
    linkPressed: { opacity: 0.7 },
    metrics: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    metricCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexBasis: "48%", flexGrow: 1, gap: 8, minHeight: 112, padding: 14 },
    metricCardHighlighted: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder },
    metricLabel: { color: colors.muted, fontSize: 11 },
    metricValue: { color: colors.text, fontSize: 19, fontWeight: "700" },
    metricValueHighlighted: { color: colors.accentInk },
    metricAlert: { color: colors.danger },
    metricDetail: { color: colors.muted, fontSize: 10 },
    alertRow: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 12, marginBottom: 8, minHeight: 68, paddingHorizontal: 14, paddingVertical: 10 },
    alertDot: { backgroundColor: colors.accent, borderRadius: 4, height: 8, width: 8 },
    alertDotHigh: { backgroundColor: colors.danger },
    alertText: { flex: 1 },
    alertTitle: { color: colors.text, fontSize: 12, fontWeight: "600" },
    alertDescription: { color: colors.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
    alertMetric: { color: colors.accentInk, fontSize: 14, fontWeight: "700" },
    emptyAlerts: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, padding: 18 },
    emptyAlertsTitle: { color: colors.text, fontSize: 13, fontWeight: "600" },
    emptyAlertsBody: { color: colors.muted, fontSize: 11, marginTop: 5 },
    analyticsCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 12, padding: 14 },
    trendRow: { alignItems: "center", flexDirection: "row", gap: 8 },
    trendDate: { color: colors.muted, fontSize: 10, width: 42 },
    trendTrack: { backgroundColor: colors.surfaceRaised, borderRadius: 4, flex: 1, height: 7, overflow: "hidden" },
    trendBar: { backgroundColor: colors.accent, borderRadius: 4, height: "100%" },
    trendValue: { color: colors.text, fontSize: 9, textAlign: "right", width: 68 },
    rankRow: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "space-between" },
    rankName: { color: colors.text, flex: 1, fontSize: 11, fontWeight: "600" },
    rankValue: { color: colors.muted, fontSize: 9, textAlign: "right" },
    analyticsEmpty: { color: colors.muted, fontSize: 11 },
  })
}