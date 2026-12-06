import { useState, useEffect, useMemo, useCallback } from "react"
import type { Expense } from "@/lib/types"
import { useExpensesData } from "@/hooks/use-expenses-data"
import {
  calculateExpenseStats,
  getExpensesEmptyMessage,
  paginateExpenses,
} from "@/hooks/expenses/expenses-management-helpers"

export function useExpensesManagement() {
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [dateFilter, setDateFilter] = useState<string>("all")
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const { expenses, categories, isLoading, refetchExpenses, deleteExpense } =
    useExpensesData({
      search,
      category: categoryFilter,
      dateFilter,
    })

  useEffect(() => {
    setCurrentPage(1)
  }, [search, categoryFilter, dateFilter, itemsPerPage])

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(expenses.length / itemsPerPage))
  }, [expenses.length, itemsPerPage])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedExpenses = useMemo(() => {
    return paginateExpenses(expenses, currentPage, itemsPerPage)
  }, [expenses, currentPage, itemsPerPage])

  const stats = useMemo(() => {
    return calculateExpenseStats(expenses)
  }, [expenses])

  const handleNew = useCallback(() => {
    setSelectedExpense(null)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((expense: Expense) => {
    setSelectedExpense(expense)
    setFormOpen(true)
  }, [])

  const handleView = useCallback((expense: Expense) => {
    setSelectedExpense(expense)
    setDetailsOpen(true)
  }, [])

  const handleDelete = useCallback((expense: Expense) => {
    setExpenseToDelete(expense)
    setDeleteDialogOpen(true)
  }, [])

  const confirmDelete = useCallback(async () => {
    if (!expenseToDelete) return

    try {
      await deleteExpense(expenseToDelete.id)
      await refetchExpenses()
    } finally {
      setDeleteDialogOpen(false)
      setExpenseToDelete(null)
    }
  }, [deleteExpense, expenseToDelete, refetchExpenses])

  const handleFormSuccess = useCallback(() => {
    void refetchExpenses()
    setSelectedExpense(null)
    setFormOpen(false)
  }, [refetchExpenses])

  const emptyMessage = getExpensesEmptyMessage({
    search,
    categoryFilter,
    dateFilter,
  })

  return {
    expenses,
    isLoading,
    search,
    categoryFilter,
    dateFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedExpense,
    expenseToDelete,
    detailsOpen,
    paginatedExpenses,
    totalPages,
    stats,
    emptyMessage,
    categories,
    setSearch,
    setCategoryFilter,
    setDateFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setSelectedExpense,
    setExpenseToDelete,
    setDetailsOpen,
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    confirmDelete,
    handleFormSuccess,
  }
}
