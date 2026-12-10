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
import { Pencil, Trash2, Power, PowerOff, MoreVertical, Building2, Phone, Mail, MapPin } from "lucide-react";
import type { Branch } from "@/lib/types";

interface BranchesMobileViewProps {
  branches: Branch[];
  isLoading: boolean;
  emptyMessage?: string;
  onEdit: (branch: Branch) => void;
  onDelete: (branch: Branch) => void;
  onToggleActive: (branch: Branch, nextActive: boolean) => void;
}

export function BranchesMobileView({
  branches,
  isLoading,
  emptyMessage = "No se encontraron sucursales",
  onEdit,
  onDelete,
  onToggleActive,
}: BranchesMobileViewProps) {
  return (
    <div className="md:hidden space-y-3">
      {isLoading ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Cargando...</p>
          </CardContent>
        </Card>
      ) : branches.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">{emptyMessage}</p>
          </CardContent>
        </Card>
      ) : (
        branches.map((branch) => (
          <Card key={branch.id} className="border-2 hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-semibold text-base truncate">{branch.name}</h3>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge
                      className={
                        branch.active
                          ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }
                    >
                      {branch.active ? (
                        <>
                          <Power className="h-3 w-3 mr-1" />
                          Activa
                        </>
                      ) : (
                        <>
                          <PowerOff className="h-3 w-3 mr-1" />
                          Inactiva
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
                    <DropdownMenuItem 
                      onClick={() => onEdit(branch)}
                      className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                    >
                      <Pencil className="h-4 w-4 mr-2 text-blue-600" />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onToggleActive(branch, !branch.active)}
                      className={branch.active ? "text-amber-600 focus:text-amber-700 focus:bg-amber-50 dark:focus:bg-amber-900/20" : "text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50 dark:focus:bg-emerald-900/20"}
                    >
                      {branch.active ? (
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
                    <DropdownMenuItem
                      onClick={() => onDelete(branch)}
                      variant="destructive"
                      className="text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20"
                    >
                      <Trash2 className="h-4 w-4 mr-2 text-red-600" />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="space-y-2 mb-3">
                {branch.address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground line-clamp-1">{branch.address}</span>
                  </div>
                )}
                {branch.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground">{branch.phone}</span>
                  </div>
                )}
                {branch.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground line-clamp-1">{branch.email}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t">
                <span className="text-sm text-muted-foreground">Estado de la sucursal</span>
                <Badge
                  variant={branch.active ? "default" : "secondary"}
                  className={
                    branch.active
                      ? "bg-emerald-500 hover:bg-emerald-600"
                      : "bg-slate-500 hover:bg-slate-600"
                  }
                >
                  {branch.active ? "Operativa" : "No operativa"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
