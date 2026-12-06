import { useEffect, useState } from "react"
import { Animated, ScrollView, StyleSheet, View } from "react-native"
import type { DimensionValue, StyleProp, ViewStyle } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useThemeStyles } from "../theme-provider"

export function SkeletonBlock({
  width = "100%",
  height = 14,
  borderRadius = 7,
  style,
}: {
  width?: DimensionValue
  height?: number
  borderRadius?: number
  style?: StyleProp<ViewStyle>
}) {
  const styles = useThemeStyles(createBlockStyles)
  const [opacity] = useState(() => new Animated.Value(0.45))

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 850, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 850, useNativeDriver: true }),
      ]),
    )
    animation.start()
    return () => animation.stop()
  }, [opacity])

  return (
    <Animated.View
      accessible={false}
      style={[styles.block, { width, height, borderRadius }, style, { opacity }]}
    />
  )
}

export function SkeletonList({
  variant = "card",
  count = 4,
}: {
  variant?: "product" | "sale" | "card"
  count?: number
}) {
  const styles = useThemeStyles(createListStyles)

  return (
    <View accessibilityLabel="Cargando contenido" accessibilityRole="progressbar" style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={variant === "product" ? styles.productRow : styles.card}>
          {variant === "product" ? (
            <>
              <View style={styles.grow}>
                <SkeletonBlock height={15} width="68%" />
                <SkeletonBlock height={10} style={styles.secondLine} width="48%" />
              </View>
              <View style={styles.stockBlock}>
                <SkeletonBlock height={18} width={34} />
                <SkeletonBlock height={9} style={styles.secondLine} width={26} />
              </View>
            </>
          ) : variant === "sale" ? (
            <>
              <SkeletonBlock borderRadius={20} height={40} width={40} />
              <View style={styles.grow}>
                <SkeletonBlock height={14} width="65%" />
                <SkeletonBlock height={10} style={styles.secondLine} width="45%" />
              </View>
              <View style={styles.amountBlock}>
                <SkeletonBlock height={14} width={52} />
                <SkeletonBlock height={9} style={styles.secondLine} width={35} />
              </View>
            </>
          ) : (
            <>
              <View style={styles.cardHeading}>
                <View style={styles.grow}>
                  <SkeletonBlock height={15} width="62%" />
                  <SkeletonBlock height={10} style={styles.secondLine} width="42%" />
                </View>
                <SkeletonBlock height={18} width={48} />
              </View>
              <SkeletonBlock height={10} width="78%" />
              <SkeletonBlock height={10} width="54%" />
              <View style={styles.cardFooter}>
                <SkeletonBlock borderRadius={13} height={26} width={26} />
                <SkeletonBlock borderRadius={13} height={26} width={26} />
                <SkeletonBlock borderRadius={13} height={26} width={26} />
              </View>
            </>
          )}
        </View>
      ))}
    </View>
  )
}

export function DashboardSkeleton() {
  const styles = useThemeStyles(createDashboardStyles)

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View accessibilityLabel="Cargando resumen" accessibilityRole="progressbar">
          <View style={styles.greeting}>
            <SkeletonBlock height={9} width={112} />
            <SkeletonBlock height={25} style={styles.greetingTitle} width="66%" />
          </View>
          <View style={styles.hero}>
            <SkeletonBlock height={9} width={130} />
            <SkeletonBlock height={20} style={styles.heroTitle} width="88%" />
            <SkeletonBlock height={12} width="75%" />
          </View>
          <View style={styles.sectionTitle}>
            <SkeletonBlock height={16} width={72} />
            <SkeletonBlock height={10} width={112} />
          </View>
          <View style={styles.metrics}>
            {Array.from({ length: 4 }, (_, index) => (
              <View key={index} style={styles.metricCard}>
                <SkeletonBlock height={10} width="55%" />
                <SkeletonBlock height={21} style={styles.metricValue} width="72%" />
                <SkeletonBlock height={9} width="80%" />
              </View>
            ))}
          </View>
          <View style={styles.sectionTitle}>
            <SkeletonBlock height={16} width={88} />
            <SkeletonBlock height={10} width={82} />
          </View>
          <SkeletonList variant="sale" count={3} />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export function NewSaleSkeleton() {
  const styles = useThemeStyles(createNewSaleStyles)

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View accessibilityLabel="Preparando una venta" accessibilityRole="progressbar">
          <SkeletonBlock height={12} style={styles.backLink} width={78} />
          <SkeletonBlock height={9} width={132} />
          <SkeletonBlock height={27} style={styles.title} width={164} />
          <View style={styles.field}>
            <SkeletonBlock height={12} width={112} />
            <SkeletonBlock height={46} />
          </View>
          <View style={styles.field}>
            <SkeletonBlock height={15} width={86} />
            <SkeletonBlock height={46} />
            <SkeletonList variant="product" count={4} />
          </View>
          <SkeletonBlock height={48} style={styles.submit} />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export function CashOperationsSkeleton() {
  const styles = useThemeStyles(createCashStyles)

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View accessibilityLabel="Cargando operaciones de caja" accessibilityRole="progressbar">
          <View style={styles.header}>
            <SkeletonBlock height={28} width={78} />
            <SkeletonBlock height={12} width="80%" />
          </View>
          <View style={styles.stats}>
            {Array.from({ length: 3 }, (_, index) => (
              <View key={index} style={styles.statCard}>
                <SkeletonBlock height={9} width="62%" />
                <SkeletonBlock height={15} width="78%" />
              </View>
            ))}
          </View>
          <View style={styles.filters}>
            <SkeletonBlock borderRadius={12} height={46} />
            <View style={styles.filterField}>
              <SkeletonBlock height={10} width={58} />
              <SkeletonBlock borderRadius={12} height={42} />
            </View>
            <View style={styles.filterField}>
              <SkeletonBlock height={10} width={94} />
              <SkeletonBlock borderRadius={12} height={42} />
            </View>
          </View>
          <View style={styles.history}>
            {Array.from({ length: 2 }, (_, recordIndex) => (
              <View key={recordIndex} style={styles.recordCard}>
                <View style={styles.recordHeader}>
                  <View style={styles.recordCopy}>
                    <SkeletonBlock height={13} width="62%" />
                    <SkeletonBlock height={9} width="44%" />
                  </View>
                  <SkeletonBlock borderRadius={999} height={20} width={54} />
                </View>
                <View style={styles.recordTotals}>
                  {Array.from({ length: 4 }, (_, totalIndex) => (
                    <View key={totalIndex} style={styles.recordTotal}>
                      <SkeletonBlock height={9} width="68%" />
                      <SkeletonBlock height={11} width="76%" />
                    </View>
                  ))}
                </View>
                <View style={styles.recordActions}>
                  <SkeletonBlock borderRadius={16} height={30} width={94} />
                  <SkeletonBlock borderRadius={16} height={30} width={82} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function createBlockStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({ block: { backgroundColor: colors.surfaceRaised } })
}

function createListStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    list: {},
    productRow: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", marginBottom: 8, minHeight: 76, paddingHorizontal: 16, paddingVertical: 12 },
    card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 10, marginBottom: 4, padding: 14 },
    grow: { flex: 1, gap: 6 },
    stockBlock: { alignItems: "flex-end", marginLeft: 12 },
    amountBlock: { alignItems: "flex-end", gap: 6 },
    secondLine: { marginTop: 1 },
    cardHeading: { alignItems: "center", flexDirection: "row", gap: 12 },
    cardFooter: { flexDirection: "row", gap: 8, justifyContent: "flex-end", marginTop: 2 },
  })
}

function createDashboardStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingBottom: 32, paddingHorizontal: 20 },
    greeting: { gap: 10, marginTop: 18, marginBottom: 22 },
    greetingTitle: { marginTop: 2 },
    hero: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, gap: 12, marginBottom: 24, padding: 22 },
    heroTitle: { marginTop: 2 },
    sectionTitle: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 12, marginTop: 6 },
    metrics: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
    metricCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexBasis: "48%", flexGrow: 1, gap: 8, minHeight: 112, padding: 14 },
    metricValue: { marginVertical: 2 },
  })
}

function createCashStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingBottom: 32, paddingHorizontal: 20 },
    header: { gap: 8, paddingBottom: 20, paddingTop: 20 },
    stats: { flexDirection: "row", gap: 8, marginBottom: 16 },
    statCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flex: 1, gap: 6, minWidth: 0, padding: 10 },
    filters: { gap: 14, marginBottom: 16 },
    filterField: { gap: 7 },
    history: { gap: 10 },
    recordCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 12, padding: 14 },
    recordHeader: { alignItems: "flex-start", flexDirection: "row", gap: 8, justifyContent: "space-between" },
    recordCopy: { flex: 1, gap: 4 },
    recordTotals: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    recordTotal: { flexBasis: "45%", flexGrow: 1, gap: 4 },
    recordActions: { flexDirection: "row", gap: 8 },
  })
}

function createNewSaleStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingBottom: 36, paddingHorizontal: 20, paddingTop: 12 },
    backLink: { marginBottom: 20 },
    title: { marginBottom: 24, marginTop: 10 },
    field: { gap: 10, marginBottom: 22 },
    submit: { marginTop: 12 },
  })
}