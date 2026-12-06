"use client";

import { useEffect, useState, useMemo } from "react";
import { useWithdrawals } from "@/hooks/use-withdrawals";
import { WithdrawalsHeader } from "@/components/withdrawals/withdrawals-header";
import { WithdrawalsTable } from "@/components/withdrawals/withdrawals-table";
import { WithdrawalsFilters } from "@/components/withdrawals/withdrawals-filters";
import { WithdrawalFormData, WithdrawalUpdateData } from "@/modules/withdrawals/application/validations/withdrawal";
import { WithdrawalFormDialog } from "@/components/withdrawals/withdrawal-form-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import { Withdrawal, User, Branch } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { UsersPagination } from "@/components/users/users-pagination";
import { exportWithdrawalsPDF } from "@/lib/export-withdrawals-pdf";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Eye, Package2 } from "lucide-react";

export default function WithdrawalsPage() {
  const { canView } = usePermissions();
  const {
    withdrawals,
    isLoading,
    isCreating,
    isUpdating,
    fetchWithdrawals,
    createWithdrawal,
    updateWithdrawal,
  } = useWithdrawals();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWithdrawal, setEditingWithdrawal] = useState<Withdrawal | null>(null);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null);
  const [withdrawalToCancel, setWithdrawalToCancel] = useState<Withdrawal | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  // Filter data
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    fetchWithdrawals();
    apiFetchJson<User[]>("/api/users").then((data) =>
      setUsers(Array.isArray(data) ? data.filter((u) => u.status === "active") : [])
    );
    apiFetchJson<Branch[]>("/api/branches").then((data) =>
      setBranches(Array.isArray(data) ? data.filter((b) => b.active) : [])
    );
  }, [fetchWithdrawals]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, userFilter, branchFilter, dateFrom, dateTo, itemsPerPage]);

  const filtered = useMemo(() => {
    return withdrawals.filter((w) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (w.product?.name || w.productName || "").toLowerCase().includes(q) ||
        w.reason?.toLowerCase().includes(q) ||
        (w.userName || "").toLowerCase().includes(q);

      const matchesUser = userFilter === "all" || w.userId === userFilter;
      const matchesBranch = branchFilter === "all" || w.branchId === branchFilter;

      const wDate = new Date(w.date);
      const matchesFrom = !dateFrom || wDate >= dateFrom;
      const matchesTo = !dateTo || wDate <= new Date(dateTo.getFullYear(), dateTo.getMonth(), dateTo.getDate(), 23, 59, 59);

      return matchesSearch && matchesUser && matchesBranch && matchesFrom && matchesTo;
    });
  }, [withdrawals, searchQuery, userFilter, branchFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getWithdrawalDisplayNotes = (notes?: string | null) => {
    if (!notes) return "Sin notas";

    return (
      notes
        .replace(/\s*\([0-9a-f]{8}-[0-9a-f-]{27}\)/gi, "")
        .replace(/\s*\[registered_by_id:[^\]]+\]/gi, "")
        .replace(/\s*\[registered_by_name:[^\]]+\]/gi, "")
        .trim() || "Sin notas"
    );
  };

  const handleNew = () => {
    setEditingWithdrawal(null);
    setIsFormOpen(true);
  };

  const handleEdit = (withdrawal: Withdrawal) => {
    setEditingWithdrawal(withdrawal);
    setIsFormOpen(true);
  };

  const handleView = (withdrawal: Withdrawal) => {
    setSelectedWithdrawal(withdrawal);
  };

  const handleCancel = async (withdrawal: Withdrawal) => {
    setWithdrawalToCancel(withdrawal);
  };

  const handleConfirmCancel = async () => {
    if (!withdrawalToCancel) return;

    const success = await updateWithdrawal(withdrawalToCancel.id, {
      status: "cancelled",
      notes: withdrawalToCancel.notes ?? null,
    });

    if (success) {
      setWithdrawalToCancel(null);
    }
  };

  const handleSubmit = async (data: WithdrawalFormData | WithdrawalUpdateData) => {
    if (editingWithdrawal) {
      return await updateWithdrawal(editingWithdrawal.id, data as WithdrawalUpdateData);
    } else {
      return await createWithdrawal(data as WithdrawalFormData);
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingWithdrawal(null);
  };

  if (!canView("inventory")) {
    return <NoPermission />;
  }

  return (
    <div className="container mx-auto space-y-4 px-3 py-4 sm:space-y-6 sm:px-4 sm:py-6">
      <WithdrawalsHeader onNew={handleNew} onExport={() => exportWithdrawalsPDF(filtered)} />

      <WithdrawalsFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        userFilter={userFilter}
        setUserFilter={setUserFilter}
        branchFilter={branchFilter}
        setBranchFilter={setBranchFilter}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={setItemsPerPage}
        users={users}
        branches={branches}
      />

      <WithdrawalsTable
        withdrawals={paginated}
        isLoading={isLoading}
        onView={handleView}
        onEdit={handleEdit}
        onCancel={handleCancel}
      />

      {totalPages > 1 && (
        <UsersPagination
          currentPage={currentPage}
          totalPages={totalPages}
          setCurrentPage={setCurrentPage}
        />
      )}

      <WithdrawalFormDialog
        open={isFormOpen}
        onOpenChange={handleCloseForm}
        onSubmit={handleSubmit}
        isSubmitting={isCreating || isUpdating}
        editingWithdrawal={editingWithdrawal}
      />

      <ModalLayout
        open={selectedWithdrawal !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedWithdrawal(null);
        }}
        title="Detalle del retiro"
        description={
          selectedWithdrawal
            ? `Registrado el ${new Date(selectedWithdrawal.date).toLocaleString("es-BO")}`
            : "Información del retiro"
        }
        icon={<Eye className="h-5 w-5" />}
        maxWidth="2xl"
        footerStyle="centered"
        actions={[
          {
            label: "Cerrar",
            onClick: () => setSelectedWithdrawal(null),
            variant: "outline",
            className: "min-w-[120px] rounded-full",
          },
        ]}
      >
        {selectedWithdrawal ? (
          <div className="space-y-4">
            <div className="rounded-xl border p-4">
              <div className="mb-3 flex items-center gap-2 border-b pb-2">
                <Package2 className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold">Producto</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Nombre</p>
                  <p className="text-sm font-medium">
                    {selectedWithdrawal.product?.name || selectedWithdrawal.productName || "Producto no disponible"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Código</p>
                  <p className="text-sm font-medium">
                    {selectedWithdrawal.product?.code || selectedWithdrawal.productCode || selectedWithdrawal.productId}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Cantidad</p>
                  <p className="text-sm font-medium">
                    {selectedWithdrawal.quantity} {selectedWithdrawal.product?.unit || selectedWithdrawal.productUnit || "unid."}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Estado</p>
                  <Badge
                    variant={selectedWithdrawal.status === "completed" ? "default" : "secondary"}
                    className={selectedWithdrawal.status === "completed" ? "bg-emerald-500 hover:bg-emerald-600" : ""}
                  >
                    {selectedWithdrawal.status === "completed" ? "Completado" : selectedWithdrawal.status}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="rounded-xl border p-4">
              <div className="mb-3 border-b pb-2">
                <h3 className="font-semibold">Información del retiro</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Sucursal</p>
                  <p className="text-sm font-medium">
                    {selectedWithdrawal.branch?.name || selectedWithdrawal.branchName || "Sin sucursal"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Entregado por</p>
                  <p className="text-sm font-medium">
                    {selectedWithdrawal.deliveredByName ||
                      (selectedWithdrawal.reason === "VENTA WEB"
                        ? selectedWithdrawal.userName
                        : "Sin registro")}
                  </p>
                  <p className="text-xs text-muted-foreground">Usuario logueado</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Retira</p>
                  <p className="text-sm font-medium">
                    {selectedWithdrawal.reason === "VENTA WEB"
                      ? "No aplica"
                      : selectedWithdrawal.userName || "Usuario no encontrado"}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-muted-foreground">Razón</p>
                  <p className="text-sm font-medium">{selectedWithdrawal.reason}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-muted-foreground">Notas</p>
                  <p className="text-sm font-medium">
                    {getWithdrawalDisplayNotes(selectedWithdrawal.notes)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </ModalLayout>

      <ConfirmDialog
        open={withdrawalToCancel !== null}
        onOpenChange={(open) => {
          if (!open) setWithdrawalToCancel(null);
        }}
        onConfirm={handleConfirmCancel}
        title="¿Anular retiro?"
        description="Confirmación de anulación"
        variant="warning"
        confirmLabel={isUpdating ? "Anulando..." : "Anular retiro"}
        isLoading={isUpdating}
      >
        Este retiro se anulará y los productos volverán al stock de su sucursal.
      </ConfirmDialog>
    </div>
  );
}
