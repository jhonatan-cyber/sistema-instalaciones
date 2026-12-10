import { useState, useEffect, useMemo, useCallback } from "react"
import type { CashRecord } from "@/lib/types"
import { useCashRecordsData } from "@/hooks/use-cash-records"
import {
  calculateCashStats,
  getCashEmptyMessage,
  paginateCashRecords,
} from "@/hooks/cash/cash-management-helpers"

export function useCashManagement() {
  const [search, setSearch] = useState("")
  const [selectedDates, setSelectedDates] = useState<Date[]>([])
  const [branchFilter, setBranchFilter] = useState<string>("all")
  const [monthFilter, setMonthFilter] = useState<string>("all")
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<CashRecord | null>(null)
  const [recordToDelete, setRecordToDelete] = useState<CashRecord | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [closeDialogOpen, setCloseDialogOpen] = useState(false)

  const {
    cashRecords,
    activeBranches,
    isLoading,
    refetchCashRecords,
    deleteCashRecord,
  } = useCashRecordsData({
    search,
    branchId: branchFilter,
    selectedDates,
    month: monthFilter,
  })

  useEffect(() => {
    setCurrentPage(1)
  }, [search, branchFilter, selectedDates, monthFilter, itemsPerPage])

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(cashRecords.length / itemsPerPage))
  }, [cashRecords.length, itemsPerPage])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedCashRecords = useMemo(() => {
    return paginateCashRecords(cashRecords, currentPage, itemsPerPage)
  }, [cashRecords, currentPage, itemsPerPage])

  const stats = useMemo(() => {
    return calculateCashStats(cashRecords)
  }, [cashRecords])

  const handleNew = useCallback(() => {
    setSelectedRecord(null)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((record: CashRecord) => {
    setSelectedRecord(record)
    setFormOpen(true)
  }, [])

  const handleView = useCallback((record: CashRecord) => {
    setSelectedRecord(record)
    setDetailsOpen(true)
  }, [])

  const handleDelete = useCallback((record: CashRecord) => {
    setRecordToDelete(record)
    setDeleteDialogOpen(true)
  }, [])

  const handleCloseCash = useCallback((record: CashRecord) => {
    setSelectedRecord(record)
    setCloseDialogOpen(true)
  }, [])

  const confirmDelete = useCallback(async () => {
    if (!recordToDelete) return

    try {
      await deleteCashRecord(recordToDelete.id)
      await refetchCashRecords()
    } finally {
      setDeleteDialogOpen(false)
      setRecordToDelete(null)
    }
  }, [deleteCashRecord, recordToDelete, refetchCashRecords])

  const handleFormSuccess = useCallback(() => {
    void refetchCashRecords()
    setSelectedRecord(null)
    setFormOpen(false)
  }, [refetchCashRecords])

  const emptyMessage = getCashEmptyMessage({
    search,
    branchFilter,
    selectedDates,
    monthFilter,
  })

  return {
    cashRecords,
    isLoading,
    search,
    selectedDates,
    branchFilter,
    monthFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedRecord,
    recordToDelete,
    detailsOpen,
    closeDialogOpen,
    activeBranches,
    paginatedCashRecords,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setSelectedDates,
    setBranchFilter,
    setMonthFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setSelectedRecord,
    setRecordToDelete,
    setDetailsOpen,
    setCloseDialogOpen,
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    handleCloseCash,
    confirmDelete,
    handleFormSuccess,
  }
}
