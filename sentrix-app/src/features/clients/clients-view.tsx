import { SymbolView } from "expo-symbols"
import { useState, type ComponentProps } from "react"
import {
  StyleSheet,
  Text,
  View,
} from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppFab } from "../../components/app-fab"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { useAppToast } from "../../components/app-toast"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppTextInput } from "../../components/app-text-input"
import { SkeletonList } from "../../components/skeleton-loader"
import { ScreenHeader } from "../../components/screen-header"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileClient, MobileClientInput } from "../../types/mobile"
import { executeClientAction, getClientActionConfirmation, type PendingClientAction } from "./client-action-confirmation"

type ClientFormValues = {
  firstName: string
  lastName: string
  ci: string
  phone: string
  address: string
}

function emptyForm(): ClientFormValues {
  return { firstName: "", lastName: "", ci: "", phone: "", address: "" }
}

export function ClientsView({
  clients,
  searchText,
  search,
  onSearchTextChange,
  onClearSearch,
  onSearch,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
  onSave,
  onToggleActive,
  onDelete,
}: {
  clients: MobileClient[]
  searchText: string
  search: string
  onSearchTextChange: (value: string) => void
  onClearSearch: () => void
  onSearch: () => void
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onRefresh: () => void
  onSave: (clientId: string | null, input: MobileClientInput) => Promise<MobileClient>
  onToggleActive: (clientId: string, active: boolean) => Promise<MobileClient>
  onDelete: (clientId: string) => Promise<void>
}) {
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<MobileClient | null>(null)
  const [draft, setDraft] = useState<ClientFormValues>(emptyForm)
  const [pendingAction, setPendingAction] = useState<PendingClientAction | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  function openForm(client: MobileClient | null) {
    setEditingClient(client)
    setDraft(client ? {
      firstName: client.firstName,
      lastName: client.lastName,
      ci: client.ci ?? "",
      phone: client.phone ?? "",
      address: client.address ?? "",
    } : emptyForm())
    setFormError(null)
    setIsFormOpen(true)
  }

  async function save() {
    if (!draft.firstName.trim() || !draft.lastName.trim()) {
      setFormError("El nombre y el apellido son obligatorios.")
      return
    }

    setIsWorking(true)
    setFormError(null)
    try {
      await onSave(editingClient?.id ?? null, {
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        ci: draft.ci.trim() || null,
        phone: draft.phone.trim() || null,
        address: draft.address.trim() || null,
      })
      setIsFormOpen(false)
      showToast(editingClient ? "Cliente actualizado." : "Cliente creado.", "success")
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar el cliente.")
    } finally {
      setIsWorking(false)
    }
  }

  function requestToggleActive(client: MobileClient) {
    setConfirmationError(null)
    setPendingAction({ type: "toggle", client, active: !client.active })
  }

  function requestDelete(client: MobileClient) {
    setConfirmationError(null)
    setPendingAction({ type: "delete", client })
  }

  async function confirmPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    try {
      await executeClientAction(pendingAction, { onDelete, onToggleActive })
      showToast(
        pendingAction.type === "delete"
          ? "Cliente eliminado."
          : pendingAction.active ? "Cliente activado." : "Cliente desactivado.",
        "success",
      )
      setPendingAction(null)
    } catch (actionError) {
      setConfirmationError(
        actionError instanceof Error ? actionError.message : "No se pudo completar la acción.",
      )
    } finally {
      setIsWorking(false)
    }
  }

  const actionConfirmation = getClientActionConfirmation(pendingAction, isWorking)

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
        <ScreenHeader title="Clientes" subtitle="Administra contactos, compras y crédito." />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}
        <AppSearchInput
          accessibilityLabel="Buscar clientes"
          containerStyle={styles.searchInput}
          onChangeText={onSearchTextChange}
          onClear={onClearSearch}
          onSubmitEditing={onSearch}
          placeholder="Nombre, CI, teléfono o dirección"
          returnKeyType="search"
          value={searchText}
        />
        {isLoading && clients.length === 0 ? <SkeletonList count={3} /> : null}
        {!isLoading && !error && clients.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{search ? "Sin resultados" : "Aún no hay clientes"}</Text>
            <Text style={styles.emptyMessage}>
              {search ? "Prueba con otro nombre, CI, teléfono o dirección." : "Los clientes que registres aparecerán aquí."}
            </Text>
          </View>
        ) : null}
        <AppScrollRevealGroup style={styles.clientList}>
          {clients.map((client, index) => (
            <AppScrollRevealItem index={index} key={client.id}>
              <AppListCard style={styles.clientCard}>
              <View style={styles.clientHeading}>
                <View style={styles.clientTitleGroup}>
                  <Text style={styles.clientName}>{client.firstName} {client.lastName}</Text>
                </View>
                <Text style={[styles.statusBadge, client.active ? styles.activeBadge : styles.inactiveBadge]}>
                  {client.active ? "Activo" : "Inactivo"}
                </Text>
              </View>
              {client.ci || client.phone || client.address ? (
                <View style={styles.clientDetailsRow}>
                  {client.ci ? (
                    <ClientDetail
                      iconName={{ ios: "person.text.rectangle", android: "badge", web: "badge" }}
                      label="CI"
                      styles={styles}
                      tintColor={colors.muted}
                      value={client.ci}
                    />
                  ) : null}
                  {client.phone ? (
                    <ClientDetail
                      iconName={{ ios: "phone", android: "call", web: "call" }}
                      label="Teléfono"
                      styles={styles}
                      tintColor={colors.muted}
                      value={client.phone}
                    />
                  ) : null}
                  {client.address ? (
                    <ClientDetail
                      iconName={{ ios: "mappin.and.ellipse", android: "location_on", web: "location_on" }}
                      label="Dirección"
                      styles={styles}
                      tintColor={colors.muted}
                      value={client.address}
                    />
                  ) : null}
                </View>
              ) : null}
              <View style={styles.metricsRow}>
                <Metric label="Compras" value={formatCurrency(client.totalPurchases)} styles={styles} />
                <Metric label="Deuda" value={formatCurrency(client.creditBalance)} styles={styles} />
              </View>
              <AppRecordActions
                actions={[
                  {
                    type: "edit",
                    accessibilityLabel: `Editar cliente ${client.firstName} ${client.lastName}`,
                    disabled: isWorking,
                    onPress: () => openForm(client),
                  },
                  {
                    type: "toggle",
                    active: client.active,
                    accessibilityLabel: `${client.active ? "Desactivar" : "Activar"} cliente ${client.firstName} ${client.lastName}`,
                    disabled: isWorking,
                    onPress: () => requestToggleActive(client),
                  },
                  {
                    type: "delete",
                    accessibilityLabel: `Eliminar cliente ${client.firstName} ${client.lastName}`,
                    disabled: isWorking,
                    onPress: () => requestDelete(client),
                  },
                ]}
                style={styles.actionsRow}
              />
              </AppListCard>
            </AppScrollRevealItem>
          ))}
        </AppScrollRevealGroup>
      </AppScrollRevealScrollView>

      <AppFab accessibilityLabel="Nuevo cliente" onPress={() => openForm(null)} />

      <AppFormSheet
        closeDisabled={isWorking}
        footer={(
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void save()}
            submitting={isWorking}
            submitLabel="Guardar cliente"
          />
        )}
        onClose={() => setIsFormOpen(false)}
        subtitle="Los campos marcados como obligatorios deben completarse."
        title={editingClient ? "Editar cliente" : "Nuevo cliente"}
        visible={isFormOpen}
      >
        <Text style={styles.inputLabel}>Nombre *</Text>
        <AppTextInput
          accessibilityLabel="Nombre del cliente"
          autoCapitalize="words"
          onChangeText={(firstName) => setDraft((current) => ({ ...current, firstName }))}
          placeholder="Nombre"
          value={draft.firstName}
        />
        <Text style={styles.inputLabel}>Apellido *</Text>
        <AppTextInput
          accessibilityLabel="Apellido del cliente"
          autoCapitalize="words"
          onChangeText={(lastName) => setDraft((current) => ({ ...current, lastName }))}
          placeholder="Apellido"
          value={draft.lastName}
        />
        <Text style={styles.inputLabel}>CI</Text>
        <AppTextInput
          accessibilityLabel="CI del cliente"
          onChangeText={(ci) => setDraft((current) => ({ ...current, ci }))}
          placeholder="Documento de identidad"
          value={draft.ci}
        />
        <Text style={styles.inputLabel}>Teléfono</Text>
        <AppTextInput
          accessibilityLabel="Teléfono del cliente"
          keyboardType="phone-pad"
          onChangeText={(phone) => setDraft((current) => ({ ...current, phone }))}
          placeholder="Teléfono"
          value={draft.phone}
        />
        <Text style={styles.inputLabel}>Dirección</Text>
        <AppTextInput
          accessibilityLabel="Dirección del cliente"
          multiline
          onChangeText={(address) => setDraft((current) => ({ ...current, address }))}
          placeholder="Dirección"
          style={styles.addressInput}
          value={draft.address}
        />
        {formError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{formError}</Text> : null}
      </AppFormSheet>

      <ConfirmActionDialog
        open={pendingAction !== null}
        title={actionConfirmation?.title ?? "Confirmar acción"}
        description={actionConfirmation?.description ?? ""}
        confirmLabel={actionConfirmation?.confirmLabel ?? "Confirmar"}
        confirmVariant={actionConfirmation?.confirmVariant}
        errorMessage={confirmationError}
        isLoading={isWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmPendingAction()}
      />
    </SafeAreaView>
  )
}

function Metric({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.metricValue}>{value}</Text>
    </View>
  )
}

function ClientDetail({
  iconName,
  label,
  styles,
  tintColor,
  value,
}: {
  iconName: ComponentProps<typeof SymbolView>["name"]
  label: string
  styles: ReturnType<typeof createStyles>
  tintColor: string
  value: string
}) {
  return (
    <View accessibilityLabel={`${label}: ${value}`} accessible style={styles.clientDetailItem}>
      <SymbolView name={iconName} size={14} tintColor={tintColor} />
      <Text style={styles.clientDetail}>{value}</Text>
    </View>
  )
}

function formatCurrency(value: number | string) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return "—"
  return new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB" }).format(amount)
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    content: { flexGrow: 1 },
    searchInput: { marginBottom: 16 },
    emptyCard: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, padding: 22 },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
    emptyMessage: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8, textAlign: "center" },
    clientList: { gap: 12 },
    clientCard: { gap: 8, padding: 14 },
    clientHeading: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    clientTitleGroup: { flex: 1, gap: 4 },
    clientName: { color: colors.text, fontSize: 16, fontWeight: "700" },
    clientDetailsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    clientDetailItem: { alignItems: "center", flexDirection: "row", gap: 4, maxWidth: "100%", minWidth: 0 },
    clientDetail: { color: colors.muted, flexShrink: 1, fontSize: 12, lineHeight: 18, minWidth: 0 },
    statusBadge: { borderRadius: 999, fontSize: 10, fontWeight: "700", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    activeBadge: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    inactiveBadge: { backgroundColor: colors.surfaceRaised, color: colors.muted },
    metricsRow: { backgroundColor: colors.background, borderRadius: 12, flexDirection: "row", marginTop: 4, padding: 10 },
    metric: { flex: 1, gap: 5, minWidth: 0 },
    metricLabel: { color: colors.muted, fontSize: 9 },
    metricValue: { color: colors.text, fontSize: 11, fontWeight: "600" },
    actionsRow: { marginTop: 4 },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18, marginBottom: 12 },
    inputLabel: { color: colors.text, fontSize: 12, fontWeight: "600", marginBottom: 7, marginTop: 12 },
    addressInput: { minHeight: 84, paddingTop: 12, textAlignVertical: "top" },
  })
}