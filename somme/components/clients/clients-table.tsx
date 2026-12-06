"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DollarSign,
  Pencil,
  Trash2,
  User,
  Phone,
  MapPin,
  IdCard,
  Power,
  PowerOff,
  Eye,
} from "lucide-react";
import type { Client } from "@/lib/types";
import { capitalizeWords, formatCurrency } from "@/lib/format-utils";

interface ClientsTableProps {
  clients: Client[];
  isLoading: boolean;
  search: string;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
  onToggleActive: (client: Client, nextActive: boolean) => void;
  onView: (client: Client) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canToggleStatus?: boolean;
  canViewDetails?: boolean;
}

export function ClientsTable({
  clients,
  isLoading,
  search,
  onEdit,
  onDelete,
  onToggleActive,
  onView,
  canEdit = true,
  canDelete = true,
  canToggleStatus = true,
  canViewDetails = true,
}: ClientsTableProps) {
  return (
    <div className="hidden md:block rounded-md border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead>Nombre</TableHead>
            <TableHead>CI</TableHead>
            <TableHead>Teléfono</TableHead>
            <TableHead>Dirección</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Total Compras</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={7} className="h-24 text-center">
                Cargando clientes...
              </TableCell>
            </TableRow>
          ) : clients.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="h-24 text-center text-muted-foreground"
              >
                {search
                  ? "No se encontraron clientes"
                  : "No hay clientes registrados"}
              </TableCell>
            </TableRow>
          ) : (
            clients.map((client) => (
              <TableRow key={client.id} className="hover:bg-muted/5">
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {capitalizeWords(client.firstName)}{" "}
                      {capitalizeWords(client.lastName)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">
                  <div className="flex items-center gap-2">
                    <IdCard className="h-4 w-4 text-muted-foreground" />
                    <span>{client.ci || "-"}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {client.phone ? (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{client.phone}</span>
                    </div>
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {client.address ? (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{capitalizeWords(client.address)}</span>
                    </div>
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell>
                  {(() => {
                    const isActive = client.active;
                    const label = isActive ? "Activo" : "Inactivo";
                    const className = isActive
                      ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-700 border border-slate-200";
                    return <Badge className={className}>{label}</Badge>;
                  })()}
                </TableCell>
                <TableCell className="text-center font-semibold">
                  <div className="flex items-center justify-end gap-1.5">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span>{client.totalPurchases}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                     {canViewDetails && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-purple-600 hover:bg-purple-50"
                            onClick={() => onView(client)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Ver detalles</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {canToggleStatus && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className={
                              client.active
                                ? "text-amber-600 hover:bg-amber-50"
                                : "text-emerald-600 hover:bg-emerald-50"
                            }
                            onClick={() => onToggleActive(client, !client.active)}
                          >
                            <span className="sr-only">
                              {client.active
                                ? "Desactivar cliente"
                                : "Activar cliente"}
                            </span>
                            {client.active ? (
                              <PowerOff className="h-4 w-4" />
                            ) : (
                              <Power className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            {client.active
                              ? "Desactivar cliente"
                              : "Activar cliente"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {canEdit && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-blue-600 hover:bg-blue-50"
                            onClick={() => onEdit(client)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Editar cliente</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {canDelete && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => onDelete(client)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Eliminar cliente</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
