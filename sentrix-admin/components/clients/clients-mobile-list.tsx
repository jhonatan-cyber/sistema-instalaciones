"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DollarSign, MapPin, MoreVertical, Pencil, Phone, Trash2, User, IdCard, Power, PowerOff } from "lucide-react";
import type { Client } from "@/lib/types";
import { capitalizeWords, formatCurrency } from "@/lib/format-utils";

interface ClientsMobileListProps {
  clients: Client[];
  isLoading: boolean;
  search: string;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
  onToggleActive: (client: Client, nextActive: boolean) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canToggleStatus?: boolean;
  canViewDetails?: boolean;
}

export function ClientsMobileList({
  clients,
  isLoading,
  search,
  onEdit,
  onDelete,
  onToggleActive,
  canEdit = true,
  canDelete = true,
  canToggleStatus = true,
  
}: ClientsMobileListProps) {
  const highlightText = (text: string) => {
    if (!search) return text;
    const parts = text.split(new RegExp(`(${search})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === search.toLowerCase() ? (
        <mark key={i} className="bg-yellow-200 rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="md:hidden space-y-3">
      {isLoading ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Cargando clientes...</p>
          </CardContent>
        </Card>
      ) : clients.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">
              {search ? "No se encontraron clientes que coincidan con tu búsqueda" : "No hay clientes registrados"}
            </p>
          </CardContent>
        </Card>
      ) : (
        clients.map((client) => (
          <Card key={client.id} className="border-2 hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-semibold text-base truncate">
                      {highlightText(`${capitalizeWords(client.firstName)} ${capitalizeWords(client.lastName)}`)}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge
                      variant={client.active ? "default" : "secondary"}
                      className={
                        client.active
                          ? "bg-emerald-500 hover:bg-emerald-600"
                          : "bg-slate-500 hover:bg-slate-600"
                      }
                    >
                      {client.active ? (
                        <>
                          <Power className="h-3 w-3 mr-1" />
                          Activo
                        </>
                      ) : (
                        <>
                          <PowerOff className="h-3 w-3 mr-1" />
                          Inactivo
                        </>
                      )}
                    </Badge>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Más acciones"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {canEdit && (
                      <DropdownMenuItem
                        onClick={() => onEdit(client)}
                        className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                      >
                        <Pencil className="h-4 w-4 mr-2 text-blue-600" />
                        Editar
                      </DropdownMenuItem>
                    )}
                    {canToggleStatus && (
                      <DropdownMenuItem
                        onClick={() => onToggleActive(client, !client.active)}
                        className={
                          client.active
                            ? "text-amber-600 focus:text-amber-700 focus:bg-amber-50 dark:focus:bg-amber-900/20"
                            : "text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50 dark:focus:bg-emerald-900/20"
                        }
                      >
                        {client.active ? (
                          <>
                            <PowerOff className="h-4 w-4 mr-2 text-amber-600" />
                            Desactivar
                          </>
                        ) : (
                          <>
                            <Power className="h-4 w-4 mr-2 text-emerald-600" />
                            Activar
                          </>
                        )}
                      </DropdownMenuItem>
                    )}
                    {canDelete && (
                      <DropdownMenuItem
                        onClick={() => onDelete(client)}
                        variant="destructive"
                        className="text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20"
                      >
                        <Trash2 className="h-4 w-4 mr-2 text-red-600" />
                        Eliminar
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="space-y-2 mb-3">
                {client.ci && (
                  <div className="flex items-center gap-2 text-sm">
                    <IdCard className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground font-mono">
                      {highlightText(client.ci)}
                    </span>
                  </div>
                )}
                {client.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground">
                      {highlightText(client.phone)}
                    </span>
                  </div>
                )}
                {client.address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground line-clamp-1">
                      {highlightText(capitalizeWords(client.address))}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t">
                <span className="text-sm text-muted-foreground">Total Compras</span>
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-purple-600" />
                  <span className="text-lg font-bold text-purple-600">
                    {formatCurrency(client.totalPurchases)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
