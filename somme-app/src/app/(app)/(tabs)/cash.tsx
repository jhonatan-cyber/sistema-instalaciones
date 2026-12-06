import { useCallback, useEffect, useState } from "react"
import * as Crypto from "expo-crypto"
import { useAuth } from "../../../auth/auth-provider"
import { CashOperationsSkeleton } from "../../../components/skeleton-loader"
import { ScreenMessage } from "../../../components/screen-message"
import { useAppToast } from "../../../components/app-toast"
import { CashOperationsView } from "../../../features/cash/cash-operations-view"
import { MobileApiError } from "../../../lib/api-client"
import {
  closeCashRecord,
  createCashWithdrawal,
  getBranches,
  getCashRecords,
  getCashClosurePreview,
  getCashRecordSales,
  getOpenCashRecord,
  openCashRecord,
} from "../../../lib/mobile-api"
import { downloadMobileFile } from "../../../lib/mobile-file-download"
import { submitOrQueue } from "../../../lib/offline/submit-or-queue"
import { useOfflineSync } from "../../../lib/offline/sync-provider"
import { cacheBranches, getCachedBranches } from "../../../lib/offline/product-cache"
import type { MobileBranch, MobileCashRecord, MobileCashWithdrawalInput } from "../../../types/mobile"

function todayInBolivia() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(new Date())
}

export default function CashScreen() {
  const { token, user } = useAuth()
  const { showToast } = useAppToast()
  const { refresh: refreshOfflineQueue } = useOfflineSync()
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [branchId, setBranchId] = useState<string | null>(() => user?.branchId || null)
  const [branchError, setBranchError] = useState<string | null>(null)
  const [cashRecords, setCashRecords] = useState<MobileCashRecord[]>([])
  const [cashError, setCashError] = useState<string | null>(null)
  const [cashNotice, setCashNotice] = useState<string | null>(null)
  const [cashHistoryError, setCashHistoryError] = useState<string | null>(null)
  const [cashHistoryBranchId, setCashHistoryBranchId] = useState<string | null>(null)
  const [cashHistorySearch, setCashHistorySearch] = useState("")
  const [debouncedCashHistorySearch, setDebouncedCashHistorySearch] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [isWorking, setIsWorking] = useState(false)
  const [cashHistoryStartDate, setCashHistoryStartDate] = useState<string | null>(null)
  const [cashHistoryEndDate, setCashHistoryEndDate] = useState<string | null>(null)
  const [openingBalance, setOpeningBalance] = useState("0")
  const [openingNotes, setOpeningNotes] = useState("")
  const [openingBranches, setOpeningBranches] = useState<MobileBranch[]>([])
  const [openingBranchId, setOpeningBranchId] = useState<string | null>(null)
  const [openingBranchError, setOpeningBranchError] = useState<string | null>(null)
  const [isLoadingOpeningBranches, setIsLoadingOpeningBranches] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedCashHistorySearch(cashHistorySearch), 350)
    return () => clearTimeout(timeout)
  }, [cashHistorySearch])

  const reload = useCallback(() => {
    setIsRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }, [])

  const handleGetCashRecordSales = useCallback(async (cashRecordId: string) => {
    if (!token) throw new Error("La sesión expiró. Inicia sesión nuevamente.")
    return getCashRecordSales(token, cashRecordId)
  }, [token])

  const handleDownloadCashReport = useCallback(async (cashRecord: MobileCashRecord) => {
    if (!token) throw new Error("La sesión expiró. Inicia sesión nuevamente.")
    try {
      await downloadMobileFile(
        token,
        `/api/cash-records/${encodeURIComponent(cashRecord.id)}/report`,
        `reporte-caja-${cashRecord.cashCode || cashRecord.id}.pdf`,
      )
      showToast("Informe de caja listo para guardar o compartir.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo descargar el informe de caja.", "error")
      throw error
    }
  }, [showToast, token])

  useEffect(() => {
    if (!token) return
    let active = true

    getBranches(token)
      .then((result) => {
        if (active) {
          setBranches(result)
          setBranchError(null)
          setBranchId((current) => current || result[0]?.id || null)
          if (user?.id) void cacheBranches(user.id, result).catch(() => undefined)
          if (!result.length && !user?.branchId) setIsLoading(false)
        }
      })
      .catch(async (loadError: unknown) => {
        if (!active) return
        const cachedBranches = user?.id
          ? (await getCachedBranches(user.id).catch(() => [])).filter((branch) => branch.active !== false)
          : []
        if (!active) return
        if (cachedBranches.length) {
          setBranches(cachedBranches)
          setBranchId((current) => current || cachedBranches[0]?.id || null)
        }
        setBranchError(
          loadError instanceof MobileApiError
            ? loadError.message
            : "No se pudieron cargar las sucursales.",
        )
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, user?.id, user?.branchId])

  useEffect(() => {
    if (!token) return

    let active = true

    getCashRecords(token, cashHistoryBranchId, {
      search: debouncedCashHistorySearch,
      startDate: cashHistoryStartDate ?? undefined,
      endDate: cashHistoryEndDate ?? undefined,
    })
      .then((records) => {
        if (active) {
          setCashRecords(records)
          setCashHistoryError(null)
        }
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setCashHistoryError(
          loadError instanceof MobileApiError
            ? loadError.message
            : "No se pudo consultar el historial de caja.",
        )
      })
      .finally(() => {
        if (!active) return
        setIsLoading(false)
        setIsRefreshing(false)
      })

    return () => {
      active = false
    }
  }, [token, cashHistoryBranchId, cashHistoryStartDate, cashHistoryEndDate, debouncedCashHistorySearch, refreshVersion])

  async function prepareOpeningBranches() {
    const candidates = branches.filter((branch) => branch.active !== false && branch.type !== "warehouse")
    setOpeningBranches([])
    setOpeningBranchId(null)
    setOpeningBranchError(null)
    if (!token) {
      setOpeningBranchError("Inicia sesión para verificar las sucursales disponibles.")
      return
    }
    if (!candidates.length) {
      setOpeningBranchError("No hay sucursales activas disponibles.")
      return
    }

    setIsLoadingOpeningBranches(true)
    try {
      const branchStatuses = await Promise.all(
        candidates.map(async (branch) => ({
          branch,
          openCash: await getOpenCashRecord(token, branch.id),
        })),
      )
      const availableBranches = branchStatuses
        .filter(({ openCash: branchCash }) => !branchCash.isOpen)
        .map(({ branch }) => branch)
      setOpeningBranches(availableBranches)
      setOpeningBranchId(availableBranches[0]?.id ?? null)
      if (!availableBranches.length) {
        setOpeningBranchError("Todas las sucursales tienen una caja abierta.")
      }
    } catch (loadError) {
      setOpeningBranchError(
        loadError instanceof MobileApiError
          ? loadError.message
          : "No se pudo verificar qué sucursales tienen caja abierta.",
      )
    } finally {
      setIsLoadingOpeningBranches(false)
    }
  }

  async function handleOpenCash(): Promise<boolean> {
    if (!token || !user?.id || !openingBranchId) return false
    const selectedBranch = openingBranches.find((branch) => branch.id === openingBranchId)
    if (!selectedBranch) {
      setCashError("Selecciona una sucursal sin caja abierta.")
      return false
    }
    const balance = Number(openingBalance)
    if (!Number.isFinite(balance) || balance < 0) {
      setCashError("Ingresa un saldo inicial válido.")
      return false
    }

    setIsWorking(true)
    setCashError(null)
    setCashNotice(null)
    const notes = openingNotes.trim()
    const payload = { openingBalance: balance, ...(notes ? { notes } : {}) }
    try {
      const submission = await submitOrQueue({
        ownerId: user.id,
        type: "cash.open",
        branchId: selectedBranch.id,
        payload,
        submit: () => openCashRecord(token, selectedBranch.id, balance, notes),
      })
      const cashRecord = submission.queued
        ? {
            id: `offline:${submission.operation.operationId}`,
            branchId: selectedBranch.id,
            branchName: selectedBranch.name,
            date: todayInBolivia(),
            openingBalance: balance,
            closingBalance: balance,
            status: "open",
            notes: notes || null,
          }
        : submission.result
      setBranchId(selectedBranch.id)
      setCashRecords((records) => [cashRecord, ...records.filter((record) => record.id !== cashRecord.id)])
      setOpeningNotes("")
      if (!submission.queued) setRefreshVersion((version) => version + 1)
      if (submission.queued) await refreshOfflineQueue()
      return true
    } catch (actionError) {
      setCashError(
        actionError instanceof MobileApiError
          ? actionError.message
          : "No se pudo abrir la caja.",
      )
      return false
    } finally {
      setIsWorking(false)
    }
  }

  async function handleGetCashClosurePreview(cashRecordId: string) {
    if (!token) throw new Error("No hay una sesión activa para consultar el cierre.")
    return getCashClosurePreview(token, cashRecordId)
  }

  async function handleCloseCash(cashRecord: MobileCashRecord, cashCount: number): Promise<boolean> {
    if (!token || !user?.id) return false
    if (!Number.isFinite(cashCount) || cashCount < 0) {
      setCashError("Ingresa un conteo final válido.")
      return false
    }

    setIsWorking(true)
    setCashError(null)
    setCashNotice(null)
    try {
      const submission = await submitOrQueue({
        ownerId: user.id,
        type: "cash.close",
        branchId: cashRecord.branchId,
        payload: { cashRecordId: cashRecord.id, finalCashCount: cashCount },
        forceQueue: cashRecord.id.startsWith("offline:"),
        submit: () => closeCashRecord(token, cashRecord.id, cashCount),
      })
      const closedCashRecord = submission.queued
        ? { ...cashRecord, closingBalance: cashCount, status: "closed", closedAt: new Date().toISOString() }
        : submission.result
      setCashRecords((records) => records.map((record) => record.id === cashRecord.id ? closedCashRecord : record))
      if (!submission.queued) setRefreshVersion((version) => version + 1)
      if (submission.queued) await refreshOfflineQueue()
      setCashNotice(submission.queued ? "Cierre guardado; se sincronizará al recuperar conexión." : "Caja cerrada correctamente.")
      return true
    } catch (actionError) {
      setCashError(
        actionError instanceof MobileApiError
          ? actionError.message
          : "No se pudo cerrar la caja.",
      )
      return false
    } finally {
      setIsWorking(false)
    }
  }

  async function handleCreateCashWithdrawal(
    cashRecord: MobileCashRecord,
    input: Omit<MobileCashWithdrawalInput, "idempotencyKey">,
  ): Promise<boolean> {
    if (!token || !user?.id) return false

    setIsWorking(true)
    setCashError(null)
    setCashNotice(null)
    const withdrawalInput: MobileCashWithdrawalInput = {
      ...input,
      idempotencyKey: Crypto.randomUUID(),
    }
    try {
      const submission = await submitOrQueue({
        ownerId: user.id,
        type: "cash.withdrawal",
        branchId: cashRecord.branchId,
        payload: { cashRecordId: cashRecord.id, ...withdrawalInput },
        forceQueue: cashRecord.id.startsWith("offline:"),
        submit: () => createCashWithdrawal(token, cashRecord.id, withdrawalInput),
      })
      const updatedCashRecord = {
        ...cashRecord,
        cashExpenses: cashAmount(cashRecord.cashExpenses) + withdrawalInput.amount,
        closingBalance: Math.max(0, cashAmount(cashRecord.closingBalance) - withdrawalInput.amount),
      }
      setCashRecords((records) => records.map((record) => record.id === cashRecord.id ? updatedCashRecord : record))
      if (!submission.queued) setRefreshVersion((version) => version + 1)
      if (submission.queued) await refreshOfflineQueue()
      setCashNotice(
        submission.queued
          ? "Retiro guardado; se sincronizará al recuperar conexión."
          : "Retiro registrado correctamente.",
      )
      return true
    } catch (actionError) {
      setCashError(
        actionError instanceof MobileApiError
          ? actionError.message
          : "No se pudo registrar el retiro.",
      )
      return false
    } finally {
      setIsWorking(false)
    }
  }


  if (branchError && !branches.length && !branchId) {
    return <ScreenMessage title="No se pudo cargar" message={branchError} actionLabel="Reintentar" onAction={reload} />
  }

  if (!branchId && isLoading) {
    return <CashOperationsSkeleton />
  }

  if (!branchId) {
    return <ScreenMessage title="Sucursal requerida" message="No hay una sucursal autorizada para estas operaciones." />
  }

  return (
    <CashOperationsView
      branchName={branches.find((branch) => branch.id === branchId)?.name || ""}
      cashHistoryBranchId={cashHistoryBranchId}
      cashError={cashError}
      cashHistoryError={cashHistoryError}
      cashHistoryEndDate={cashHistoryEndDate}
      cashNotice={cashNotice}
      cashHistorySearch={cashHistorySearch}
      cashHistoryStartDate={cashHistoryStartDate}
      cashRecords={cashRecords}
      historyBranches={branches.filter((branch) => branch.type !== "warehouse")}
      openingBranchError={openingBranchError}
      openingBranchId={openingBranchId}
      openingBranches={openingBranches}
      isLoading={isLoading}
      isLoadingOpeningBranches={isLoadingOpeningBranches}
      isRefreshing={isRefreshing}
      isWorking={isWorking}
      onOpeningBranchChange={(id) => {
        setOpeningBranchId(id)
        setCashError(null)
      }}
      onOpeningNotesChange={setOpeningNotes}
      onPrepareOpenCash={prepareOpeningBranches}
      onCloseCash={handleCloseCash}
      onGetCashClosurePreview={handleGetCashClosurePreview}
      onGetCashRecordSales={handleGetCashRecordSales}
      onDownloadCashReport={handleDownloadCashReport}
      onCreateCashWithdrawal={handleCreateCashWithdrawal}
      onCashHistoryDateRangeChange={(startDate, endDate) => {
        setCashHistoryStartDate(startDate)
        setCashHistoryEndDate(endDate)
        setCashHistoryError(null)
      }}
      onCashHistorySearchChange={(search) => {
        setCashHistorySearch(search)
        setCashHistoryError(null)
      }}
      onCashHistoryBranchChange={(id) => {
        setCashHistoryBranchId(id)
        setCashHistoryError(null)
      }}
      onOpenCash={handleOpenCash}
      onOpeningBalanceChange={setOpeningBalance}
      onRefresh={reload}
      openingNotes={openingNotes}
      openingBalance={openingBalance}
      responsibleName={[user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "Usuario"}
    />
  )
}

function cashAmount(value: number | string | null | undefined) {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}