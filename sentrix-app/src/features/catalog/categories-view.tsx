import { useMemo, useState } from "react"
import { Link, type Href } from "expo-router"
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppChevron } from "../../components/app-chevron"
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
import { ScreenHeader } from "../../components/screen-header"
import { ScreenMessage } from "../../components/screen-message"
import { SkeletonList } from "../../components/skeleton-loader"
import { getCategoryViewItems } from "./category-view-model"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type {
  MobileCategory,
  MobileCategoryDeleteResult,
  MobileCategoryInput,
  MobileCategorySummary,
} from "../../types/mobile"

type CategoryTarget = { category: MobileCategorySummary; isSubcategory: boolean }
type CategoryForm = { name: string; description: string }
type PendingAction = CategoryTarget & { action: "delete" | "toggle" }

function emptyForm(): CategoryForm {
  return { name: "", description: "" }
}

export function CategoriesView({
  categories,
  parentCategory,
  isSubcategoryView = false,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
  onSave,
  onToggleActive,
  onDelete,
}: {
  categories: MobileCategory[]
  parentCategory?: MobileCategory | null
  isSubcategoryView?: boolean
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onRefresh: () => void
  onSave: (categoryId: string | null, input: MobileCategoryInput, isSubcategory: boolean) => Promise<void>
  onToggleActive: (categoryId: string, active: boolean, isSubcategory: boolean) => Promise<void>
  onDelete: (categoryId: string, isSubcategory: boolean) => Promise<MobileCategoryDeleteResult>
}) {
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [searchText, setSearchText] = useState("")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editing, setEditing] = useState<CategoryTarget | null>(null)
  const [draft, setDraft] = useState<CategoryForm>(emptyForm)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const query = searchText.trim().toLocaleLowerCase()
  const filteredCategories = useMemo(
    () => getCategoryViewItems(categories, parentCategory, isSubcategoryView, query),
    [categories, isSubcategoryView, parentCategory, query],
  )

  function openForm(target: CategoryTarget | null) {
    setEditing(target)
    setDraft(target ? {
      name: target.category.name,
      description: target.category.description ?? "",
    } : emptyForm())
    setFormError(null)
    setIsFormOpen(true)
  }

  async function save() {
    const name = draft.name.trim()
    if (name.length < 2) {
      setFormError("El nombre debe tener al menos 2 caracteres.")
      return
    }

    setIsWorking(true)
    setFormError(null)
    try {
      const isSubcategory = isSubcategoryView
      await onSave(editing?.category.id ?? null, {
        name,
        description: draft.description.trim() || null,
        parentId: isSubcategory ? parentCategory?.id ?? null : null,
      }, isSubcategory)
      setIsFormOpen(false)
      showToast(
        editing
          ? `${isSubcategory ? "Subcategoría" : "Categoría"} actualizada.`
          : `${isSubcategory ? "Subcategoría" : "Categoría"} creada.`,
        "success",
      )
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar la categoría.")
    } finally {
      setIsWorking(false)
    }
  }

  function toggleActive(target: CategoryTarget) {
    setActionError(null)
    setPendingAction({ ...target, action: "toggle" })
  }

  async function confirmAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction.action === "delete") {
        const result = await onDelete(pendingAction.category.id, pendingAction.isSubcategory)
        showToast(result.message, "success")
      } else {
        await onToggleActive(pendingAction.category.id, !pendingAction.category.active, pendingAction.isSubcategory)
        showToast(pendingAction.category.active
          ? `${pendingAction.isSubcategory ? "Subcategoría" : "Categoría"} desactivada. Los productos vinculados también se desactivaron según las reglas del servidor.`
          : `${pendingAction.isSubcategory ? "Subcategoría" : "Categoría"} activada.`, "success")
      }
      setPendingAction(null)
    } catch (actionFailure) {
      setActionError(actionFailure instanceof Error ? actionFailure.message : "No se pudo completar la acción.")
    } finally {
      setIsWorking(false)
    }
  }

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
        <ScreenHeader
          title={isSubcategoryView ? "Subcategorías" : "Categorías"}
          subtitle={isSubcategoryView
            ? parentCategory
              ? `Categoría: ${parentCategory.name}. Administra sus subcategorías.`
              : "Administra las subcategorías de la categoría seleccionada."
            : "Organiza el catálogo y administra sus categorías."}
        />
        {error ? (
          <ScreenMessage
            title={isSubcategoryView ? "No se pudieron cargar las subcategorías" : "No se pudieron cargar las categorías"}
            message={error}
            actionLabel="Reintentar"
            onAction={onRefresh}
          />
        ) : null}
        {isSubcategoryView && !isLoading && !error && !parentCategory ? (
          <ScreenMessage title="Categoría no encontrada" message="No se encontró la categoría seleccionada." />
        ) : null}
        {isSubcategoryView ? (
          <Link href="/categories" asChild>
            <AppButton style={styles.createButton}>
              <View style={styles.backButtonContent}>
                <AppChevron direction="left" size={16} tintColor={colors.accentText} />
                <Text style={styles.primaryButtonLabel}>Categorías</Text>
              </View>
            </AppButton>
          </Link>
        ) : null}
        <AppSearchInput
          accessibilityLabel={isSubcategoryView ? "Buscar subcategorías" : "Buscar categorías"}
          containerStyle={styles.searchInput}
          onChangeText={setSearchText}
          onClear={() => setSearchText("")}
          placeholder="Nombre o descripción"
          returnKeyType="search"
          value={searchText}
        />
        {isLoading && (isSubcategoryView ? !parentCategory : categories.length === 0) ? <SkeletonList count={3} /> : null}
        {!isLoading && !error && (!isSubcategoryView || parentCategory) && filteredCategories.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {query ? "Sin resultados" : isSubcategoryView ? "Aún no hay subcategorías" : "Aún no hay categorías"}
            </Text>
            <Text style={styles.emptyMessage}>
              {query
                ? "Prueba con otro nombre o descripción."
                : isSubcategoryView
                  ? "Las subcategorías que registres aparecerán aquí."
                  : "Las categorías que registres aparecerán aquí."}
            </Text>
          </View>
        ) : null}
        <AppScrollRevealGroup style={styles.categoryList}>
          {filteredCategories.map((category, index) => {
            const isSubcategory = isSubcategoryView
            const targetCategory = isSubcategory
              ? { ...category, parentId: parentCategory?.id ?? null }
              : category
            const target = { category: targetCategory, isSubcategory }
            const subcategoryCount = categories.find((item) => item.id === category.id)?.children?.length
              ?? category._count?.subProducts
              ?? 0
            const summary = (
              <>
                <View style={styles.categoryHeading}>
                  <View style={styles.categoryCopy}>
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <Text style={styles.categoryDetail}>
                      {category._count?.products ?? 0} productos
                      {isSubcategory ? "" : ` · ${subcategoryCount} subcategorías`}
                    </Text>
                    {category.description ? <Text style={styles.categoryDescription}>{category.description}</Text> : null}
                  </View>
                  <StatusBadge active={category.active} styles={styles} />
                  {!isSubcategory ? <AppChevron direction="right" tintColor={colors.accent} /> : null}
                </View>
              </>
            )

            return (
              <AppScrollRevealItem index={index} key={category.id}>
                <AppListCard style={styles.categoryCard}>
                {isSubcategory ? (
                  summary
                ) : (
                  <Link
                    href={{ pathname: "/categories/[id]", params: { id: category.id } } as Href}
                    asChild
                  >
                    <Pressable
                      accessibilityLabel={`Ver subcategorías de ${category.name}`}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.categorySelector, pressed && styles.categorySelectorPressed]}
                    >
                      {summary}
                    </Pressable>
                  </Link>
                )}
                <AppRecordActions
                  actions={[
                    {
                      type: "edit",
                      accessibilityLabel: `Editar ${isSubcategory ? "subcategoría" : "categoría"} ${category.name}`,
                      disabled: isWorking,
                      onPress: () => openForm(target),
                    },
                    {
                      type: "toggle",
                      active: category.active,
                      accessibilityLabel: `${category.active ? "Desactivar" : "Activar"} ${isSubcategory ? "subcategoría" : "categoría"} ${category.name}`,
                      disabled: isWorking,
                      onPress: () => void toggleActive(target),
                    },
                    {
                      type: "delete",
                      accessibilityLabel: `Eliminar ${isSubcategory ? "subcategoría" : "categoría"} ${category.name}`,
                      disabled: isWorking,
                      onPress: () => {
                        setActionError(null)
                        setPendingAction({ ...target, action: "delete" })
                      },
                    },
                  ]}
                />
                </AppListCard>
              </AppScrollRevealItem>
            )
          })}
        </AppScrollRevealGroup>
      </AppScrollRevealScrollView>

      {!isSubcategoryView || parentCategory?.active ? (
        <AppFab
          accessibilityLabel={isSubcategoryView ? "Nueva subcategoría" : "Nueva categoría"}
          onPress={() => openForm(null)}
        />
      ) : null}

      <AppFormSheet
        closeDisabled={isWorking}
        footer={(
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void save()}
            submitting={isWorking}
            submitLabel={`Guardar ${isSubcategoryView ? "subcategoría" : "categoría"}`}
          />
        )}
        onClose={() => setIsFormOpen(false)}
        subtitle={isSubcategoryView && parentCategory ? `Categoría principal: ${parentCategory.name}` : undefined}
        title={`${editing ? "Editar" : "Nueva"} ${isSubcategoryView ? "subcategoría" : "categoría"}`}
        visible={isFormOpen}
      >
        <Text style={styles.inputLabel}>Nombre *</Text>
        <AppTextInput
          accessibilityLabel="Nombre de la categoría"
          autoCapitalize="sentences"
          onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
          placeholder="Nombre"
          value={draft.name}
        />
        <Text style={styles.inputLabel}>Descripción</Text>
        <AppTextInput
          accessibilityLabel="Descripción de la categoría"
          multiline
          onChangeText={(description) => setDraft((current) => ({ ...current, description }))}
          placeholder="Descripción (opcional)"
          style={styles.descriptionInput}
          value={draft.description}
        />
        {formError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{formError}</Text> : null}
      </AppFormSheet>

      <ConfirmActionDialog
        open={pendingAction !== null}
        title={getActionTitle(pendingAction)}
        description={getActionMessage(pendingAction)}
        confirmLabel={isWorking ? "Procesando…" : getActionLabel(pendingAction)}
        confirmVariant={pendingAction?.action === "delete" ? "danger" : "primary"}
        errorMessage={actionError}
        isLoading={isWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmAction()}
      />
    </SafeAreaView>
  )
}

function StatusBadge({ active, styles }: { active: boolean; styles: ReturnType<typeof createStyles> }) {
  return <Text style={[styles.statusBadge, active ? styles.activeBadge : styles.inactiveBadge]}>{active ? "Activa" : "Inactiva"}</Text>
}

function getActionMessage(action: PendingAction | null) {
  if (!action) return ""
  const label = action.isSubcategory ? "la subcategoría" : "la categoría"
  const productCount = action.category._count?.products ?? action.category._count?.subProducts ?? 0
  if (action.action === "toggle") {
    return action.category.active
      ? `¿Desactivar ${label} «${action.category.name}»? El servidor también desactivará los productos vinculados.`
      : `¿Activar ${label} «${action.category.name}»?`
  }
  if (productCount > 0) {
    return `«${action.category.name}» tiene ${productCount} productos asociados. Según las reglas del servidor, puede desactivarse junto con esos productos en lugar de eliminarse.`
  }
  return `¿Eliminar ${label} «${action.category.name}»? El servidor determinará si se elimina o se desactiva según sus relaciones.`
}

function getActionLabel(action: PendingAction | null) {
  if (!action || action.action === "delete") return "Eliminar"
  return action.category.active ? "Desactivar" : "Activar"
}

function getActionTitle(action: PendingAction | null) {
  if (!action) return "Confirmar acción"
  return `${getActionLabel(action)} ${action.isSubcategory ? "subcategoría" : "categoría"}`
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    content: { flexGrow: 1 },
    createButton: { marginBottom: 16 },
    backButtonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
    primaryButtonLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    searchInput: { marginBottom: 16 },
    emptyCard: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, padding: 22 },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
    emptyMessage: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8, textAlign: "center" },
    categoryList: { gap: 12 },
    categoryCard: { gap: 10, padding: 14 },
    categorySelector: { borderRadius: 12 },
    categorySelectorPressed: { opacity: 0.72 },
    categoryHeading: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    categoryCopy: { flex: 1, gap: 4 },
    categoryName: { color: colors.text, fontSize: 16, fontWeight: "700" },
    categoryDetail: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    categoryDescription: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    statusBadge: { borderRadius: 999, fontSize: 10, fontWeight: "700", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    activeBadge: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    inactiveBadge: { backgroundColor: colors.surfaceRaised, color: colors.muted },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18, marginBottom: 12 },
    inputLabel: { color: colors.text, fontSize: 12, fontWeight: "600", marginBottom: 7, marginTop: 12 },
    descriptionInput: { minHeight: 84, paddingTop: 12, textAlignVertical: "top" },
  })
}