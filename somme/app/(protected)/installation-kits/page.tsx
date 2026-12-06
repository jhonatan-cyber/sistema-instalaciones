"use client";

import { useState } from "react";
import { Trash2, Power, PowerOff } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { InstallationKitsHeader } from "@/components/installation-kits/installation-kits-header";
import { InstallationKitDialog } from "@/components/installation-kits/installation-kit-dialog";
import { InstallationKitDetailsDialog } from "@/components/installation-kits/installation-kit-details-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { InstallationKitsFilters } from "@/components/installation-kits/installation-kits-filters";
import { InstallationKitsTable } from "@/components/installation-kits/installation-kits-table";
import { UsersPagination } from "@/components/users/users-pagination";
import {
  useInstallationKits,
  useCreateInstallationKit,
  useUpdateInstallationKit,
  useDeleteInstallationKit,
  useToggleInstallationKitStatus,
} from "@/hooks/use-installation-kits";
import { InstallationKit } from "@/lib/types";
import { NoPermission } from "@/components/common/no-permission";

export default function InstallationKitsPage() {
  const { hasPermission } = useAuth();

  // Estado local para diálogos
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedKit, setSelectedKit] = useState<InstallationKit | null>(null);

  // Estado para modales de confirmación
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [toggleStatusDialogOpen, setToggleStatusDialogOpen] = useState(false);
  const [kitToDelete, setKitToDelete] = useState<InstallationKit | null>(null);
  const [kitToToggle, setKitToToggle] = useState<InstallationKit | null>(null);

  // Estado para filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Hooks de React Query
  const { data: kitsData, isLoading } = useInstallationKits({
    search: searchQuery || undefined,
    status:
      statusFilter !== "all"
        ? (statusFilter as "active" | "inactive" | "discontinued")
        : undefined,
    limit: itemsPerPage,
    page: currentPage,
  });

  const totalPages = Math.max(1, kitsData?.pagination.pages ?? currentPage);
  if (kitsData && currentPage > totalPages) {
    setCurrentPage(totalPages);
  }

  const createKitMutation = useCreateInstallationKit();
  const updateKitMutation = useUpdateInstallationKit();
  const deleteKitMutation = useDeleteInstallationKit();
  const toggleStatusMutation = useToggleInstallationKitStatus();

  // Manejadores de eventos
  const handleCreateKit = () => {
    setSelectedKit(null); // Limpiar kit al crear nuevo
    setIsFormDialogOpen(true);
  };

  const handleEditKit = (kit: InstallationKit) => {
    setSelectedKit(kit);
    setIsFormDialogOpen(true);
  };

  const handleViewDetails = async (kit: InstallationKit) => {
    setSelectedKit(kit);
    setIsDetailsDialogOpen(true);
  };

  const handleDeleteKit = (kit: InstallationKit) => {
    setKitToDelete(kit);
    setDeleteDialogOpen(true);
  };

  const handleToggleStatus = (kit: InstallationKit) => {
    setKitToToggle(kit);
    setToggleStatusDialogOpen(true);
  };

  const confirmDelete = () => {
    if (kitToDelete) {
      deleteKitMutation.mutate(kitToDelete.id, {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          setKitToDelete(null);
        },
      });
    }
  };

  const confirmToggleStatus = () => {
    if (kitToToggle) {
      toggleStatusMutation.mutate(kitToToggle.id, {
        onSuccess: () => {
          setToggleStatusDialogOpen(false);
          setKitToToggle(null);
        },
      });
    }
  };

  const handleFormSuccess = () => {
    setIsFormDialogOpen(false);
    // Limpiar selectedKit después de un breve delay
    setTimeout(() => {
      setSelectedKit(null);
    }, 100);
  };

  if (!hasPermission("installation_kits", "view")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-6">
      <InstallationKitsHeader onCreateKit={handleCreateKit} />

      <InstallationKitsFilters
        searchQuery={searchQuery}
        setSearchQuery={(value) => {
          setSearchQuery(value);
          setCurrentPage(1);
        }}
        statusFilter={statusFilter}
        setStatusFilter={(value) => {
          setStatusFilter(value);
          setCurrentPage(1);
        }}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={(value) => {
          setItemsPerPage(value);
          setCurrentPage(1);
        }}
      />

      <InstallationKitsTable
        kits={kitsData?.kits || []}
        isLoading={isLoading}
        onViewDetails={handleViewDetails}
        onEditKit={handleEditKit}
        onToggleKitStatus={handleToggleStatus}
        onDeleteKit={handleDeleteKit}
      />

      <nav
        aria-label="Paginación de kits de instalación"
        className="flex w-full justify-center"
      >
        <UsersPagination
          currentPage={currentPage}
          totalPages={totalPages}
          setCurrentPage={setCurrentPage}
        />
      </nav>

      <InstallationKitDialog
        open={isFormDialogOpen}
        onOpenChange={setIsFormDialogOpen}
        kit={selectedKit || undefined}
        onSuccess={handleFormSuccess}
      />

      <InstallationKitDetailsDialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        kitDetails={selectedKit}
      />

      {/* Modal de confirmación para eliminar */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteDialogOpen(false);
            setKitToDelete(null);
          }
        }}
        onConfirm={confirmDelete}
        title="¿Eliminar kit de instalación?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        isLoading={deleteKitMutation.isPending}
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el kit de instalación{" "}
          <span className="font-semibold text-foreground">
            {kitToDelete?.name}
          </span>
          .
        </p>
      </ConfirmDialog>

      {/* Modal de confirmación para activar/desactivar */}
      <ConfirmDialog
        open={toggleStatusDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setToggleStatusDialogOpen(false);
            setKitToToggle(null);
          }
        }}
        onConfirm={confirmToggleStatus}
        title={`¿${kitToToggle?.status === "active" ? "Desactivar" : "Activar"} kit de instalación?`}
        description="Confirmación de cambio de estado"
        icon={
          kitToToggle?.status === "active" ? (
            <PowerOff className="h-5 w-5" />
          ) : (
            <Power className="h-5 w-5" />
          )
        }
        variant={kitToToggle?.status === "active" ? "warning" : "success"}
        confirmLabel={
          kitToToggle?.status === "active" ? "Desactivar" : "Activar"
        }
        cancelLabel="Cancelar"
        isLoading={toggleStatusMutation.isPending}
      >
        <p>
          Estás a punto de{" "}
          {kitToToggle?.status === "active" ? "desactivar" : "activar"} el kit
          de instalación{" "}
          <span className="font-semibold text-foreground">
            {kitToToggle?.name}
          </span>
          .{" "}
          {kitToToggle?.status === "active"
            ? "El kit ya no estará disponible para venta."
            : "El kit estará disponible para venta."}
        </p>
      </ConfirmDialog>
    </div>
  );
}
