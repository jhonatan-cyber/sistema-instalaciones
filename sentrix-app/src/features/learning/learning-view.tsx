import { useEffect, useMemo, useState } from "react"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppSearchInput } from "../../components/app-search-input"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { ScreenHeader } from "../../components/screen-header"
import { getLearningProgress, setLearningChecklistItem } from "./learning-progress"
import { findQuickGuides, findTechnicalTerms, updateCompletedSteps } from "./learning-model"
import { glossaryCategories, quickGuides, technicalTerms, type QuickGuide, type TechnicalTerm } from "./learning-content"
import { useTheme, useThemeStyles } from "../../theme-provider"

export type LearningSection = "glossary" | "guides"

export function LearningView({
  initialSection,
  ownerId,
}: {
  initialSection: LearningSection
  ownerId: string
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [section, setSection] = useState<LearningSection>(initialSection)
  const [category, setCategory] = useState<(typeof glossaryCategories)[number]>("Todas")
  const [search, setSearch] = useState("")
  const [expandedTermId, setExpandedTermId] = useState<string | null>(null)
  const [activeGuide, setActiveGuide] = useState<QuickGuide | null>(null)
  const [progress, setProgress] = useState<Record<string, string[]>>({})
  const [isLoadingProgress, setIsLoadingProgress] = useState(Boolean(ownerId))
  const [progressError, setProgressError] = useState<string | null>(null)

  useEffect(() => {
    if (!ownerId) return

    let active = true
    void getLearningProgress(ownerId)
      .then((savedProgress) => {
        if (active) {
          setProgress((current) => ({ ...savedProgress, ...current }))
          setProgressError(null)
        }
      })
      .catch(() => {
        if (active) setProgressError("No se pudo leer el progreso guardado. Puedes seguir usando las guías.")
      })
      .finally(() => {
        if (active) setIsLoadingProgress(false)
      })

    return () => { active = false }
  }, [ownerId])

  const visibleTerms = useMemo(
    () => findTechnicalTerms(technicalTerms, search, category),
    [category, search],
  )
  const visibleGuides = useMemo(() => findQuickGuides(quickGuides, search), [search])

  function changeSection(nextSection: LearningSection) {
    setSection(nextSection)
    setSearch("")
    setActiveGuide(null)
    setExpandedTermId(null)
  }

  function updateChecklist(guideId: string, stepId: string, isCompleted: boolean) {
    setProgress((current) => ({
      ...current,
      [guideId]: updateCompletedSteps(current[guideId] ?? [], stepId, isCompleted),
    }))

    if (ownerId) {
      void setLearningChecklistItem(ownerId, guideId, stepId, isCompleted).catch(() => {
        setProgressError("No se pudo guardar este cambio. Revisa el almacenamiento del dispositivo.")
      })
    }
  }

  function renderTerm(term: TechnicalTerm) {
    const isExpanded = expandedTermId === term.id

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        key={term.id}
        onPress={() => setExpandedTermId(isExpanded ? null : term.id)}
        style={[styles.termCard, isExpanded && styles.termCardExpanded]}
      >
        <View style={styles.termHeading}>
          <View style={styles.termCopy}>
            <Text style={styles.termAcronym}>{term.acronym}</Text>
            <Text style={styles.termName}>{term.name}</Text>
          </View>
          <View style={styles.termHeadingEnd}>
            <Text style={styles.categoryBadge}>{term.category}</Text>
            <Text style={styles.expandMark}>{isExpanded ? "−" : "+"}</Text>
          </View>
        </View>
        <Text style={styles.termDefinition}>{term.definition}</Text>
        {isExpanded ? (
          <View style={styles.termDetails}>
            <Text style={styles.detailLabel}>En el sistema</Text>
            <Text style={styles.termExample}>{term.example}</Text>
            <View accessible accessibilityLabel={`Esquema: ${term.diagram.join(" a ")}`} style={styles.signalFlow}>
              {term.diagram.map((part, index) => (
                <View key={`${part}-${index}`} style={styles.signalPart}>
                  <Text style={styles.signalLabel}>{part}</Text>
                  {index < term.diagram.length - 1 ? <Text style={styles.signalArrow}>›</Text> : null}
                </View>
              ))}
            </View>
            <View style={styles.tipBlock}>
              <Text style={styles.tipLabel}>Ten en cuenta</Text>
              <Text style={styles.tipCopy}>{term.tip}</Text>
            </View>
          </View>
        ) : null}
      </Pressable>
    )
  }

  function renderGuide(guide: QuickGuide) {
    const completedSteps = progress[guide.id] ?? []
    const completion = Math.round((completedSteps.length / guide.steps.length) * 100)

    return (
      <Pressable
        accessibilityRole="button"
        key={guide.id}
        onPress={() => setActiveGuide(guide)}
        style={({ pressed }) => [styles.guideCard, pressed && styles.pressed]}
      >
        <View style={styles.guideHeader}>
          <View style={styles.guideCopy}>
            <Text style={styles.guideCategory}>{guide.category}</Text>
            <Text style={styles.guideTitle}>{guide.title}</Text>
          </View>
          <Text style={styles.guideDuration}>{guide.duration}</Text>
        </View>
        <Text style={styles.guideSummary}>{guide.summary}</Text>
        <View style={styles.guideProgressLine}>
          <Text style={styles.progressLabel}>{completedSteps.length} de {guide.steps.length} pasos</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${completion}%` }]} />
          </View>
        </View>
      </Pressable>
    )
  }

  function renderGuideDetail(guide: QuickGuide) {
    const completedSteps = progress[guide.id] ?? []
    const allComplete = completedSteps.length === guide.steps.length

    return (
      <View style={styles.detailContent}>
        <Pressable accessibilityRole="button" onPress={() => setActiveGuide(null)} style={styles.backLink}>
          <Text style={styles.backLinkText}>‹  Todas las guías</Text>
        </Pressable>
        <ScreenHeader style={styles.detailHeader} subtitle={guide.summary} title={guide.title} />
        <View style={styles.materialsBlock}>
          <Text style={styles.detailLabel}>Prepara</Text>
          <View style={styles.materialsList}>
            {guide.materials.map((material) => <Text key={material} style={styles.material}>{material}</Text>)}
          </View>
        </View>
        <View style={styles.checklistHeader}>
          <View>
            <Text style={styles.checklistTitle}>Lista de trabajo</Text>
            <Text style={styles.progressLabel}>{completedSteps.length} de {guide.steps.length} completados</Text>
          </View>
          {isLoadingProgress ? <ActivityIndicator color={colors.accent} size="small" /> : null}
        </View>
        {progressError ? <Text accessibilityLiveRegion="polite" style={styles.progressError}>{progressError}</Text> : null}
        <View style={styles.checklist}>
          {guide.steps.map((step) => {
            const isCompleted = completedSteps.includes(step.id)
            return (
              <Pressable
                accessibilityLabel={`${step.title}, ${isCompleted ? "completado" : "pendiente"}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isCompleted }}
                key={step.id}
                onPress={() => updateChecklist(guide.id, step.id, !isCompleted)}
                style={({ pressed }) => [styles.checklistStep, pressed && styles.pressed]}
              >
                <View style={[styles.checkbox, isCompleted && styles.checkboxChecked]}>
                  {isCompleted ? <Text style={styles.checkboxMark}>✓</Text> : null}
                </View>
                <View style={styles.stepCopy}>
                  <Text style={[styles.stepTitle, isCompleted && styles.stepTitleCompleted]}>{step.title}</Text>
                  <Text style={styles.stepDetail}>{step.detail}</Text>
                </View>
              </Pressable>
            )
          })}
        </View>
        {allComplete ? (
          <View style={styles.completeMessage}>
            <Text style={styles.completeTitle}>Guía completada</Text>
            <Text style={styles.completeCopy}>Este avance se conserva en este dispositivo.</Text>
          </View>
        ) : null}
        {guide.safetyNote ? (
          <View style={styles.safetyBlock}>
            <Text style={styles.safetyTitle}>Seguridad</Text>
            <Text style={styles.safetyCopy}>{guide.safetyNote}</Text>
          </View>
        ) : null}
      </View>
    )
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          style={styles.screenHeader}
          subtitle="Conceptos de videovigilancia y pasos útiles en terreno."
          title="Guía técnica"
        />
        <View style={styles.offlineNote}>
          <View style={styles.offlineDot} />
          <Text style={styles.offlineText}>Disponible sin conexión · contenido incluido en la app</Text>
        </View>

        {!activeGuide ? (
          <>
            <View style={styles.sectionTabs}>
              <SectionTab label={`Glosario · ${technicalTerms.length}`} onPress={() => changeSection("glossary")} selected={section === "glossary"} styles={styles} />
              <SectionTab label={`Guías · ${quickGuides.length}`} onPress={() => changeSection("guides")} selected={section === "guides"} styles={styles} />
            </View>
            <AppSearchInput
              accessibilityLabel={section === "glossary" ? "Buscar en el glosario técnico" : "Buscar guías rápidas"}
              containerStyle={styles.search}
              onChangeText={setSearch}
              placeholder={section === "glossary" ? "Busca PoE, NVR, visión nocturna…" : "Busca un paso o una tarea…"}
              returnKeyType="search"
              value={search}
            />

            {section === "glossary" ? (
              <>
                <ScrollView horizontal contentContainerStyle={styles.categoryList} showsHorizontalScrollIndicator={false}>
                  {glossaryCategories.map((item) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: category === item }}
                      key={item}
                      onPress={() => setCategory(item)}
                      style={[styles.categoryChip, category === item && styles.categoryChipSelected]}
                    >
                      <Text style={[styles.categoryChipText, category === item && styles.categoryChipTextSelected]}>{item}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <View style={styles.results}>
                  {visibleTerms.map(renderTerm)}
                  {!visibleTerms.length ? <EmptyState message="Prueba otra palabra o categoría." title="No encontramos ese término" styles={styles} /> : null}
                </View>
              </>
            ) : (
              <View style={styles.results}>
                {visibleGuides.map(renderGuide)}
                {!visibleGuides.length ? <EmptyState message="Prueba con el nombre de una tarea o uno de sus pasos." title="No encontramos esa guía" styles={styles} /> : null}
              </View>
            )}
          </>
        ) : renderGuideDetail(activeGuide)}
      </ScrollView>
    </SafeAreaView>
  )
}

function SectionTab({
  label,
  onPress,
  selected,
  styles,
}: {
  label: string
  onPress: () => void
  selected: boolean
  styles: ReturnType<typeof createStyles>
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.sectionTab, selected && styles.sectionTabSelected]}
    >
      <Text style={[styles.sectionTabText, selected && styles.sectionTabTextSelected]}>{label}</Text>
    </Pressable>
  )
}

function EmptyState({
  message,
  styles,
  title,
}: {
  message: string
  styles: ReturnType<typeof createStyles>
  title: string
}) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyCopy}>{message}</Text>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    content: { flexGrow: 1, gap: 16 },
    screenHeader: { paddingBottom: 0, paddingTop: 16 },
    offlineNote: { alignItems: "center", alignSelf: "flex-start", backgroundColor: colors.accentSurface, borderRadius: 999, flexDirection: "row", gap: 8, paddingHorizontal: 11, paddingVertical: 8 },
    offlineDot: { backgroundColor: colors.accent, borderRadius: 5, height: 7, width: 7 },
    offlineText: { color: colors.accentInk, fontSize: 10, fontWeight: "600" },
    sectionTabs: { backgroundColor: colors.surface, borderRadius: 14, flexDirection: "row", gap: 5, padding: 5 },
    sectionTab: { alignItems: "center", borderRadius: 10, flex: 1, justifyContent: "center", minHeight: 44, paddingHorizontal: 10 },
    sectionTabSelected: { backgroundColor: colors.accentSurface },
    sectionTabText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
    sectionTabTextSelected: { color: colors.accentInk },
    search: { marginBottom: 0 },
    categoryList: { gap: 8, paddingRight: 20 },
    categoryChip: { borderColor: colors.border, borderRadius: 999, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 8 },
    categoryChipSelected: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder },
    categoryChipText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
    categoryChipTextSelected: { color: colors.accentInk },
    results: { gap: 10 },
    termCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, gap: 10, padding: 15 },
    termCardExpanded: { borderColor: colors.accentBorder },
    termHeading: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    termCopy: { flex: 1, gap: 2 },
    termAcronym: { color: colors.text, fontSize: 18, fontWeight: "700", letterSpacing: -0.3 },
    termName: { color: colors.muted, fontSize: 11 },
    termHeadingEnd: { alignItems: "center", flexDirection: "row", gap: 8 },
    categoryBadge: { backgroundColor: colors.surfaceRaised, borderRadius: 999, color: colors.muted, fontSize: 9, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    expandMark: { color: colors.accentInk, fontSize: 22, fontWeight: "400", textAlign: "center", width: 20 },
    termDefinition: { color: colors.text, fontSize: 12, lineHeight: 18 },
    termDetails: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: 9, paddingTop: 12 },
    detailLabel: { color: colors.muted, fontSize: 10, fontWeight: "700" },
    termExample: { color: colors.text, fontSize: 12, lineHeight: 18 },
    signalFlow: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderRadius: 10, flexDirection: "row", flexWrap: "wrap", gap: 5, padding: 10 },
    signalPart: { alignItems: "center", flexDirection: "row", gap: 5 },
    signalLabel: { color: colors.accentInk, fontSize: 10, fontWeight: "600" },
    signalArrow: { color: colors.muted, fontSize: 18, lineHeight: 20 },
    tipBlock: { borderLeftColor: colors.accent, borderLeftWidth: 2, gap: 4, paddingLeft: 9 },
    tipLabel: { color: colors.accentInk, fontSize: 10, fontWeight: "700" },
    tipCopy: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    guideCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, gap: 10, padding: 15 },
    guideHeader: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    guideCopy: { flex: 1, gap: 4 },
    guideCategory: { color: colors.accentInk, fontSize: 10, fontWeight: "600" },
    guideTitle: { color: colors.text, fontSize: 15, fontWeight: "700", lineHeight: 21 },
    guideDuration: { color: colors.muted, fontSize: 10, paddingTop: 2 },
    guideSummary: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    guideProgressLine: { alignItems: "center", flexDirection: "row", gap: 10, marginTop: 2 },
    progressLabel: { color: colors.muted, fontSize: 10 },
    progressTrack: { backgroundColor: colors.surfaceRaised, borderRadius: 4, flex: 1, height: 5, overflow: "hidden" },
    progressFill: { backgroundColor: colors.accent, borderRadius: 4, height: "100%" },
    detailContent: { gap: 14 },
    backLink: { alignSelf: "flex-start", minHeight: 32, justifyContent: "center" },
    backLinkText: { color: colors.accentInk, fontSize: 12, fontWeight: "600" },
    detailHeader: { paddingBottom: 0, paddingTop: 0 },
    materialsBlock: { gap: 8 },
    materialsList: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
    material: { backgroundColor: colors.surfaceRaised, borderRadius: 8, color: colors.text, fontSize: 10, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 7 },
    checklistHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingTop: 4 },
    checklistTitle: { color: colors.text, fontSize: 16, fontWeight: "700", marginBottom: 4 },
    progressError: { color: colors.danger, fontSize: 11, lineHeight: 16 },
    checklist: { gap: 8 },
    checklistStep: { alignItems: "flex-start", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 12, padding: 13 },
    checkbox: { alignItems: "center", borderColor: colors.muted, borderRadius: 6, borderWidth: 1.5, height: 21, justifyContent: "center", marginTop: 1, width: 21 },
    checkboxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
    checkboxMark: { color: colors.accentText, fontSize: 13, fontWeight: "800", lineHeight: 16 },
    stepCopy: { flex: 1, gap: 5 },
    stepTitle: { color: colors.text, fontSize: 12, fontWeight: "600", lineHeight: 17 },
    stepTitleCompleted: { color: colors.muted },
    stepDetail: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    completeMessage: { backgroundColor: colors.accentSurface, borderRadius: 12, gap: 4, padding: 13 },
    completeTitle: { color: colors.accentInk, fontSize: 12, fontWeight: "700" },
    completeCopy: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    safetyBlock: { backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderRadius: 12, borderWidth: 1, gap: 5, padding: 13 },
    safetyTitle: { color: colors.text, fontSize: 11, fontWeight: "700" },
    safetyCopy: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    emptyState: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 6, padding: 17 },
    emptyTitle: { color: colors.text, fontSize: 13, fontWeight: "600" },
    emptyCopy: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    pressed: { opacity: 0.78 },
  })
}