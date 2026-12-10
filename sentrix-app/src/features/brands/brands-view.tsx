import { useMemo, useState } from "react"
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import * as ImagePicker from "expo-image-picker"
import { AppButton } from "../../components/app-button"
import { AppFab } from "../../components/app-fab"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { OptionSelector } from "../../components/option-selector"
import { ScreenHeader } from "../../components/screen-header"
import { SkeletonList } from "../../components/skeleton-loader"
import { getApiBaseUrl } from "../../lib/api-client"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileBrand, MobileBrandAsset, MobileBrandInput, MobileBrandPermissions } from "../../types/mobile"

export type BrandSyncState = MobileBrand & {
  syncStatus?: "pending" | "syncing" | "conflict" | "rejected"
  pendingAction?: "create" | "update" | "set-active" | "delete"
}

type BrandForm = Omit<MobileBrandInput, "id">
type BrandSubmission = { queued: boolean }
type PendingAction = { brand: BrandSyncState; action: "delete" | "toggle" }

function emptyForm(): BrandForm {
  return { name: "", logo: null }
}

function operationMessage(brand: BrandSyncState) {
  if (brand.syncStatus === "conflict") return "Requiere revisión de sincronización"
  if (brand.syncStatus === "rejected") return "La sincronización fue rechazada"
  if (brand.syncStatus === "syncing") return "Sincronizando cambios…"
  if (brand.pendingAction === "delete") return "Eliminación pendiente de sincronizar"
  if (brand.syncStatus === "pending") return "Cambios pendientes de sincronizar"
  return null
}

function logoUri(logo: string | null) {
  if (!logo) return null
  if (/^(https?:|data:image\/)/i.test(logo)) return logo
  const baseUrl = getApiBaseUrl()
  return baseUrl ? `${baseUrl}/${logo.replace(/^\/+/, "")}` : null
}

export function BrandsView({
  brands,
  permissions,
  assets,
  isLoadingAssets,
  isConnected,
  isLoading,
  isRefreshing,
  error,
  actionError,
  onRefresh,
  onSave,
  onUploadLogo,
  onToggleActive,
  onDelete,
}: {
  brands: BrandSyncState[]
  permissions: MobileBrandPermissions | null
  assets: MobileBrandAsset[]
  isLoadingAssets: boolean
  isConnected: boolean
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  actionError: string | null
  onRefresh: () => void
  onSave: (brandId: string | null, input: BrandForm) => Promise<BrandSubmission>
  onUploadLogo: (asset: ImagePicker.ImagePickerAsset) => Promise<string>
  onToggleActive: (brandId: string, active: boolean) => Promise<BrandSubmission>
  onDelete: (brandId: string) => Promise<BrandSubmission>
}) {
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [search, setSearch] = useState("")
  const [logoMode, setLogoMode] = useState("url")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editing, setEditing] = useState<BrandSyncState | null>(null)
  const [draft, setDraft] = useState<BrandForm>(emptyForm)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(null)

  const visibleBrands = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return brands.filter((brand) => !term || brand.name.toLocaleLowerCase().includes(term))
  }, [brands, search])
  const confirmationActionLabel = pendingAction?.action === "delete"
    ? "Eliminar"
    : pendingAction?.brand.active
      ? "Desactivar"
      : "Activar"
  const confirmationDescription = pendingAction?.action === "delete"
    ? `¿Eliminar ${pendingAction.brand.name}? El ERP quitará esta marca de los productos asociados.`
    : pendingAction?.brand.active
      ? `Al desactivar ${pendingAction.brand.name}, el ERP también desactivará sus productos asociados.`
      : pendingAction
        ? `¿Activar ${pendingAction.brand.name}?`
        : ""

  function openForm(brand: BrandSyncState | null) {
    setEditing(brand)
    setDraft(brand ? { name: brand.name, logo: brand.logo } : emptyForm())
    setLogoMode("url")
    setFormError(null)
    setIsFormOpen(true)
  }

  async function pickLogo() {
    setFormError(null)
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        mediaTypes: ["images"],
        quality: 0.9,
      })
      const asset = result.assets?.[0]
      if (result.canceled || !asset) return
      setIsUploading(true)
      const logo = await onUploadLogo(asset)
      setDraft((current) => ({ ...current, logo }))
      setLogoMode("url")
    } catch (uploadError) {
      setFormError(uploadError instanceof Error ? uploadError.message : "No se pudo subir el logo.")
    } finally {
      setIsUploading(false)
    }
  }

  async function saveBrand() {
    const name = draft.name.trim()
    if (name.length < 2) {
      setFormError("El nombre debe tener al menos 2 caracteres.")
      return
    }
    setIsWorking(true)
    setFormError(null)
    setLocalError(null)
    try {
      const result = await onSave(editing?.id ?? null, { name, logo: draft.logo?.trim() || null })
      showToast(result.queued
        ? "Guardado en este dispositivo; se sincronizará al recuperar la conexión."
        : "Marca guardada correctamente.", result.queued ? "info" : "success")
      setIsFormOpen(false)
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar la marca.")
    } finally {
      setIsWorking(false)
    }
  }

  async function confirmAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setConfirmationError(null)
    try {
      const result = pendingAction.action === "delete"
        ? await onDelete(pendingAction.brand.id)
        : await onToggleActive(pendingAction.brand.id, !pendingAction.brand.active)
      const actionLabel = pendingAction.action === "delete" ? "eliminación" : "cambio de estado"
      showToast(result.queued
        ? `El ${actionLabel} quedó pendiente de sincronización.`
        : pendingAction.action === "delete"
          ? "Marca eliminada; los productos asociados quedaron sin marca."
          : "Estado de la marca actualizado.", result.queued ? "info" : "success")
      setPendingAction(null)
    } catch (actionFailure) {
      setConfirmationError(actionFailure instanceof Error ? actionFailure.message : "No se pudo completar la acción.")
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        refreshControl={(
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        )}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Marcas" subtitle="Administra marcas y consulta sus productos vinculados." />
        {!isConnected ? (
          <View style={styles.connectionBanner}>
            <View style={styles.connectionDot} />
            <Text style={styles.connectionText}>Sin conexión · se usan datos locales y los cambios se sincronizarán después</Text>
          </View>
        ) : null}
        {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}
        {actionError ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{actionError}</Text> : null}
        {localError ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{localError}</Text> : null}

        <AppSearchInput
          accessibilityLabel="Buscar marcas"
          onChangeText={setSearch}
          placeholder="Buscar marca por nombre"
          returnKeyType="search"
          value={search}
        />

        {isLoading && brands.length === 0 ? <SkeletonList count={3} /> : null}
        {!isLoading && brands.length === 0 ? (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No hay marcas guardadas</Text>
            <Text style={styles.emptyMessage}>Las marcas del ERP aparecerán aquí y estarán disponibles sin conexión después de cargarlas.</Text>
          </AppListCard>
        ) : null}
        {!isLoading && brands.length > 0 && visibleBrands.length === 0 ? (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No se encontraron marcas</Text>
            <Text style={styles.emptyMessage}>Prueba con otro nombre.</Text>
          </AppListCard>
        ) : null}
        <AppScrollRevealGroup style={styles.brandList}>
          {visibleBrands.map((brand, index) => {
            const pendingLabel = operationMessage(brand)
            const uri = logoUri(brand.logo)
            return (
              <AppScrollRevealItem index={index} key={brand.id}>
                <AppListCard style={styles.brandCard}>
                  <View style={styles.logoPanel}>
                    {uri ? (
                      <Image accessibilityLabel={`Logo de ${brand.name}`} resizeMode="contain" source={{ uri }} style={styles.logoImage} />
                    ) : (
                      <Text style={styles.logoInitial}>{brand.name.charAt(0).toLocaleUpperCase()}</Text>
                    )}
                  </View>
                  <View style={styles.brandCardContent}>
                    <View style={styles.brandHeading}>
                      <View style={styles.brandCopy}>
                        <Text numberOfLines={1} style={styles.brandName}>{brand.name}</Text>
                        <Text style={styles.brandProducts}>{brand._count?.products ?? 0} productos vinculados</Text>
                      </View>
                      <Text style={[styles.statusBadge, brand.active ? styles.activeBadge : styles.inactiveBadge]}>
                        {brand.active ? "Activa" : "Inactiva"}
                      </Text>
                    </View>
                    {pendingLabel ? <Text style={styles.pendingLabel}>{pendingLabel}</Text> : null}
                    <AppRecordActions
                      actions={[
                        ...(permissions?.edit ? [{
                          type: "edit" as const,
                          accessibilityLabel: `Editar ${brand.name}`,
                          disabled: isWorking,
                          onPress: () => openForm(brand),
                        }] : []),
                        ...((brand.active ? permissions?.deactivate : permissions?.activate) ? [{
                          type: "toggle" as const,
                          active: brand.active,
                          accessibilityLabel: `${brand.active ? "Desactivar" : "Activar"} ${brand.name}`,
                          disabled: isWorking,
                          onPress: () => {
                            setConfirmationError(null)
                            setPendingAction({ brand, action: "toggle" })
                          },
                        }] : []),
                        ...(permissions?.delete ? [{
                          type: "delete" as const,
                          accessibilityLabel: `Eliminar ${brand.name}`,
                          disabled: isWorking,
                          onPress: () => {
                            setConfirmationError(null)
                            setPendingAction({ brand, action: "delete" })
                          },
                        }] : []),
                      ]}
                    />
                  </View>
                </AppListCard>
              </AppScrollRevealItem>
            )
          })}
        </AppScrollRevealGroup>
      </AppScrollRevealScrollView>

      {permissions?.create ? <AppFab accessibilityLabel="Nueva marca" onPress={() => openForm(null)} /> : null}

      <AppFormSheet
        closeDisabled={isWorking}
        footer={(
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void saveBrand()}
            submitDisabled={isUploading}
            submitLabel="Guardar"
            submitting={isWorking}
          />
        )}
        onClose={() => setIsFormOpen(false)}
        title={editing ? "Editar marca" : "Nueva marca"}
        visible={isFormOpen}
      >
              <Text style={styles.inputLabel}>Nombre</Text>
              <AppTextInput
                accessibilityLabel="Nombre de marca"
                autoCapitalize="words"
                onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
                placeholder="Nombre de la marca"
                returnKeyType="next"
                value={draft.name}
              />
              <Text style={styles.inputLabel}>Logo (opcional)</Text>
              <View style={styles.logoModeSelector}>
                <OptionSelector
                  accessibilityLabel="Origen del logo"
                  onSelect={setLogoMode}
                  options={[{ value: "url", label: "URL o ruta" }, { value: "library", label: "Biblioteca" }]}
                  selectedValue={logoMode}
                />
              </View>
              {logoMode === "url" ? (
                <AppTextInput
                  accessibilityLabel="URL del logo"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onChangeText={(logo) => setDraft((current) => ({ ...current, logo: logo || null }))}
                  placeholder="https://… o ruta del ERP"
                  value={draft.logo ?? ""}
                />
              ) : null}
              {logoMode === "library" ? (
                <View style={styles.assetGrid}>
                  {isLoadingAssets ? <Text style={styles.helperText}>Cargando logos…</Text> : null}
                  {!isLoadingAssets && assets.length === 0 ? <Text style={styles.helperText}>No hay logos disponibles en la biblioteca local.</Text> : null}
                  {assets.map((asset) => {
                    const uri = logoUri(asset.path)
                    const selected = draft.logo === asset.path
                    return (
                      <Pressable
                        accessibilityLabel={`Usar logo ${asset.name}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={asset.path}
                        onPress={() => setDraft((current) => ({ ...current, logo: asset.path }))}
                        style={[styles.assetOption, selected && styles.assetOptionSelected]}
                      >
                        {uri ? <Image resizeMode="contain" source={{ uri }} style={styles.assetImage} /> : null}
                        <Text numberOfLines={1} style={styles.assetName}>{asset.name}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              ) : null}
              <View style={styles.logoActions}>
                <AppButton disabled={!isConnected || !permissions?.edit || isUploading || isWorking} onPress={() => void pickLogo()} variant="secondary">
                  <Text style={styles.secondaryButtonLabel}>{isUploading ? "Subiendo…" : "Subir imagen"}</Text>
                </AppButton>
                {draft.logo ? (
                  <AppButton disabled={isWorking || isUploading} onPress={() => setDraft((current) => ({ ...current, logo: null }))} variant="secondary">
                    <Text style={styles.secondaryButtonLabel}>Quitar logo</Text>
                  </AppButton>
                ) : null}
              </View>
              <Text style={styles.helperText}>Puedes usar una URL, elegir un logo de la biblioteca o subir una imagen con conexión.</Text>
              {formError ? <Text style={styles.errorMessage}>{formError}</Text> : null}
      </AppFormSheet>

      <ConfirmActionDialog
        open={pendingAction !== null}
        title={`${confirmationActionLabel} marca`}
        description={confirmationDescription}
        confirmLabel={isWorking ? "Procesando…" : confirmationActionLabel}
        confirmVariant={pendingAction?.action === "delete" ? "danger" : "primary"}
        errorMessage={confirmationError}
        isLoading={isWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmAction()}
      />
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { gap: 14, paddingHorizontal: 20 },
    connectionBanner: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 12, flexDirection: "row", gap: 9, padding: 12 },
    connectionDot: { backgroundColor: colors.muted, borderRadius: 5, height: 9, width: 9 },
    connectionText: { color: colors.muted, flex: 1, fontSize: 11, lineHeight: 16 },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    successMessage: { color: colors.accentInk, fontSize: 12, lineHeight: 18 },
    brandList: { gap: 12 },
    brandCard: { borderRadius: 16, overflow: "hidden", padding: 0 },
    brandCardContent: { gap: 12, padding: 12 },
    brandHeading: { alignItems: "center", flexDirection: "row", gap: 11 },
    logoPanel: { alignItems: "center", backgroundColor: colors.accentSurface, height: 160, justifyContent: "center", overflow: "hidden", width: "100%" },
    logoImage: { height: "100%", width: "100%" },
    logoInitial: { color: colors.accentInk, fontSize: 64, fontWeight: "700" },
    brandCopy: { flex: 1, gap: 4 },
    brandName: { color: colors.text, fontSize: 15, fontWeight: "700" },
    brandProducts: { color: colors.muted, fontSize: 11 },
    statusBadge: { borderRadius: 999, fontSize: 10, fontWeight: "700", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    activeBadge: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    inactiveBadge: { backgroundColor: colors.surfaceRaised, color: colors.muted },
    pendingLabel: { color: colors.muted, fontSize: 11 },
    emptyCard: { alignItems: "center", gap: 8, padding: 24 },
    emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    emptyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
    inputLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", marginBottom: 7, marginTop: 14 },
    logoModeSelector: { marginBottom: 10 },
    helperText: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 8 },
    assetGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
    assetOption: { alignItems: "center", backgroundColor: colors.background, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, gap: 6, padding: 8, width: 92 },
    assetOptionSelected: { borderColor: colors.accent, borderWidth: 2 },
    assetImage: { height: 56, width: 72 },
    assetName: { color: colors.muted, fontSize: 9, width: "100%" },
    logoActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  })
}