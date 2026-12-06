"use client";

import { useState } from "react";
import { Trash2, Power, PowerOff } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { RolesHeader } from "@/components/roles/roles-header";
import { RoleDialog } from "@/components/roles/role-form-dialog";
import { RoleDetailsDialog } from "@/components/roles/role-details-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RolesStats } from "@/components/roles/roles-stats";
import { RolesFilters } from "@/components/roles/roles-filters";
import { RolesTable } from "@/components/roles/roles-table";
import {
  useRoles,
  useCreateRole,
  useUpdateRole,
  useDeleteRole,
  useToggleRoleStatus,
} from "@/hooks/roles/use-role";
import { Role } from "@/lib/types";
import { NoPermission } from "@/components/common/no-permission";

export default function RolesPage() {
  const { hasPermission } = useAuth();

  // Estado local para diálogos
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  // Estado para modales de confirmación
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [toggleStatusDialogOpen, setToggleStatusDialogOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const [roleToToggle, setRoleToToggle] = useState<Role | null>(null);

  // Estado para filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Hooks de React Query
  const { data: rolesData, isLoading } = useRoles({
    search: searchQuery || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    limit: itemsPerPage,
  });

  const createRoleMutation = useCreateRole();
  const updateRoleMutation = useUpdateRole();
  const deleteRoleMutation = useDeleteRole();
  const toggleStatusMutation = useToggleRoleStatus();

  // Manejadores de eventos
  const handleCreateRole = () => {
    setSelectedRole(null); // Limpiar rol al crear nuevo
    setIsFormDialogOpen(true);
  };

  const handleEditRole = (role: Role) => {
    setSelectedRole(role);
    setIsFormDialogOpen(true);
  };

  const handleViewDetails = async (role: Role) => {
    setSelectedRole(role);
    setIsDetailsDialogOpen(true);
  };

  const handleDeleteRole = (role: Role) => {
    setRoleToDelete(role);
    setDeleteDialogOpen(true);
  };

  const handleToggleStatus = (role: Role) => {
    setRoleToToggle(role);
    setToggleStatusDialogOpen(true);
  };

  const confirmDelete = () => {
    if (roleToDelete) {
      deleteRoleMutation.mutate(roleToDelete.id, {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          setRoleToDelete(null);
        }
      });
    }
  };

  const confirmToggleStatus = () => {
    if (roleToToggle) {
      toggleStatusMutation.mutate(roleToToggle.id, {
        onSuccess: () => {
          setToggleStatusDialogOpen(false);
          setRoleToToggle(null);
        }
      });
    }
  };

  const handleFormSuccess = () => {
    setIsFormDialogOpen(false);
    // Limpiar selectedRole después de un breve delay
    setTimeout(() => {
      setSelectedRole(null);
    }, 100);
  };

  if (!hasPermission("roles", "view")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-6">
      <RolesHeader onCreateRole={handleCreateRole} />

      <RolesStats roles={rolesData?.data || []} />

      <RolesFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={setItemsPerPage}
      />

      <RolesTable
        roles={rolesData?.data || []}
        isLoading={isLoading}
        onViewDetails={handleViewDetails}
        onEditRole={handleEditRole}
        onToggleRoleStatus={handleToggleStatus}
        onDeleteRole={handleDeleteRole}
      />

      <RoleDialog
        open={isFormDialogOpen}
        onOpenChange={setIsFormDialogOpen}
        role={selectedRole}
        onSuccess={handleFormSuccess}
      />

      <RoleDetailsDialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        roleDetails={selectedRole}
      />

      {/* Modal de confirmación para eliminar */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteDialogOpen(false);
            setRoleToDelete(null);
          }
        }}
        onConfirm={confirmDelete}
        title="¿Eliminar rol?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        isLoading={deleteRoleMutation.isPending}
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el rol{" "}
          <span className="font-semibold text-foreground">
            {roleToDelete?.name}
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
            setRoleToToggle(null);
          }
        }}
        onConfirm={confirmToggleStatus}
        title={roleToToggle?.status === "active" ? "¿Desactivar rol?" : "¿Activar rol?"}
        description={roleToToggle?.status === "active" ? "Confirmación de desactivación" : "Confirmación de activación"}
        icon={roleToToggle?.status === "active" ? <PowerOff className="h-5 w-5" /> : <Power className="h-5 w-5" />}
        variant={roleToToggle?.status === "active" ? "warning" : "success"}
        confirmLabel={toggleStatusMutation.isPending ? (roleToToggle?.status === "active" ? "Desactivando..." : "Activando...") : (roleToToggle?.status === "active" ? "Desactivar" : "Activar")}
        cancelLabel="Cancelar"
        isLoading={toggleStatusMutation.isPending}
      >
        {roleToToggle?.status === "active" ? (
          <p>
            Se desactivará el rol{" "}
            <span className="font-semibold text-foreground">
              {roleToToggle?.name}
            </span>
            . Podrás volver a activarlo más adelante.
          </p>
        ) : (
          <p>
            Se activará el rol{" "}
            <span className="font-semibold text-foreground">
              {roleToToggle?.name}
            </span>
            .
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
