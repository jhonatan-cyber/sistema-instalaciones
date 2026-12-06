import { useCallback, useEffect, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { LoadingScreen } from "../../components/loading-screen"
import { ScreenMessage } from "../../components/screen-message"
import { TeamView } from "../../features/team/team-view"
import { MobileApiError } from "../../lib/api-client"
import { checkIn, checkOut, getAttendances, getBranches } from "../../lib/mobile-api"
import { cacheBranches, getCachedBranches } from "../../lib/offline/product-cache"
import { submitOrQueue } from "../../lib/offline/submit-or-queue"
import { useOfflineSync } from "../../lib/offline/sync-provider"
import type { MobileAttendance, MobileBranch } from "../../types/mobile"

function todayInBolivia() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(new Date())
}

export default function AttendanceScreen() {
  const { token, user } = useAuth()
  const { refresh: refreshOfflineQueue } = useOfflineSync()
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [branchId, setBranchId] = useState<string | null>(() => user?.branchId || null)
  const [branchError, setBranchError] = useState<string | null>(null)
  const [attendances, setAttendances] = useState<MobileAttendance[]>([])
  const [attendanceError, setAttendanceError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [isWorking, setIsWorking] = useState(false)

  const reload = useCallback(() => {
    setIsRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    if (!token) return
    let active = true

    getBranches(token)
      .then((result) => {
        if (!active) return
        setBranches(result)
        setBranchError(null)
        setBranchId((current) => current || result[0]?.id || null)
        if (user?.id) void cacheBranches(user.id, result).catch(() => undefined)
        if (!result.length && !user?.branchId) setIsLoading(false)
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
  }, [token, user?.id, user?.branchId, refreshVersion])

  useEffect(() => {
    if (!token || !branchId) return
    let active = true

    getAttendances(token)
      .then((result) => {
        if (!active) return
        setAttendances(result)
        setAttendanceError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setAttendanceError(
          loadError instanceof MobileApiError
            ? loadError.message
            : "No se pudo consultar la asistencia.",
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
  }, [token, branchId, refreshVersion])

  const todayAttendance = attendances.find((attendance) => attendance.date === todayInBolivia())

  async function handleAttendance() {
    if (!token || !user?.id) return
    setIsWorking(true)
    setAttendanceError(null)
    try {
      const isCheckingOut = Boolean(todayAttendance?.checkIn && !todayAttendance.checkOut)
      const type = isCheckingOut ? "attendance.check-out" : "attendance.check-in"
      const submission = await submitOrQueue({
        ownerId: user.id,
        type,
        branchId,
        payload: { date: todayAttendance?.date || todayInBolivia() },
        forceQueue: isCheckingOut && todayAttendance?.id.startsWith("offline:"),
        submit: () => (isCheckingOut ? checkOut(token) : checkIn(token)),
      })
      const occurredAt = submission.queued ? submission.operation.occurredAt : new Date().toISOString()
      const attendance: MobileAttendance = submission.queued
        ? {
            id: `offline:${submission.operation.operationId}`,
            date: todayInBolivia(),
            checkIn: isCheckingOut ? todayAttendance?.checkIn || null : occurredAt,
            checkOut: isCheckingOut ? occurredAt : null,
            status: "pending",
          }
        : submission.result
      setAttendances((current) => [attendance, ...current.filter((item) => item.id !== attendance.id)])
      if (submission.queued) await refreshOfflineQueue()
    } catch (actionError) {
      setAttendanceError(
        actionError instanceof MobileApiError
          ? actionError.message
          : "No se pudo registrar la asistencia.",
      )
    } finally {
      setIsWorking(false)
    }
  }

  function selectBranch(id: string) {
    setIsLoading(true)
    setIsRefreshing(false)
    setBranchId(id)
    setAttendances([])
    setAttendanceError(null)
  }

  if (branchError && !branches.length && !branchId) {
    return <ScreenMessage title="No se pudo cargar" message={branchError} actionLabel="Reintentar" onAction={reload} />
  }

  if (!branchId && isLoading) return <LoadingScreen />

  if (!branchId) {
    return <ScreenMessage title="Sucursal requerida" message="No hay una sucursal autorizada para estas operaciones." />
  }

  return (
    <TeamView
      attendanceError={attendanceError}
      branchId={branchId}
      branchName={branches.find((branch) => branch.id === branchId)?.name || ""}
      branches={branches}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      isWorking={isWorking}
      onAttendance={() => void handleAttendance()}
      onRefresh={reload}
      onSelectBranch={selectBranch}
      todayAttendance={todayAttendance || null}
      todayDate={todayInBolivia()}
    />
  )
}