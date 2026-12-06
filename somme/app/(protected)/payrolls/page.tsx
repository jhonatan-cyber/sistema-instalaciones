"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Settings2, Sparkles, Trash2 } from "lucide-react";
import { PayrollFormDialog } from "@/components/payrolls/payroll-form-dialog";
import { PayrollDetailsDialog } from "@/components/payrolls/payroll-details-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";
import { PayrollsStats } from "@/components/payrolls/payrolls-stats";
import { PayrollsFilters } from "@/components/payrolls/payrolls-filters";
import { PayrollsTable } from "@/components/payrolls/payrolls-table";
import { PayrollsPagination } from "@/components/payrolls/payrolls-pagination";
import { PayrollsMobileView } from "@/components/payrolls/payrolls-mobile-view";
import { PayrollCalculator } from "@/components/payrolls/payroll-calculator";
import { PayrollSettingsDialog } from "@/components/payrolls/payroll-settings-dialog";
import { PayrollGeneratorDialog } from "@/components/payrolls/payroll-generator-dialog";
import { PayrollExportDialog } from "@/components/payrolls/payroll-export-dialog";
import { PayrollPaymentDialog } from "@/components/payrolls/payroll-payment-dialog";
import { FadeIn } from "@/components/common/page-transition";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import type { Payroll } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { Download } from "lucide-react";

export default function PayrollsPage() {
  const {
    canView,
    canCreate,
    canEdit,
    canDelete,
    canViewDetails,
    canToggleStatus,
  } = usePermissions();
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<Payroll | null>(null);
  const [payrollToDelete, setPayrollToDelete] = useState<Payroll | null>(null);
  const [payrollToPay, setPayrollToPay] = useState<Payroll | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchPayrolls = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiFetchJson<Payroll[]>(`/api/payrolls`);
      setPayrolls(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar planillas",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayrolls();
  }, [fetchPayrolls, refreshKey]);

  function handleEdit(payroll: Payroll) {
    setSelectedPayroll(payroll);
    setFormOpen(true);
  }

  function handleViewDetails(payroll: Payroll) {
    setSelectedPayroll(payroll);
    setDetailsOpen(true);
  }

  function handleDelete(payroll: Payroll) {
    setPayrollToDelete(payroll);
    setDeleteDialogOpen(true);
  }

  function handlePay(payroll: Payroll) {
    setPayrollToPay(payroll);
    setPaymentOpen(true);
  }

  function handlePaymentSuccess() {
    setRefreshKey((prev) => prev + 1);
    setPayrollToPay(null);
  }

  function handleNewPayroll() {
    setSelectedPayroll(null);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!payrollToDelete) return;

    try {
      await apiFetchJson(`/api/payrolls/${payrollToDelete.id}`, {
        method: "DELETE",
      });
      toast.success("Planilla eliminada correctamente");
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar planilla",
      );
    } finally {
      setDeleteDialogOpen(false);
      setPayrollToDelete(null);
    }
  }

  function handleFormSuccess() {
    setRefreshKey((prev) => prev + 1);
    setSelectedPayroll(null);
  }

  const handleRefresh = () => setRefreshKey((prev) => prev + 1);

  const stats = useMemo(() => {
    const total = payrolls.length;
    const totalGross = payrolls.reduce((sum, p) => sum + (p.grossPay || 0), 0);
    const totalNet = payrolls.reduce((sum, p) => sum + (p.netPay || 0), 0);
    const pending = payrolls.filter((p) => p.status === "pending").length;
    const approved = payrolls.filter((p) => p.status === "approved").length;
    const paid = payrolls.filter((p) => p.status === "paid").length;
    return { total, totalGross, totalNet, pending, approved, paid };
  }, [payrolls]);

  const filteredByDate = useMemo(() => {
    if (dateFilter === "all") return payrolls;
    const now = new Date();
    return payrolls.filter((payroll) => {
      const start = new Date(payroll.periodStart);
      switch (dateFilter) {
        case "today":
          return start.toDateString() === now.toDateString();
        case "thisWeek": {
          const weekAgo = new Date(now);
          weekAgo.setDate(now.getDate() - 7);
          return start >= weekAgo;
        }
        case "thisMonth":
          return (
            start.getMonth() === now.getMonth() &&
            start.getFullYear() === now.getFullYear()
          );
        case "lastMonth": {
          const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          return (
            start.getMonth() === lastMonth.getMonth() &&
            start.getFullYear() === lastMonth.getFullYear()
          );
        }
        case "thisYear":
          return start.getFullYear() === now.getFullYear();
        default:
          return true;
      }
    });
  }, [payrolls, dateFilter]);

  const filteredPayrolls = filteredByDate.filter((payroll) => {
    const matchesSearch =
      !search ||
      (() => {
        const searchLower = search.toLowerCase();
        const userName = payroll.user
          ? `${payroll.user.firstName} ${payroll.user.lastName}`.toLowerCase()
          : "";
        return (
          userName.includes(searchLower) ||
          (payroll.description &&
            payroll.description.toLowerCase().includes(searchLower)) ||
          (payroll.type && payroll.type.toLowerCase().includes(searchLower))
        );
      })();

    const matchesStatus =
      statusFilter === "all" || payroll.status === statusFilter;

    const matchesType = typeFilter === "all" || payroll.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const totalPages = Math.ceil(filteredPayrolls.length / itemsPerPage) || 1;
  const paginatedPayrolls = filteredPayrolls.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, itemsPerPage, statusFilter, dateFilter, typeFilter]);

  // Verificar permisos
  if (!canView("payrolls")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-3 md:space-y-4">
      <FadeIn direction="left">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight">
              Planillas
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Gestiona los pagos y salarios de los empleados
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
            <div className="flex flex-wrap gap-2">
              {canViewDetails("payrolls") && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full flex-1 sm:flex-none"
                  onClick={() => setExportOpen(true)}
                >
                  <Download className="mr-1 sm:mr-2 h-4 w-4" />
                  <span className="hidden xs:inline">Exportar</span>
                  <span className="xs:hidden">Export</span>
                </Button>
              )}
              {canEdit("payrolls") && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full flex-1 sm:flex-none"
                  onClick={() => setSettingsOpen(true)}
                >
                  <Settings2 className="mr-1 sm:mr-2 h-4 w-4" />
                  <span className="hidden xs:inline">Configurar</span>
                  <span className="xs:hidden">Config</span>
                </Button>
              )}
            </div>
            {canCreate("payrolls") && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full flex-1 sm:flex-none"
                  onClick={() => setGeneratorOpen(true)}
                >
                  <Sparkles className="mr-1 sm:mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">Generar en lote</span>
                  <span className="sm:hidden">Lote</span>
                </Button>
                <Button
                  size="sm"
                  onClick={handleNewPayroll}
                  className="bg-primary hover:bg-primary/90 rounded-full flex-1 sm:flex-none"
                >
                  <Plus className="mr-1 sm:mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">Nueva Planilla</span>
                  <span className="sm:hidden">Nueva</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <PayrollsStats
          totalPayrolls={stats.total}
          totalGross={stats.totalGross}
          totalNet={stats.totalNet}
          pendingCount={stats.pending}
          approvedCount={stats.approved}
          paidCount={stats.paid}
        />
      </FadeIn>

      <FadeIn delay={0.2}>
        <PayrollCalculator onCreated={handleRefresh} />
      </FadeIn>

      <FadeIn delay={0.3}>
        <PayrollsFilters
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          itemsPerPage={itemsPerPage}
          onItemsPerPageChange={setItemsPerPage}
        />
      </FadeIn>

      <FadeIn delay={0.4}>
        <PayrollsTable
          payrolls={paginatedPayrolls}
          isLoading={isLoading}
          search={search}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onView={handleViewDetails}
          onPay={handlePay}
          canEdit={canEdit("payrolls")}
          canDelete={canDelete("payrolls")}
          canViewDetails={canViewDetails("payrolls")}
          canToggleStatus={canToggleStatus("payrolls")}
        />

        <PayrollsMobileView
          payrolls={paginatedPayrolls}
          isLoading={isLoading}
          search={search}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onView={handleViewDetails}
          onPay={handlePay}
          canEdit={canEdit("payrolls")}
          canDelete={canDelete("payrolls")}
          canViewDetails={canViewDetails("payrolls")}
          canToggleStatus={canToggleStatus("payrolls")}
        />
      </FadeIn>

      <FadeIn delay={0.5}>
        <PayrollsPagination
          totalPages={totalPages}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
        />
      </FadeIn>

      <PayrollFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        payroll={selectedPayroll}
        onSuccess={handleFormSuccess}
      />

      <PayrollDetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        payroll={selectedPayroll}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={confirmDelete}
        title="¿Eliminar planilla?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>Esta acción eliminará la planilla seleccionada.</p>
      </ConfirmDialog>

      <PayrollGeneratorDialog
        open={generatorOpen}
        onOpenChange={setGeneratorOpen}
        onSuccess={handleRefresh}
      />

      <PayrollSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />

      <PayrollExportDialog open={exportOpen} onOpenChange={setExportOpen} />

      <PayrollPaymentDialog
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        payroll={payrollToPay}
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
