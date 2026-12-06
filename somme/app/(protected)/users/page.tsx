"use client"

import { useState, useEffect, useCallback } from "react"
import { Plus, AlertTriangle, Trash2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { formatNumber } from "@/lib/format-utils"
import { UserDetailsDialog } from "@/components/users/user-details-dialog"
import { UsersStats } from "@/components/users/users-stats"
import { UsersFilters } from "@/components/users/users-filters"
import { UsersTable } from "@/components/users/users-table"
import { UsersMobileView } from "@/components/users/users-mobile-view"
import { UserDialog } from "@/components/users/user-form-dialog"
import { UsersPagination } from "@/components/users/users-pagination"
import { PayrollSettingsDialog } from "@/components/payrolls/payroll-settings-dialog"
import { User } from "@/lib/types"
import { capitalizeWords, capitalizeFirst } from "@/lib/format-utils"
import { useAuth } from "@/lib/auth-context"
import { usePermissions } from "@/hooks/use-permissions"
import { apiFetchJson, getApiUrl } from "@/lib/api-config"
import { NoPermission } from "@/components/common/no-permission"
import { useUsersManagement } from "@/hooks/use-users-management"

interface UserWithDetails extends User {
  roleDetails?: {
    id: string
    name: string
    description?: string | null
  }
}

export default function UsersPage() {
  const { user } = useAuth()
  const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions()

  const {
    users,
    isLoading,
    searchQuery,
    statusFilter,
    itemsPerPage,
    currentPage,
    isDialogOpen,
    selectedUser,
    userToDelete,
    userToToggle,
    isTogglingStatus,
    detailsOpen,
    userDetails,
    isLoadingDetails,
    payrollSettingsOpen,
    paginatedUsers,
    totalPages,
    setSearchQuery,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setIsDialogOpen,
    setSelectedUser,
    setUserToDelete,
    setUserToToggle,
    setDetailsOpen,
    setUserDetails,
    setPayrollSettingsOpen,
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleToggleStatus,
    handleViewDetails,
    handleFormSuccess,
  } = useUsersManagement()

  const [payrollUser, setPayrollUser] = useState<User | null>(null)

  const handleOpenPayrollSettings = useCallback((user: User) => {
    setPayrollUser(user)
    setPayrollSettingsOpen(true)
  }, [])

  const handleToggleUserStatus = useCallback((user: User) => {
    const newStatus = user.status === "active" ? false : true
    handleToggleStatus(user, newStatus)
  }, [handleToggleStatus])

  const handleClosePayrollSettings = useCallback(() => {
    setPayrollUser(null)
    setPayrollSettingsOpen(false)
  }, [])

  // Verificar permisos
  if (!canView("users")) {
    return <NoPermission />
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Usuarios</h1>
          <p className="text-muted-foreground">
            Gestiona los usuarios del sistema y sus permisos
          </p>
        </div>
        {canCreate("users") && (
          <Button onClick={handleNew} className="rounded-full w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Usuario
          </Button>
        )}
      </div>

      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <UsersStats users={users} />
      </div>

      <UsersFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={setItemsPerPage}
      />

      <UsersTable
        users={paginatedUsers}
        isLoading={isLoading}
        onViewDetails={handleViewDetails}
        onEditUser={handleEdit}
        onToggleUserStatus={handleToggleUserStatus}
        onDeleteUser={handleDelete}
        onConfigurePayroll={handleOpenPayrollSettings}
        canEdit={canEdit("users")}
        canDelete={canDelete("users")}
        canViewDetails={canViewDetails("users")}
        canToggleStatus={canToggleStatus("users")}
      />

      <UsersMobileView
        users={paginatedUsers}
        isLoading={isLoading}
        onViewDetails={handleViewDetails}
        onEditUser={handleEdit}
        onToggleUserStatus={handleToggleUserStatus}
        onDeleteUser={handleDelete}
        canEdit={canEdit("users")}
        canDelete={canDelete("users")}
        canViewDetails={canViewDetails("users")}
        canToggleStatus={canToggleStatus("users")}
      />

      <UsersPagination
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={setCurrentPage}
      />

      <UserDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        user={selectedUser}
        onSuccess={handleFormSuccess}
      />

      <UserDetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        userDetails={userDetails}
        isLoadingDetails={isLoadingDetails}
      />

      <ConfirmDialog
        open={!!userToDelete}
        onOpenChange={(open) => !open && setUserToDelete(null)}
        onConfirm={confirmDelete}
        title="¿Eliminar usuario permanentemente?"
        description="Confirmación de eliminación permanente"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar permanentemente"
        cancelLabel="Cancelar"
      >
        <div className="space-y-3">
          <p>
            Esta acción <strong>no se puede deshacer</strong>. Se eliminará permanentemente el usuario{" "}
            <span className="font-semibold text-foreground">
              {userToDelete ? `${userToDelete.firstName} ${userToDelete.lastName}` : ""}
            </span>{" "}
            y <strong>todos sus datos asociados</strong>.
          </p>
          
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-3">
            <p className="text-sm text-red-800 dark:text-red-200 font-medium mb-2">
              ¡Advertencia! Se eliminarán permanentemente:
            </p>
            <ul className="text-xs text-red-700 dark:text-red-300 space-y-1 list-disc list-inside">
              <li>Configuración de nómina y registros salariales</li>
              <li>Registros de asistencia y cheques de entrada/salida</li>
              <li>Ventas, compras y cotizaciones realizadas</li>
              <li>Instalaciones asignadas y completadas</li>
              <li>Comisiones y registros financieros</li>
              <li>Registros de caja y auditorías</li>
              <li>Movimientos de inventario y vehículos</li>
              <li>Notificaciones y actividad del usuario</li>
              <li>Configuración de sesión y preferencias</li>
            </ul>
          </div>
          
          <p className="text-sm text-muted-foreground">
            Si solo quieres desactivar el usuario temporalmente, considera usar la opción "Desactivar" en su lugar.
          </p>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!userToToggle}
        onOpenChange={(open) => !open && setUserToToggle(null)}
        onConfirm={() => {
          if (userToToggle) {
            const newStatus = userToToggle.status === "active" ? false : true
            handleToggleStatus(userToToggle, newStatus)
          }
        }}
        isLoading={isTogglingStatus}
        title={userToToggle?.status === "active" ? "¿Desactivar usuario?" : "¿Activar usuario?"}
        description={userToToggle?.status === "active" ? "Confirmación de desactivación" : "Confirmación de activación"}
        icon={userToToggle?.status === "active" ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
        variant={userToToggle?.status === "active" ? "warning" : "success"}
        confirmLabel={isTogglingStatus ? (userToToggle?.status === "active" ? "Desactivando..." : "Activando...") : (userToToggle?.status === "active" ? "Desactivar" : "Activar")}
        cancelLabel="Cancelar"
      >
        {userToToggle?.status === "active" ? (
          <p>
            Se desactivará el usuario{" "}
            <span className="font-semibold text-foreground">
              {userToToggle ? `${userToToggle.firstName} ${userToToggle.lastName}` : ""}
            </span>
            . Podrás volver a activarlo más adelante.
          </p>
        ) : (
          <p>
            Se activará el usuario{" "}
            <span className="font-semibold text-foreground">
              {userToToggle ? `${userToToggle.firstName} ${userToToggle.lastName}` : ""}
            </span>
            .
          </p>
        )}
      </ConfirmDialog>

      <PayrollSettingsDialog
        open={payrollSettingsOpen}
        onOpenChange={handleClosePayrollSettings}
        userId={payrollUser?.id || ""}
      />
    </div>
  )
}
