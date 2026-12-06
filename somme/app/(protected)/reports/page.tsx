"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/common/page-header"
import { FadeIn } from "@/components/common/page-transition"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SalesReportTab } from "@/components/reports/sales-report-tab"
import { WebSalesReportTab } from "@/components/reports/web-sales-report-tab"
import { InventoryReportTab } from "@/components/reports/inventory-report-tab"
import { FinancialReportTab } from "@/components/reports/financial-report-tab"
import { AnalyticsTab } from "@/components/reports/analytics-tab"
import { ReportManagementPanel } from "@/components/reports/report-management-panel"
import { BarChart3, Package, DollarSign, TrendingUp, ShoppingBag } from "lucide-react"
import { apiFetchJson } from "@/lib/api-config"
import { usePermissions } from "@/hooks/use-permissions"
import { NoPermission } from "@/components/common/no-permission"

interface Branch {
  id: string
  name: string
}

export default function ReportsPage() {
  const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions()
  const [branches, setBranches] = useState<Branch[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchBranches() {
      try {
        const data = await apiFetchJson<Branch[]>("/api/branches")
        setBranches(Array.isArray(data) ? data : [])
      } catch (error) {
        } finally {
        setIsLoading(false)
      }
    }

    fetchBranches()
  }, [])

  // Verificar permisos
  if (!canView("reports")) {
    return <NoPermission />
  }

  return (
    <div className="space-y-6">
      <FadeIn direction="left">
        <PageHeader
          title="Reportes y Analytics"
          description="Análisis detallado de ventas, inventario y finanzas"
        />
      </FadeIn>

      <FadeIn delay={0.05}>
        <ReportManagementPanel />
      </FadeIn>

      <FadeIn delay={0.1}>
        <Tabs defaultValue="sales" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto">
            <TabsTrigger value="sales" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Ventas</span>
            </TabsTrigger>
            <TabsTrigger value="web-sales" className="gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Ventas Web</span>
            </TabsTrigger>
            <TabsTrigger value="inventory" className="gap-2">
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Inventario</span>
            </TabsTrigger>
            <TabsTrigger value="financial" className="gap-2">
              <DollarSign className="h-4 w-4" />
              <span className="hidden sm:inline">Financiero</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2">
              <TrendingUp className="h-4 w-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sales" className="space-y-4">
            <SalesReportTab branches={branches} isLoading={isLoading} />
          </TabsContent>

          <TabsContent value="web-sales" className="space-y-4">
            <WebSalesReportTab branches={branches} isLoading={isLoading} />
          </TabsContent>

          <TabsContent value="inventory" className="space-y-4">
            <InventoryReportTab branches={branches} isLoading={isLoading} />
          </TabsContent>

          <TabsContent value="financial" className="space-y-4">
            <FinancialReportTab branches={branches} isLoading={isLoading} />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <AnalyticsTab branches={branches} isLoading={isLoading} />
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
