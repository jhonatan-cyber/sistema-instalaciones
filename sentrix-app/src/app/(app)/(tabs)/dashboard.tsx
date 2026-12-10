import { useCallback, useEffect, useState } from "react"
import { useAuth } from "../../../auth/auth-provider"
import { ScreenMessage } from "../../../components/screen-message"
import { DashboardSkeleton } from "../../../components/skeleton-loader"
import { DashboardView } from "../../../features/dashboard/dashboard-view"
import { MobileApiError } from "../../../lib/api-client"
import { getDashboardStats } from "../../../lib/mobile-api"
import {
  getMobileFinancialReport,
  getMobileReportsAnalytics,
  type MobileFinancialReport,
  type MobileReportsAnalytics,
} from "../../../lib/mobile-modules-api"
import type { DashboardStats } from "../../../types/mobile"

export default function DashboardScreen() {
  const { user, token } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [analytics, setAnalytics] = useState<MobileReportsAnalytics | null>(null)
  const [financialReport, setFinancialReport] = useState<MobileFinancialReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = useCallback(async () => {
    if (!token) return

    setIsLoading(true)
    setError(null)
    try {
      const [dashboardStats, reportsAnalytics, financial] = await Promise.all([
        getDashboardStats(token),
        getMobileReportsAnalytics(token).catch(() => null),
        getMobileFinancialReport(token).catch(() => null),
      ])
      setStats(dashboardStats)
      setAnalytics(reportsAnalytics)
      setFinancialReport(financial)
    } catch (loadError) {
      setError(
        loadError instanceof MobileApiError
          ? loadError.message
          : "No se pudo cargar el resumen del negocio.",
      )
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (!token) return
    let active = true

    Promise.all([
      getDashboardStats(token),
      getMobileReportsAnalytics(token).catch(() => null),
      getMobileFinancialReport(token).catch(() => null),
    ])
      .then(([result, reportsAnalytics, financial]) => {
        if (active) {
          setStats(result)
          setAnalytics(reportsAnalytics)
          setFinancialReport(financial)
          setError(null)
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof MobileApiError
              ? loadError.message
              : "No se pudo cargar el resumen del negocio.",
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])


  if (isLoading && !stats) return <DashboardSkeleton />
  if (error && !stats) {
    return <ScreenMessage title="No se pudo cargar" message={error} actionLabel="Reintentar" onAction={() => void loadStats()} />
  }

  if (!stats) return null

  return <DashboardView analytics={analytics} financialReport={financialReport} stats={stats} displayName={user?.firstName || "equipo"} error={error} isLoading={isLoading} onReload={() => void loadStats()} />
}