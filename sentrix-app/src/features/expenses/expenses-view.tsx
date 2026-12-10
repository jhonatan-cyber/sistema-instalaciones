import { useMemo, useState } from "react"
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { DateTimePicker } from "@expo/ui/community/datetime-picker"
import { AppButton } from "../../components/app-button"
import { AppFab } from "../../components/app-fab"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppIconButton } from "../../components/app-icon-button"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppSearchInput } from "../../components/app-search-input"
import { AppSelect } from "../../components/app-select"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { ScreenHeader } from "../../components/screen-header"
import { SkeletonList } from "../../components/skeleton-loader"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { OfflineOperationStatus } from "../../lib/offline/operation-sync"
import type { MobileBranch, MobileExpense, MobileExpenseInput } from "../../types/mobile"
import { CashDateRangeSelector } from "../cash/cash-date-range-selector"
import {
  buildExpenseDateTime,
  calculateExpenseStats,
  formatExpenseDate,
  getExpenseCategoryOptions,
  getExpenseDateFields,
  parseExpenseAmount,
} from "./expense-view-model"

export type QueuedExpense = {
  expense: MobileExpense
  status: OfflineOperationStatus
  lastError: string | null
}

type ExpenseRow = {
  expense: MobileExpense
  syncStatus?: OfflineOperationStatus
  syncError?: string | null
}

type ExpenseSaveResult = { expense: MobileExpense; queued: boolean }

export function ExpensesView({
  expenses,
  queuedExpenses,
  branches,
  branchId,
  categories,
  searchText,
  categoryFilter,
  expenseStartDate,
  expenseEndDate,
  isAdministrator,
  isConnected,
  isLoading,
  isRefreshing,
  error,
  branchError,
  onRefresh,
  onSearchTextChange,
  onCategoryFilterChange,
  onExpenseDateRangeChange,
  onSelectBranch,
  onSave,
  onDelete,
}: {
  expenses: MobileExpense[]
  queuedExpenses: QueuedExpense[]
  branches: MobileBranch[]
  branchId: string | null
  categories: string[]
  searchText: string
  categoryFilter: string
  expenseStartDate: string | null
  expenseEndDate: string | null
  isAdministrator: boolean
  isConnected: boolean
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  branchError: string | null
  onRefresh: () => void
  onSearchTextChange: (value: string) => void
  onCategoryFilterChange: (value: string) => void
  onExpenseDateRangeChange: (startDate: string | null, endDate: string | null) => void
  onSelectBranch: (branchId: string) => void
  onSave: (expenseId: string | null, input: MobileExpenseInput) => Promise<ExpenseSaveResult>
  onDelete: (expenseId: string) => Promise<void>
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { showToast } = useAppToast()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<MobileExpense | null>(null)
  const [draft, setDraft] = useState<ExpenseDraft>(() => createEmptyDraft())
  const [activePicker, setActivePicker] = useState<"date" | "time" | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [detailsRow, setDetailsRow] = useState<ExpenseRow | null>(null)
  const [expenseToDelete, setExpenseToDelete] = useState<MobileExpense | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const activeBranches = useMemo(
    () => branches.filter((branch) => branch.active !== false),
    [branches],
  )
  const categoryOptions = useMemo(
    () => getExpenseCategoryOptions(categories, editingExpense?.category),
    [categories, editingExpense?.category],
  )
  const stats = useMemo(() => calculateExpenseStats(expenses), [expenses])
  const rows = useMemo<ExpenseRow[]>(() => [
    ...queuedExpenses.map(({ expense, status, lastError }) => ({ expense, syncStatus: status, syncError: lastError })),
    ...expenses.map((expense) => ({ expense })),
  ].sort((left, right) => new Date(right.expense.date).getTime() - new Date(left.expense.date).getTime()), [expenses, queuedExpenses])

  function openForm(expense: MobileExpense | null = null) {
    const dateTime = getExpenseDateFields(expense?.date)
    setEditingExpense(expense)
    setActivePicker(null)
    setDraft({
      date: dateTime.date,
      time: dateTime.time,
      description: expense?.description ?? "",
      amount: expense ? String(expense.amount) : "",
      category: expense?.category ?? "",
      branchId: expense?.branchId ?? (branchId && branchId !== "all" ? branchId : activeBranches[0]?.id ?? ""),
      notes: expense?.notes ?? "",
    })
    setFormError(null)
    setDetailsRow(null)
    setIsFormOpen(true)
  }

  async function saveExpense() {
    const date = buildExpenseDateTime(draft.date, draft.time)
    const amount = parseExpenseAmount(draft.amount)
    const description = draft.description.trim()
    const category = draft.category.trim()
    const selectedBranchId = isAdministrator
      ? draft.branchId
      : draft.branchId || activeBranches[0]?.id || ""

    if (!date) {
      setFormError("Ingresa una fecha válida (AAAA-MM-DD) y una hora válida (HH:MM).")
      return
    }
    if (description.length < 3) {
      setFormError("La descripción debe tener al menos 3 caracteres.")
      return
    }
    if (amount === null) {
      setFormError("El monto debe ser un número mayor a cero.")
      return
    }
    if (category.length < 2) {
      setFormError("Selecciona una categoría.")
      return
    }
    if (!selectedBranchId || (isAdministrator && !activeBranches.some((branch) => branch.id === selectedBranchId))) {
      setFormError("Selecciona una sucursal autorizada.")
      return
    }

    setIsSaving(true)
    setFormError(null)
    try {
      const result = await onSave(editingExpense?.id ?? null, {
        branchId: selectedBranchId,
        date,
        description,
        amount,
        category,
        notes: draft.notes.trim() || null,
      })
      setIsFormOpen(false)
      showToast(
        result.queued
          ? "Gasto guardado; se sincronizará cuando vuelva la conexión."
          : editingExpense ? "Gasto actualizado." : "Gasto registrado.",
        "success",
      )
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar el gasto.")
    } finally {
      setIsSaving(false)
    }
  }

  async function confirmDelete() {
    if (!expenseToDelete) return
    setIsDeleting(true)
    setDeleteError(null)
    try {
      await onDelete(expenseToDelete.id)
      setExpenseToDelete(null)
      showToast("Gasto eliminado.", "success")
    } catch (actionError) {
      setDeleteError(actionError instanceof Error ? actionError.message : "No se pudo eliminar el gasto.")
    } finally {
      setIsDeleting(false)
    }
  }

  const categoryFilterOptions = [
    { value: "all", label: "Todas las categorías" },
    ...getExpenseCategoryOptions(categories).map((category) => ({ value: category, label: category })),
  ]
  const branchOptions = [
    ...(isAdministrator ? [{ value: "all", label: "Todas las sucursales" }] : []),
    ...activeBranches.map((branch) => ({ value: branch.id, label: branch.name })),
  ]

  function renderExpense({ item }: { item: ExpenseRow }) {
    const expense = item.expense
    const branchName = expense.branchName ?? expense.branch?.name ?? branches.find((branch) => branch.id === expense.branchId)?.name

    return (
      <AppListCard style={styles.expenseCard}>
        <View style={styles.expenseHeading}>
          <View style={styles.expenseCopy}>
            <Pressable
              accessibilityHint="Abre los detalles del gasto."
              accessibilityRole="button"
              onPress={() => setDetailsRow(item)}
              style={styles.expenseTitleButton}
            >
              <Text numberOfLines={2} style={styles.expenseDescription}>{expense.description}</Text>
            </Pressable>
            <Text style={styles.expenseDate}>{formatExpenseDate(expense.date)}</Text>
          </View>
          {item.syncStatus ? (
            <Text style={[styles.syncBadge, getSyncStatusStyle(item.syncStatus, styles)]}>
              {getSyncStatusLabel(item.syncStatus)}
            </Text>
          ) : null}
        </View>
        <View style={styles.expenseMeta}>
          <Text numberOfLines={1} style={styles.categoryBadge}>{expense.category}</Text>
          <Text numberOfLines={1} style={styles.amount}>{formatCurrency(expense.amount)}</Text>
        </View>
        {branchName ? <Text style={styles.branchName}>{branchName}</Text> : null}
        {expense.notes ? <Text numberOfLines={2} style={styles.expenseNotes}>{expense.notes}</Text> : null}
        {item.syncError ? <Text style={styles.syncError}>{item.syncError}</Text> : null}
        <View style={styles.expenseActions}>
          <AppIconButton
            accessibilityLabel={`Ver detalles del gasto ${expense.description}`}
            iconName={{ ios: "eye", android: "visibility", web: "visibility" }}
            onPress={() => setDetailsRow(item)}
            tone="purple"
          />
          {!item.syncStatus ? (
            <AppRecordActions
              actions={[
                {
                  type: "edit",
                  accessibilityLabel: `Editar gasto ${expense.description}`,
                  onPress: () => openForm(expense),
                },
                {
                  type: "delete",
                  accessibilityLabel: `Eliminar gasto ${expense.description}`,
                  onPress: () => {
                    setDeleteError(null)
                    setExpenseToDelete(expense)
                  },
                },
              ]}
            />
          ) : null}
        </View>
      </AppListCard>
    )
  }

  const header = (
    <View style={styles.headerContent}>
      <ScreenHeader title="Gastos" subtitle="Consulta y administra los gastos registrados por sucursal." />
      {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}
      {isAdministrator && branchError ? <Text style={styles.warningMessage}>{branchError}</Text> : null}
      {!isConnected ? (
        <View style={styles.offlineNotice}>
          <Text style={styles.offlineNoticeText}>Sin conexión: los nuevos gastos se guardarán para sincronizarse después.</Text>
        </View>
      ) : null}
      <View style={styles.summaryGrid}>
        <SummaryMetric label="Total gastos" value={String(stats.count)} styles={styles} />
        <SummaryMetric label="Monto total" value={formatCurrency(stats.totalAmount)} styles={styles} />
      </View>
      <AppSearchInput
        accessibilityLabel="Buscar gastos"
        containerStyle={styles.searchInput}
        onChangeText={onSearchTextChange}
        onClear={() => onSearchTextChange("")}
        onSubmitEditing={() => onSearchTextChange(searchText.trim())}
        placeholder="Descripción, categoría o notas"
        returnKeyType="search"
        value={searchText}
      />
      <View style={styles.filters}>
        {branchOptions.length > 1 ? (
          <AppSelect
            accessibilityLabel="Filtrar gastos por sucursal"
            centered
            labelAtStart
            label="Sucursal"
            onSelect={onSelectBranch}
            options={branchOptions}
            selectedValue={branchId}
          />
        ) : null}
        <AppSelect
          accessibilityLabel="Filtrar gastos por categoría"
          centered
          labelAtStart
          label="Categoría"
          onSelect={onCategoryFilterChange}
          options={categoryFilterOptions}
          selectedValue={categoryFilter}
        />
        <CashDateRangeSelector
          centered
          labelAtStart
          startDate={expenseStartDate}
          endDate={expenseEndDate}
          onChange={onExpenseDateRangeChange}
        />
      </View>
    </View>
  )

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <FlatList
        contentContainerStyle={[styles.listContent, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        data={rows}
        initialNumToRender={8}
        ItemSeparatorComponent={() => <View style={styles.listSeparator} />}
        keyExtractor={(item) => item.expense.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={isLoading
          ? <SkeletonList count={3} />
          : error ? undefined : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>{searchText || categoryFilter !== "all" || expenseStartDate || expenseEndDate ? "Sin resultados" : "Aún no hay gastos"}</Text>
              <Text style={styles.emptyMessage}>
                {searchText || categoryFilter !== "all" || expenseStartDate || expenseEndDate
                  ? "Prueba cambiando la búsqueda o los filtros."
                  : "Los gastos registrados aparecerán aquí."}
              </Text>
            </View>
          )}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={styles.listHeader}
        maxToRenderPerBatch={6}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        renderItem={renderExpense}
        showsVerticalScrollIndicator={false}
        windowSize={5}
      />
      <AppFab
        accessibilityLabel="Registrar gasto"
        onPress={() => openForm()}
      />

      <AppFormSheet
        closeDisabled={isSaving}
        footer={(
          <AppFormActions
            cancelDisabled={isSaving}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void saveExpense()}
            submitLabel={editingExpense ? "Guardar cambios" : "Registrar gasto"}
            submitting={isSaving}
          />
        )}
        onClose={() => setIsFormOpen(false)}
        subtitle={editingExpense ? "Actualiza los datos del gasto." : "Registra el monto y los detalles del gasto."}
        title={editingExpense ? "Editar gasto" : "Nuevo gasto"}
        visible={isFormOpen}
      >
        <View style={styles.formFields}>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Fecha *</Text>
            {Platform.OS === "web" ? (
              <AppTextInput
                accessibilityLabel="Fecha del gasto, formato año mes día"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                onChangeText={(date) => setDraft((current) => ({ ...current, date }))}
                placeholder="AAAA-MM-DD"
                value={draft.date}
              />
            ) : (
              <Pressable
                accessibilityLabel={`Seleccionar fecha del gasto, ${draft.date}`}
                accessibilityRole="button"
                accessibilityState={{ expanded: activePicker === "date" }}
                onPress={() => setActivePicker((current) => current === "date" ? null : "date")}
                style={styles.dateTimePickerField}
              >
                <Text style={styles.dateTimePickerValue}>{draft.date}</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Hora *</Text>
            {Platform.OS === "web" ? (
              <AppTextInput
                accessibilityLabel="Hora del gasto, formato hora y minutos"
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                onChangeText={(time) => setDraft((current) => ({ ...current, time }))}
                placeholder="HH:MM"
                value={draft.time}
              />
            ) : (
              <Pressable
                accessibilityLabel={`Seleccionar hora del gasto, ${draft.time}`}
                accessibilityRole="button"
                accessibilityState={{ expanded: activePicker === "time" }}
                onPress={() => setActivePicker((current) => current === "time" ? null : "time")}
                style={styles.dateTimePickerField}
              >
                <Text style={styles.dateTimePickerValue}>{draft.time}</Text>
              </Pressable>
            )}
          </View>
          {activePicker && Platform.OS !== "web" ? (
            <View style={styles.nativePicker}>
              <DateTimePicker
                accentColor={colors.accent}
                display={Platform.OS === "ios" ? "spinner" : undefined}
                is24Hour
                mode={activePicker}
                onDismiss={() => setActivePicker(null)}
                onValueChange={(_, selectedDate) => {
                  setDraft((current) => activePicker === "date"
                    ? { ...current, date: formatExpensePickerDate(selectedDate) }
                    : { ...current, time: formatExpensePickerTime(selectedDate) })
                  if (Platform.OS === "android") setActivePicker(null)
                }}
                presentation={Platform.OS === "android" ? "dialog" : "inline"}
                value={getExpensePickerDate(draft.date, draft.time)}
              />
              {Platform.OS === "ios" ? (
                <Pressable accessibilityRole="button" onPress={() => setActivePicker(null)} style={styles.pickerDone}>
                  <Text style={styles.pickerDoneLabel}>Listo</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {isAdministrator ? (
            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Sucursal *</Text>
              {activeBranches.length ? (
                <AppSelect
                  accessibilityLabel="Seleccionar sucursal del gasto"
                  label="Sucursal"
                  onSelect={(selectedBranchId) => setDraft((current) => ({ ...current, branchId: selectedBranchId }))}
                  options={activeBranches.map((branch) => ({ value: branch.id, label: branch.name }))}
                  selectedValue={draft.branchId || null}
                  showLabel={false}
                />
              ) : <Text style={styles.fieldHint}>No hay sucursales disponibles para registrar el gasto.</Text>}
            </View>
          ) : (
            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Sucursal</Text>
              <Text style={styles.readOnlyField}>{activeBranches.find((branch) => branch.id === draft.branchId)?.name ?? "Sucursal asignada"}</Text>
            </View>
          )}
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Monto *</Text>
            <AppTextInput
              accessibilityLabel="Monto del gasto"
              keyboardType="decimal-pad"
              onChangeText={(amount) => setDraft((current) => ({ ...current, amount }))}
              placeholder="0.00"
              value={draft.amount}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Categoría *</Text>
            <AppSelect
              accessibilityLabel="Seleccionar categoría del gasto"
              label="Categoría"
              onSelect={(category) => setDraft((current) => ({ ...current, category }))}
              options={categoryOptions.map((category) => ({ value: category, label: category }))}
              selectedValue={draft.category || null}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Descripción *</Text>
            <AppTextInput
              accessibilityLabel="Descripción del gasto"
              onChangeText={(description) => setDraft((current) => ({ ...current, description }))}
              placeholder="Describe el gasto"
              value={draft.description}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Notas</Text>
            <AppTextInput
              accessibilityLabel="Notas del gasto"
              multiline
              onChangeText={(notes) => setDraft((current) => ({ ...current, notes }))}
              placeholder="Información adicional (opcional)"
              style={styles.notesInput}
              value={draft.notes}
            />
          </View>
          {formError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{formError}</Text> : null}
        </View>
      </AppFormSheet>

      <AppFormSheet
        footer={(
          <AppButton onPress={() => setDetailsRow(null)} variant="secondary">
            <Text style={styles.secondaryButtonLabel}>Cerrar</Text>
          </AppButton>
        )}
        onClose={() => setDetailsRow(null)}
        subtitle="Información del gasto registrado."
        title="Detalles del gasto"
        visible={Boolean(detailsRow)}
      >
        {detailsRow ? (
          <View style={styles.detailsContent}>
            <Text style={styles.detailsDescription}>{detailsRow.expense.description}</Text>
            <View style={styles.detailsGrid}>
              <DetailField label="Fecha y hora" value={formatExpenseDate(detailsRow.expense.date)} styles={styles} />
              <DetailField label="Monto" value={formatCurrency(detailsRow.expense.amount)} styles={styles} highlight />
              <DetailField label="Categoría" value={detailsRow.expense.category} styles={styles} />
              <DetailField
                label="Responsable"
                value={detailsRow.expense.responsible
                  ? `${detailsRow.expense.responsible.firstName} ${detailsRow.expense.responsible.lastName}`
                  : "No asignado"}
                styles={styles}
              />
              <DetailField
                label="Sucursal"
                value={detailsRow.expense.branchName ?? detailsRow.expense.branch?.name ?? branches.find((branch) => branch.id === detailsRow.expense.branchId)?.name ?? "No especificada"}
                styles={styles}
              />
              {detailsRow.expense.createdAt ? (
                <DetailField label="Registrado" value={formatExpenseDate(detailsRow.expense.createdAt)} styles={styles} />
              ) : null}
            </View>
            {detailsRow.expense.notes ? (
              <DetailField label="Notas" value={detailsRow.expense.notes} styles={styles} />
            ) : null}
            {detailsRow.syncStatus ? (
              <DetailField
                label="Sincronización"
                value={`${getSyncStatusLabel(detailsRow.syncStatus)}${detailsRow.syncError ? ` · ${detailsRow.syncError}` : ""}`}
                styles={styles}
              />
            ) : null}
          </View>
        ) : null}
      </AppFormSheet>

      <ConfirmActionDialog
        confirmLabel="Eliminar gasto"
        confirmVariant="danger"
        description={expenseToDelete
          ? `Se eliminará “${expenseToDelete.description}”. Esta acción no se puede deshacer.`
          : "Esta acción no se puede deshacer."}
        errorMessage={deleteError}
        isLoading={isDeleting}
        onCancel={() => setExpenseToDelete(null)}
        onConfirm={() => void confirmDelete()}
        open={Boolean(expenseToDelete)}
        title="¿Eliminar este gasto?"
      />
    </SafeAreaView>
  )
}

type ExpenseDraft = {
  date: string
  time: string
  description: string
  amount: string
  category: string
  branchId: string
  notes: string
}

function createEmptyDraft(): ExpenseDraft {
  const dateTime = getExpenseDateFields()
  return { ...dateTime, description: "", amount: "", category: "", branchId: "", notes: "" }
}

function getExpensePickerDate(date: string, time: string): Date {
  const [year, month, day] = date.split("-").map(Number)
  const [hour, minute] = time.split(":").map(Number)
  return new Date(year, month - 1, day, hour, minute)
}

function formatExpensePickerDate(value: Date): string {
  const year = String(value.getFullYear()).padStart(4, "0")
  const month = String(value.getMonth() + 1).padStart(2, "0")
  const day = String(value.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function formatExpensePickerTime(value: Date): string {
  const hour = String(value.getHours()).padStart(2, "0")
  const minute = String(value.getMinutes()).padStart(2, "0")
  return `${hour}:${minute}`
}

function SummaryMetric({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.summaryMetric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.metricValue}>{value}</Text>
    </View>
  )
}

function DetailField({
  label,
  value,
  styles,
  highlight = false,
}: {
  label: string
  value: string
  styles: ReturnType<typeof createStyles>
  highlight?: boolean
}) {
  return (
    <View style={styles.detailField}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.detailValue, highlight && styles.amount]}>{value}</Text>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    listContent: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 16 },
    listHeader: { marginBottom: 16 },
    headerContent: { gap: 14 },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    warningMessage: { color: colors.warning, fontSize: 11, lineHeight: 16 },
    offlineNotice: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
    offlineNoticeText: { color: colors.text, fontSize: 11, lineHeight: 16 },
    summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    summaryMetric: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexBasis: "48%", flexGrow: 1, gap: 5, minWidth: 0, paddingHorizontal: 10, paddingVertical: 12 },
    metricLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    metricValue: { color: colors.text, fontSize: 13, fontWeight: "700" },
    searchInput: { marginBottom: 0 },
    filters: { gap: 10 },
    expenseCard: { gap: 10, padding: 14 },
    expenseHeading: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    expenseCopy: { flex: 1, gap: 5, minWidth: 0 },
    expenseTitleButton: { alignSelf: "flex-start", maxWidth: "100%" },
    expenseDescription: { color: colors.text, fontSize: 14, fontWeight: "700", lineHeight: 19 },
    expenseDate: { color: colors.muted, fontSize: 10 },
    syncBadge: { borderRadius: 9999, flexShrink: 0, fontSize: 9, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 5 },
    syncPending: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    syncSyncing: { backgroundColor: colors.surfaceRaised, color: colors.info },
    syncConflict: { backgroundColor: colors.surfaceRaised, color: colors.warning },
    syncRejected: { backgroundColor: colors.surfaceRaised, color: colors.danger },
    syncSynced: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    expenseMeta: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    categoryBadge: { backgroundColor: colors.surfaceRaised, borderRadius: 9999, color: colors.muted, flexShrink: 1, fontSize: 10, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 6 },
    amount: { color: colors.danger, fontSize: 15, fontWeight: "800" },
    branchName: { color: colors.muted, fontSize: 10 },
    expenseNotes: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, color: colors.muted, fontSize: 11, lineHeight: 16, paddingTop: 8 },
    syncError: { color: colors.danger, fontSize: 10, lineHeight: 15 },
    expenseActions: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "flex-start", paddingTop: 8 },
    listSeparator: { height: 10 },
    emptyCard: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 6, marginTop: 6, padding: 20 },
    emptyTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    emptyMessage: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: "center" },
    formFields: { gap: 14 },
    formField: { gap: 7 },
    fieldLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    fieldHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    readOnlyField: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, color: colors.text, fontSize: 13, minHeight: 50, overflow: "hidden", paddingHorizontal: 14, paddingVertical: 15 },
    dateTimePickerField: { alignItems: "flex-start", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, justifyContent: "center", minHeight: 50, paddingHorizontal: 14, paddingVertical: 14 },
    dateTimePickerValue: { color: colors.text, fontSize: 14 },
    nativePicker: { gap: 8, paddingVertical: 6 },
    pickerDone: { alignSelf: "flex-end", justifyContent: "center", minHeight: 42, paddingHorizontal: 12 },
    pickerDoneLabel: { color: colors.accentInk, fontSize: 13, fontWeight: "600" },
    notesInput: { minHeight: 88, paddingTop: 13, textAlignVertical: "top" },
    detailsContent: { gap: 16 },
    detailsDescription: { backgroundColor: colors.surfaceRaised, borderRadius: 12, color: colors.text, fontSize: 15, fontWeight: "700", lineHeight: 21, padding: 13 },
    detailsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
    detailField: { flexBasis: "45%", flexGrow: 1, gap: 5, minWidth: 120 },
    detailValue: { color: colors.text, fontSize: 12, lineHeight: 17 },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
  })
}

function formatCurrency(value: number | string): string {
  const amount = Number(value)
  return new Intl.NumberFormat("es-BO", { currency: "BOB", maximumFractionDigits: 2, style: "currency" }).format(
    Number.isFinite(amount) ? amount : 0,
  )
}

function getSyncStatusLabel(status: OfflineOperationStatus): string {
  switch (status) {
    case "pending": return "Pendiente de sincronizar"
    case "syncing": return "Sincronizando"
    case "conflict": return "Requiere revisión"
    case "rejected": return "No sincronizado"
    case "synced": return "Sincronizado"
  }
}

function getSyncStatusStyle(status: OfflineOperationStatus, styles: ReturnType<typeof createStyles>) {
  switch (status) {
    case "pending": return styles.syncPending
    case "syncing": return styles.syncSyncing
    case "conflict": return styles.syncConflict
    case "rejected": return styles.syncRejected
    case "synced": return styles.syncSynced
  }
}