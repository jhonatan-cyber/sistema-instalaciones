"use client";

import { usePermissionsManagement } from "@/hooks/use-permissions-management";
import { PermissionsHeader } from "@/components/permissions/permissions-header";
import { PermissionsModuleItem } from "@/components/permissions/permissions-module-item";
import { PermissionsLoading } from "@/components/permissions/permissions-loading";
import { PermissionsEmptyState } from "@/components/permissions/permissions-empty-state";

export default function PermissionsPage() {
  const {
    roles,
    selectedRole,
    setSelectedRole,
    permissions,
    moduleActions,
    isLoading,
    isSaving,
    expandedModules,
    selectedRoleData,
    totalPossiblePermissions,
    handleTogglePermission,
    handleToggleModule,
    handleSelectAll,
    toggleModuleExpansion,
    handleSave,
    MODULES,
  } = usePermissionsManagement();

  return (
    <div className="space-y-4 md:space-y-6 overflow-x-hidden">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Permisos Granulares
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Gestiona los permisos de acceso detallados para cada rol del sistema.
        </p>
      </div>

      <PermissionsHeader
        roles={roles}
        selectedRole={selectedRole}
        onRoleChange={setSelectedRole}
        onSave={handleSave}
        isSaving={isSaving}
        permissionsCount={permissions.length}
        totalPermissions={totalPossiblePermissions}
        roleDescription={selectedRoleData?.description || undefined}
        onSelectAll={handleSelectAll}
      />

      {isLoading ? (
        <PermissionsLoading />
      ) : selectedRole ? (
        <div className="space-y-4">
          {MODULES.map((module) => {
            const availableActions = moduleActions[module.id] || [];
            if (availableActions.length === 0) return null;

            return (
              <PermissionsModuleItem
                key={module.id}
                module={module}
                availableActions={availableActions}
                selectedPermissions={permissions}
                isExpanded={expandedModules[module.id]}
                onToggleExpansion={toggleModuleExpansion}
                onToggleModule={handleToggleModule}
                onTogglePermission={handleTogglePermission}
              />
            );
          })}
        </div>
      ) : (
        <PermissionsEmptyState />
      )}
    </div>
  );
}
