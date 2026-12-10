"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CreditCard,
  Mail,
  MapPin,
  Phone,
  Shield,
  Eye,
  Pencil,
  Power,
  PowerOff,
  Trash2,
  DollarSign,
  Building,
} from "lucide-react";
import { capitalizeWords, capitalizeFirst, formatNumber } from "@/lib/format-utils";
import { User } from "@/lib/types";

interface UsersTableProps {
  users: User[];
  isLoading: boolean;
  onViewDetails: (user: User) => void;
  onEditUser: (user: User) => void;
  onToggleUserStatus: (user: User) => void;
  onDeleteUser: (user: User) => void;
  onConfigurePayroll?: (user: User) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canToggleStatus?: boolean;
  canViewDetails?: boolean;
  canActivate?: boolean;
  canDeactivate?: boolean;
}

export function UsersTable({
  users,
  isLoading,
  onViewDetails,
  onEditUser,
  onToggleUserStatus,
  onDeleteUser,
  onConfigurePayroll,
  canEdit = true,
  canDelete = true,
  canToggleStatus = true,
  canViewDetails = true,
  
  
}: UsersTableProps) {
  if (isLoading) {
    return (
      <div className="hidden md:block rounded-md border bg-card shadow-sm">
        <Table>
          <TableBody>
            <TableRow>
              <TableCell colSpan={10} className="h-24 text-center">
                Cargando usuarios...
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="hidden md:block rounded-md border bg-card shadow-sm">
        <Table>
          <TableBody>
            <TableRow>
              <TableCell
                colSpan={10}
                className="h-24 text-center text-muted-foreground"
              >
                No se encontraron usuarios.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="hidden md:block rounded-md border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="w-[200px]">Usuario</TableHead>
            <TableHead>CI</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Dirección</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Sucursal</TableHead>
            <TableHead>Sueldo</TableHead>
            <TableHead>Teléfono</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} className="hover:bg-muted/5">
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9 border">
                    <AvatarImage src={user.image || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary font-medium">
                      {capitalizeWords(user.firstName).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {capitalizeWords(user.firstName)} {capitalizeWords(user.lastName)}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5 font-mono text-sm">
                  <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                  {user.ci}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5 text-sm">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">{user.email}</span>
                </div>
              </TableCell>
              <TableCell>
                {user.address ? (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    <span className="truncate max-w-[150px]" title={user.address}>
                      {capitalizeFirst(user.address)}
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800">
                  <Shield className="mr-1 h-3 w-3" />
                  {user.role ? capitalizeWords(user.role) : "Sin rol"}
                </Badge>
              </TableCell>
              <TableCell>
                {user.role?.toLowerCase() === "admin" || user.role?.toLowerCase() === "administrador" ? (
                  <div className="flex items-center gap-1.5 text-sm">
                    <Building className="h-3.5 w-3.5 text-green-600" />
                    <Badge variant="outline" className="text-xs text-green-600 border-green-200 bg-green-50">
                      Todas
                    </Badge>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-sm">
                    <Building className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {user.branch ? user.branch.name : (user.branchId ? `Sucursal ID: ${user.branchId}` : "Sin asignar")}
                    </span>
                  </div>
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5">
                  <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                  {user.payrollSettings?.baseSalary ? (
                    <span className="font-medium text-green-600">
                      {formatNumber(user.payrollSettings.baseSalary)}
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs text-orange-600 border-orange-200">
                        Sin configurar
                      </Badge>
                      {onConfigurePayroll && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          onClick={() => onConfigurePayroll(user)}
                        >
                          Configurar
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {user.phone ? (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {user.phone}
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                <Badge
                  variant={user.status === "active" ? "default" : "secondary"}
                  className={
                    user.status === "active"
                      ? "bg-green-500 hover:bg-green-600"
                      : "bg-gray-500 hover:bg-gray-600"
                  }
                >
                  {user.status === "active" ? "Activo" : "Inactivo"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  {canViewDetails && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Ver detalles del usuario"
                          onClick={() => onViewDetails(user)}
                          className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-900/20"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Ver detalles</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                  {canEdit && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Editar usuario"
                          onClick={() => onEditUser(user)}
                          className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Editar usuario</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                  {canToggleStatus && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Cambiar estado del usuario"
                          onClick={() => onToggleUserStatus(user)}
                          className={`h-8 w-8 ${
                            user.status === "active"
                              ? "text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-900/20"
                              : "text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
                          }`}
                        >
                          {user.status === "active" ? (
                            <PowerOff className="h-4 w-4" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{user.status === "active" ? "Desactivar usuario" : "Activar usuario"}</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                  {canDelete && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Eliminar usuario"
                          onClick={() => onDeleteUser(user)}
                          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Eliminar usuario</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
