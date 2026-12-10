import { useMemo, useState } from "react"
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { ScreenHeader } from "../../components/screen-header"
import { ScreenMessage } from "../../components/screen-message"
import { AppButton } from "../../components/app-button"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { mobileModules, type MobileModuleDefinition, type MobileModuleRecord } from "./module-view-model"

export function MobileModulesCatalogView({ onSelect }: { onSelect: (module: MobileModuleDefinition) => void }) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [search, setSearch] = useState("")
  const modules = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return mobileModules.filter((module) =>
      `${module.title} ${module.group} ${module.description}`.toLocaleLowerCase().includes(query),
    )
  }, [search])

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScreenHeader title="Más módulos" subtitle="Funciones adicionales del ERP, disponibles según tus permisos." />
      <TextInput
        accessibilityLabel="Buscar módulos"
        onChangeText={setSearch}
        placeholder="Buscar módulo"
        placeholderTextColor={colors.muted}
        style={styles.search}
        value={search}
      />
      <FlatList
        contentContainerStyle={[styles.list, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        data={modules}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<ScreenMessage title="Sin resultados" message="Prueba con otro término de búsqueda." />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => onSelect(item)}
            style={({ pressed }) => [styles.moduleCard, pressed && styles.pressed]}
          >
            <Text style={styles.group}>{item.group.toLocaleUpperCase()}</Text>
            <Text style={styles.moduleTitle}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </Pressable>
        )}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  )
}

export function MobileModuleDataView({
  definition,
  records,
  isLoading,
  isRefreshing,
  error,
  onReload,
  createLabel,
  recordActionLabel,
  operationActions,
  recordSecondaryActionLabel,
  recordDeleteActionLabel,
  recordToggleActionLabel,
  recordDownloadActionLabel,
  readOnlyMessage,
  onCreate,
  onRecordAction,
  onOperationAction,
  onRecordSecondaryAction,
  onRecordDelete,
  onRecordToggle,
  onRecordDownload,
}: {
  definition: MobileModuleDefinition
  records: MobileModuleRecord[]
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onReload: () => void
  createLabel?: string
  recordActionLabel?: string
  operationActions?: { label: string; action: import("./module-mutations").MobileModuleAction }[]
  recordSecondaryActionLabel?: string
  recordDeleteActionLabel?: string
  recordToggleActionLabel?: (record: MobileModuleRecord) => string
  recordDownloadActionLabel?: string
  readOnlyMessage?: string
  onCreate?: () => void
  onRecordAction?: (record: MobileModuleRecord) => void
  onOperationAction?: (action: import("./module-mutations").MobileModuleAction) => void
  onRecordSecondaryAction?: (record: MobileModuleRecord) => void
  onRecordDelete?: (record: MobileModuleRecord) => void
  onRecordToggle?: (record: MobileModuleRecord) => void
  onRecordDownload?: (record: MobileModuleRecord) => void
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [search, setSearch] = useState("")
  const isInstallations = definition.id === "installations"
  const searchQuery = isInstallations ? "" : search.trim().toLocaleLowerCase()
  const filteredRecords = useMemo(() => {
    return searchQuery ? records.filter((record) => record.searchableText.includes(searchQuery)) : records
  }, [records, searchQuery])
  const moduleTitle = <ScreenHeader title={definition.title} subtitle={definition.description} />
  const moduleActions = (
    <>
      {createLabel && onCreate ? (
        <AppButton onPress={onCreate} style={styles.createButton}>
          <Text style={styles.createButtonLabel}>{createLabel}</Text>
        </AppButton>
      ) : null}
      {operationActions?.length && onOperationAction ? (
        <View style={styles.operationActions}>
          {operationActions.map(({ label, action }) => (
            <AppButton key={action} onPress={() => onOperationAction(action)} style={styles.operationAction} variant="secondary">
              <Text style={styles.recordActionLabel}>{label}</Text>
            </AppButton>
          ))}
        </View>
      ) : null}
      {readOnlyMessage ? <Text style={styles.readOnlyMessage}>{readOnlyMessage}</Text> : null}
      {error && records.length > 0 ? <Text style={styles.inlineError}>{error}</Text> : null}
    </>
  )

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      {!isInstallations ? moduleTitle : null}
      {!isInstallations ? (
        <TextInput
          accessibilityLabel={`Buscar en ${definition.title}`}
          onChangeText={setSearch}
          placeholder="Buscar en los resultados"
          placeholderTextColor={colors.muted}
          style={styles.search}
          value={search}
        />
      ) : null}
      {!isInstallations ? moduleActions : null}
      {error && records.length === 0 && !isLoading ? (
        <>
          {isInstallations ? moduleTitle : null}
          <ScreenMessage title="No se pudo cargar" message={error} actionLabel="Reintentar" onAction={onReload} />
        </>
      ) : (
        <FlatList
          contentContainerStyle={[styles.list, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
          data={filteredRecords}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={isInstallations ? <>{moduleTitle}{moduleActions}</> : undefined}
          ListEmptyComponent={isLoading
            ? <View style={styles.loading}><ActivityIndicator color={colors.accent} /></View>
            : <ScreenMessage
                title={searchQuery ? "Sin resultados" : "Sin registros"}
                message={searchQuery ? "Prueba con otro término de búsqueda." : "No hay información disponible para este módulo."}
              />}
          refreshControl={
            <RefreshControl
              colors={[colors.accent]}
              onRefresh={onReload}
              refreshing={isRefreshing}
              tintColor={colors.accent}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.recordCard}>
              <Text style={styles.recordTitle}>{item.title}</Text>
              {item.subtitle ? <Text style={styles.recordSubtitle}>{item.subtitle}</Text> : null}
              {item.details.map((detail, index) => <Text key={`${item.id}-${index}`} style={styles.detail}>{detail}</Text>)}
              {((item.recordId && (definition.id !== "reports" || Boolean(item.source?.reportType && item.source?.frequency))) || (definition.id === "ads" && Boolean(item.source?.filename)) || Boolean(item.source?.downloadUrl)) && (recordActionLabel || recordSecondaryActionLabel || recordToggleActionLabel || recordDeleteActionLabel || recordDownloadActionLabel) ? (
                <View style={styles.recordActions}>
                  {item.recordId && recordActionLabel && onRecordAction && (definition.id !== "reports" || Boolean(item.source?.reportType && item.source?.frequency)) ? (
                    <AppButton onPress={() => onRecordAction(item)} size="compact" style={styles.recordAction} variant="secondary">
                      <Text style={styles.recordActionLabel}>{recordActionLabel}</Text>
                    </AppButton>
                  ) : null}
                  {item.recordId && recordSecondaryActionLabel && onRecordSecondaryAction && !(definition.id === "payrolls" && item.source?.status === "paid") ? (
                    <AppButton onPress={() => onRecordSecondaryAction(item)} size="compact" style={styles.recordAction} variant="secondary">
                      <Text style={styles.recordActionLabel}>{recordSecondaryActionLabel}</Text>
                    </AppButton>
                  ) : null}
                  {item.recordId && recordToggleActionLabel && onRecordToggle ? (
                    <AppButton onPress={() => onRecordToggle(item)} size="compact" style={styles.recordAction} variant="secondary">
                      <Text style={styles.recordActionLabel}>{recordToggleActionLabel(item)}</Text>
                    </AppButton>
                  ) : null}
                  {(item.recordId || (definition.id === "ads" && item.source?.filename)) && recordDeleteActionLabel && onRecordDelete ? (
                    <AppButton onPress={() => onRecordDelete(item)} size="compact" style={styles.recordAction} variant="secondary">
                      <Text style={styles.deleteActionLabel}>{recordDeleteActionLabel}</Text>
                    </AppButton>
                  ) : null}
                  {item.source?.downloadUrl && recordDownloadActionLabel && onRecordDownload ? (
                    <AppButton onPress={() => onRecordDownload(item)} size="compact" style={styles.recordAction} variant="secondary">
                      <Text style={styles.recordActionLabel}>{recordDownloadActionLabel}</Text>
                    </AppButton>
                  ) : null}
                </View>
              ) : null}
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    list: { flexGrow: 1, gap: 12, paddingTop: 4 },
    search: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      color: colors.text,
      fontSize: 15,
      marginBottom: 16,
      paddingHorizontal: 16,
      paddingVertical: 13,
    },
    moduleCard: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 18,
      borderWidth: 1,
      gap: 6,
      padding: 18,
    },
    group: { color: colors.accentInk, fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
    moduleTitle: { color: colors.text, fontSize: 17, fontWeight: "600" },
    description: { color: colors.muted, fontSize: 13, lineHeight: 19 },
    pressed: { opacity: 0.72 },
    recordCard: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      gap: 7,
      padding: 16,
    },
    recordTitle: { color: colors.text, fontSize: 16, fontWeight: "600" },
    recordSubtitle: { color: colors.accentInk, fontSize: 12, fontWeight: "600" },
    detail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
    inlineError: { color: colors.danger, fontSize: 13, marginBottom: 10 },
    loading: { alignItems: "center", flex: 1, justifyContent: "center", minHeight: 160 },
    createButton: { marginBottom: 14 },
    operationActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
    operationAction: { flexGrow: 1 },
    createButtonLabel: { color: colors.accentText, fontSize: 14, fontWeight: "700" },
    readOnlyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: 12 },
    recordActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
    recordAction: { alignSelf: "flex-start", minHeight: 40 },
    recordActionLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    deleteActionLabel: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  })
}