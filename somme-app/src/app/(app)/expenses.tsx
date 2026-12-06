import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { ExpensesView, type QueuedExpense } from "../../features/expenses/expenses-view"
import { matchesExpenseDateRange } from "../../features/expenses/expense-view-model"
import { isAdministratorRoleName } from "../../features/permissions/permission-matrix"
import { MobileApiError } from "../../lib/api-client"
import {
  createExpense,
  deleteExpense,
  getBranches,
  getExpenseCategories,
  getExpenses,
  updateExpense,
} from "../../lib/mobile-api"
import { submitOrQueue } from "../../lib/offline/submit-or-queue"
import { useOfflineSync } from "../../lib/offline/sync-provider"
import type { MobileBranch, MobileExpense, MobileExpenseInput } from "../../types/mobile"

export default function ExpensesScreen() {
  const { token, user } = useAuth()
  const { isConnected, operations, refresh: refreshOfflineQueue, syncNow } = useOfflineSync()
  const isAdministrator = isAdministratorRoleName(user?.role)
  const [expenses, setExpenses] = useState<MobileExpense[]>([])
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [branchId, setBranchId] = useState<string | null>(() => isAdministrator ? "all" : user?.branchId ?? null)
  const [searchText, setSearchText] = useState("")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [expenseStartDate, setExpenseStartDate] = useState<string | null>(null)
  const [expenseEndDate, setExpenseEndDate] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [branchError, setBranchError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [loadedQueryKey, setLoadedQueryKey] = useState<string | null>(null)
  const requestVersion = useRef(0)
  const syncedExpenseIds = useMemo(
    () => operations
      .filter((operation) => operation.type === "expense.create" && operation.status === "synced")
      .map((operation) => operation.operationId)
      .sort()
      .join("|"),
    [operations],
  )
  const queryKey = JSON.stringify([
    user?.id,
    branchId,
    search,
    categoryFilter,
    expenseStartDate,
    expenseEndDate,
    refreshVersion,
    syncedExpenseIds,
  ])
  const isLoading = Boolean(token && loadedQueryKey !== queryKey)

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchText.trim()), 250)
    return () => clearTimeout(timeout)
  }, [searchText])

  useEffect(() => {
    if (!token) return

    let active = true
    const version = ++requestVersion.current

    void getExpenses(token, branchId, {
      search,
      category: categoryFilter,
      dateFrom: expenseStartDate ?? undefined,
      dateTo: expenseEndDate ?? undefined,
    })
      .then((result) => {
        if (!active) return
        setExpenses(result)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof MobileApiError
          ? loadError.message
          : "No se pudieron cargar los gastos.")
      })
      .finally(() => {
        if (!active || version !== requestVersion.current) return
        setLoadedQueryKey(queryKey)
        setIsRefreshing(false)
      })

    return () => {
      active = false
      requestVersion.current += 1
    }
  }, [branchId, categoryFilter, expenseEndDate, expenseStartDate, queryKey, refreshVersion, search, syncedExpenseIds, token])

  useEffect(() => {
    if (!token) return
    let active = true

    void Promise.allSettled([getBranches(token), getExpenseCategories(token)]).then(([branchResult, categoryResult]) => {
      if (!active) return

      if (branchResult.status === "fulfilled") {
        const availableBranches = branchResult.value.filter((branch) => branch.active !== false)
        setBranches(availableBranches)
        setBranchError(null)
        setBranchId((current) => current || (isAdministrator ? "all" : user?.branchId || availableBranches[0]?.id || null))
      } else {
        const fallbackBranches = user?.branchId
          ? [{ id: user.branchId, name: "Sucursal asignada", active: true }]
          : []
        setBranches(fallbackBranches)
        setBranchError(branchResult.reason instanceof MobileApiError
          ? branchResult.reason.message
          : "No se pudieron cargar las sucursales.")
      }

      setCategories(categoryResult.status === "fulfilled" ? categoryResult.value : [])
    })

    return () => {
      active = false
    }
  }, [isAdministrator, refreshVersion, token, user?.branchId])


  const queuedExpenses = useMemo<QueuedExpense[]>(() => operations
    .filter((operation) => operation.type === "expense.create" && operation.status !== "synced")
    .map((operation) => {
      const payload = operation.payload
      const expense: MobileExpense = {
        id: `offline:${operation.operationId}`,
        date: operation.occurredAt,
        description: typeof payload.description === "string" ? payload.description : "Gasto pendiente",
        amount: typeof payload.amount === "number" || typeof payload.amount === "string" ? payload.amount : 0,
        category: typeof payload.category === "string" ? payload.category : "Otros",
        branchId: operation.branchId,
        branchName: branches.find((branch) => branch.id === operation.branchId)?.name ?? null,
        responsibleUserId: user?.id,
        notes: typeof payload.notes === "string" ? payload.notes : null,
        createdAt: operation.createdAt,
      }
      return { expense, status: operation.status, lastError: operation.lastError }
    })
    .filter(({ expense }) => {
      if (branchId && branchId !== "all" && expense.branchId !== branchId) return false
      if (categoryFilter !== "all" && expense.category !== categoryFilter) return false
      if (!matchesExpenseDateRange(expense.date, expenseStartDate, expenseEndDate)) return false
      const normalizedSearch = search.trim().toLocaleLowerCase()
      if (!normalizedSearch) return true
      return [expense.description, expense.category, expense.notes ?? ""]
        .some((value) => value.toLocaleLowerCase().includes(normalizedSearch))
    }), [branchId, branches, categoryFilter, expenseEndDate, expenseStartDate, operations, search, user?.id])

  const refreshExpenses = useCallback(() => {
    setIsRefreshing(true)
    setError(null)
    setRefreshVersion((version) => version + 1)
  }, [])

  async function saveExpense(expenseId: string | null, input: MobileExpenseInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para guardar gastos.")

    if (expenseId) {
      if (!isConnected) throw new Error("Conéctate al ERP para editar un gasto.")
      if (!user?.id) throw new Error("No se pudo identificar al usuario actual.")
      const expense = await updateExpense(token, expenseId, {
        ...input,
        responsibleUserId: user.id,
      })
      setRefreshVersion((version) => version + 1)
      return { expense, queued: false }
    }

    if (!user?.id) throw new Error("No se pudo identificar al usuario actual.")
    const submission = await submitOrQueue({
      ownerId: user.id,
      type: "expense.create",
      branchId: input.branchId,
      occurredAt: input.date,
      payload: {
        date: input.date,
        description: input.description,
        amount: input.amount,
        category: input.category,
        notes: input.notes ?? null,
      },
      submit: () => createExpense(token, input),
    })

    if (submission.queued) {
      await refreshOfflineQueue()
      if (isConnected) await syncNow()
      return {
        expense: {
          id: `offline:${submission.operation.operationId}`,
          ...input,
          branchName: branches.find((branch) => branch.id === input.branchId)?.name ?? null,
          responsibleUserId: user.id,
        },
        queued: true,
      }
    }

    setRefreshVersion((version) => version + 1)
    return { expense: submission.result, queued: false }
  }

  async function removeExpense(expenseId: string) {
    if (!token || !isConnected) throw new Error("Conéctate al ERP para eliminar un gasto.")
    await deleteExpense(token, expenseId)
    setRefreshVersion((version) => version + 1)
  }

  return (
    <ExpensesView
      branchError={branchError}
      branchId={branchId}
      branches={branches}
      categories={categories}
      categoryFilter={categoryFilter}
      expenseEndDate={expenseEndDate}
      expenseStartDate={expenseStartDate}
      error={token ? error : "Inicia sesión para consultar los gastos."}
      expenses={expenses}
      isAdministrator={isAdministrator}
      isConnected={isConnected}
      isLoading={Boolean(token) && isLoading}
      isRefreshing={Boolean(token) && isRefreshing}
      onCategoryFilterChange={setCategoryFilter}
      onExpenseDateRangeChange={(startDate, endDate) => {
        setExpenseStartDate(startDate)
        setExpenseEndDate(endDate)
      }}
      onDelete={removeExpense}
      onRefresh={refreshExpenses}
      onSave={saveExpense}
      onSearchTextChange={setSearchText}
      onSelectBranch={setBranchId}
      queuedExpenses={queuedExpenses}
      searchText={searchText}
    />
  )
}