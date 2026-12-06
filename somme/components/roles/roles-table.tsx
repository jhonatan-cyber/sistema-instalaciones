"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Shield, Users, Calendar, Eye, Pencil, Power, PowerOff, Trash2, CheckCircle2 } from "lucide-react";
import { capitalizeWords } from "@/lib/format-utils";
import { RolesMobileView } from "./roles-mobile-view";
import type { RoleWithCount } from "@/types/roles";

interface RolesTableProps {
  roles: RoleWithCount[];
  isLoading: boolean;
  onViewDetails: (role: RoleWithCount) => void;
  onEditRole: (role: RoleWithCount) => void;
  onToggleRoleStatus: (role: RoleWithCount) => void;
  onDeleteRole: (role: RoleWithCount) => void;
}

export function RolesTable({
  roles,
  isLoading,
  onViewDetails,
  onEditRole,
  onToggleRoleStatus,
  onDeleteRole,
}: RolesTableProps) {
  if (isLoading) {
    return (
      <>
        <TableSkeleton />
        <RolesMobileView
          roles={[]}
          isLoading={true}
          onViewDetails={onViewDetails}
          onEditRole={onEditRole}
          onToggleRoleStatus={onToggleRoleStatus}
          onDeleteRole={onDeleteRole}
        />
      </>
    );
  }

  if (roles.length === 0) {
    return (
      <>
        <EmptyState />
        <RolesMobileView
          roles={[]}
          isLoading={false}
          onViewDetails={onViewDetails}
          onEditRole={onEditRole}
          onToggleRoleStatus={onToggleRoleStatus}
          onDeleteRole={onDeleteRole}
        />
      </>
    );
  }

  return (
    <>
      {/* Vista de escritorio */}
      <div className="hidden md:block rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Usuarios</TableHead>
              <TableHead>Fecha de Creación</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {roles.map((role) => (
              <TableRow key={role.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    {capitalizeWords(role.name)}
                  </div>
                </TableCell>
                <TableCell>
                  <UserCountBadge count={role.userCount || 0} />
                </TableCell>
                <TableCell>
                  <FormattedDate date={role.createdAt} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={role.status || "active"} />
                </TableCell>
                <TableCell className="text-right">
                  <ActionButtons
                    role={role}
                    onViewDetails={onViewDetails}
                    onEditRole={onEditRole}
                    onToggleRoleStatus={onToggleRoleStatus}
                    onDeleteRole={onDeleteRole}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Vista móvil */}
      <RolesMobileView
        roles={roles}
        isLoading={false}
        onViewDetails={onViewDetails}
        onEditRole={onEditRole}
        onToggleRoleStatus={onToggleRoleStatus}
        onDeleteRole={onDeleteRole}
      />
    </>
  );
}

function TableSkeleton() {
  return (
    <div className="hidden md:block rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Usuarios</TableHead>
            <TableHead>Fecha de Creación</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell><div className="h-4 w-24 bg-muted rounded animate-pulse" /></TableCell>
              <TableCell><div className="h-4 w-12 bg-muted rounded animate-pulse" /></TableCell>
              <TableCell><div className="h-4 w-32 bg-muted rounded animate-pulse" /></TableCell>
              <TableCell><div className="h-4 w-16 bg-muted rounded animate-pulse" /></TableCell>
              <TableCell className="text-right"><div className="h-8 w-32 bg-muted rounded animate-pulse ml-auto" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="hidden md:block text-center py-12">
      <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
      <h3 className="text-lg font-semibold mb-2">No hay roles</h3>
      <p className="text-muted-foreground">No se encontraron roles en el sistema.</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isActive = status === "active";
  
  return (
    <Badge
      variant={isActive ? "default" : "secondary"}
      className={`text-xs font-semibold flex items-center gap-1 w-fit ${
        isActive
          ? "bg-green-500 hover:bg-green-600 text-white"
          : "bg-gray-500 hover:bg-gray-600 text-white"
      }`}
    >
      {isActive && <CheckCircle2 className="h-3 w-3" />}
      {isActive ? "Activo" : "Inactivo"}
    </Badge>
  );
}

function UserCountBadge({ count }: { count: number }) {
  return (
    <Badge variant="outline" className="text-sm">
      <Users className="h-3 w-3 mr-1" />
      {count} usuario{count !== 1 ? "s" : ""}
    </Badge>
  );
}

function FormattedDate({ date }: { date?: string | Date }) {
  return (
    <div className="text-sm text-muted-foreground">
      {new Date(date || new Date()).toLocaleDateString("es-ES", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}
    </div>
  );
}

function ActionButtons({
  role,
  onViewDetails,
  onEditRole,
  onToggleRoleStatus,
  onDeleteRole,
}: {
  role: RoleWithCount;
  onViewDetails: (role: RoleWithCount) => void;
  onEditRole: (role: RoleWithCount) => void;
  onToggleRoleStatus: (role: RoleWithCount) => void;
  onDeleteRole: (role: RoleWithCount) => void;
}) {
  const isActive = (role.status || "active") === "active";

  return (
    <div className="flex items-center justify-end gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewDetails(role)}
            className="h-8 w-8 p-0 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Ver detalles</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEditRole(role)}
            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
          >
            <Pencil className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Editar rol</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onToggleRoleStatus(role)}
            className={`h-8 w-8 p-0 ${
              isActive 
                ? "text-orange-600 hover:text-orange-700 hover:bg-orange-50" 
                : "text-green-600 hover:text-green-700 hover:bg-green-50"
            }`}
          >
            {isActive ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {isActive ? "Desactivar rol" : "Activar rol"}
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDeleteRole(role)}
            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Eliminar rol</TooltipContent>
      </Tooltip>
    </div>
  );
}
