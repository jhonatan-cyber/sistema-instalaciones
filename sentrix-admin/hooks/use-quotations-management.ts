import { logger } from "@/lib/server/logger";
import { useState, useEffect, useMemo, useCallback } from "react"
import type { Quotation } from "@/lib/types"
import { useQuotationsData } from "@/hooks/use-quotations-data"
import {
  calculateQuotationStats,
  getQuotationsEmptyMessage,
  paginateQuotations,
} from "@/hooks/quotations/quotations-management-helpers"

export function useQuotationsManagement() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState("all")
  const [branchFilter, setBranchFilter] = useState("all")
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [saleFormOpen, setSaleFormOpen] = useState(false)
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null)
  const [quotationToView, setQuotationToView] = useState<Quotation | null>(null)
  const [quotationToConvert, setQuotationToConvert] = useState<Quotation | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [quotationToDelete, setQuotationToDelete] = useState<Quotation | null>(null)

  const { quotations, branches, isLoading, refetchQuotations, deleteQuotation } =
    useQuotationsData({
      search,
      status: statusFilter,
      dateFilter,
      branchId: branchFilter,
    })

  useEffect(() => {
    setCurrentPage(1)
  }, [search, statusFilter, dateFilter, branchFilter, itemsPerPage])

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(quotations.length / itemsPerPage))
  }, [quotations.length, itemsPerPage])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedQuotations = useMemo(() => {
    return paginateQuotations(quotations, currentPage, itemsPerPage)
  }, [quotations, currentPage, itemsPerPage])

  const stats = useMemo(() => {
    return calculateQuotationStats(quotations)
  }, [quotations])

  const handleNew = useCallback(() => {
    setSelectedQuotation(null)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((quotation: Quotation) => {
    setSelectedQuotation(quotation)
    setFormOpen(true)
  }, [])

  const handleView = useCallback((quotation: Quotation) => {
    setQuotationToView(quotation)
    setDetailsOpen(true)
  }, [])

  const handleDelete = useCallback((quotation: Quotation) => {
    setQuotationToDelete(quotation)
    setDeleteDialogOpen(true)
  }, [])

  const confirmDelete = useCallback(async () => {
    if (!quotationToDelete) return

    try {
      await deleteQuotation(quotationToDelete.id)
      await refetchQuotations()
    } catch (error) {
      logger.error("Error deleting quotation:", error)
    } finally {
      setDeleteDialogOpen(false)
      setQuotationToDelete(null)
    }
  }, [deleteQuotation, quotationToDelete, refetchQuotations])

  const handleConvertToSale = useCallback((quotation: Quotation) => {
    setQuotationToConvert(quotation)
    setSaleFormOpen(true)
  }, [])

  const handleFormSuccess = useCallback(() => {
    void refetchQuotations()
    setSelectedQuotation(null)
    setFormOpen(false)
  }, [refetchQuotations])

  const handleSaleFormSuccess = useCallback(() => {
    void refetchQuotations()
    setQuotationToConvert(null)
    setSaleFormOpen(false)
  }, [refetchQuotations])

  const emptyMessage = getQuotationsEmptyMessage({
    search,
    statusFilter,
    dateFilter,
    branchFilter,
  })

  return {
    quotations,
    isLoading,
    search,
    statusFilter,
    dateFilter,
    branchFilter,
    branches,
    itemsPerPage,
    currentPage,
    formOpen,
    detailsOpen,
    saleFormOpen,
    selectedQuotation,
    quotationToView,
    quotationToConvert,
    deleteDialogOpen,
    quotationToDelete,
    paginatedQuotations,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setStatusFilter,
    setDateFilter,
    setBranchFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDetailsOpen,
    setSaleFormOpen,
    setSelectedQuotation,
    setQuotationToView,
    setQuotationToConvert,
    setDeleteDialogOpen,
    setQuotationToDelete,
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    confirmDelete,
    handleConvertToSale,
    handleFormSuccess,
    handleSaleFormSuccess,
  }
}
