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
import { Pencil, Trash2, Eye, MoreVertical, Calendar, DollarSign, Tag } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import type { Expense } from "@/lib/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface ExpensesMobileViewProps {
  expenses: Expense[];
  isLoading: boolean;
  search: string;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  onView: (expense: Expense) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
}

export function ExpensesMobileView({
  expenses,
  isLoading,
  search,
  onEdit,
  onDelete,
  onView,
  canEdit,
  canDelete,
  canViewDetails,
}: ExpensesMobileViewProps) {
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
            <p className="text-muted-foreground">Cargando...</p>
          </CardContent>
        </Card>
      ) : expenses.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">
              {search
                ? "No se encontraron gastos que coincidan con tu búsqueda"
                : "No hay gastos registrados"}
            </p>
          </CardContent>
        </Card>
      ) : (
        expenses.map((expense) => (
          <Card key={expense.id} className="border-2 hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(expense.date), "dd/MM/yyyy HH:mm", { locale: es })}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base truncate">
                    {highlightText(expense.description)}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800">
                    <Tag className="mr-1 h-3 w-3" />
                    {expense.category}
                  </Badge>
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
                      {canViewDetails && (
                        <DropdownMenuItem 
                          onClick={() => onView(expense)}
                          className="text-purple-600 focus:text-purple-700 focus:bg-purple-50 dark:focus:bg-purple-900/20"
                        >
                          <Eye className="h-4 w-4 mr-2 text-purple-600" />
                          Ver detalles
                        </DropdownMenuItem>
                      )}
                      {canEdit && (
                        <DropdownMenuItem 
                          onClick={() => onEdit(expense)}
                          className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                        >
                          <Pencil className="h-4 w-4 mr-2 text-blue-600" />
                          Editar
                        </DropdownMenuItem>
                      )}
                      {canDelete && (
                        <DropdownMenuItem
                          onClick={() => onDelete(expense)}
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
              </div>

              <div className="flex items-center justify-between pt-3 border-t">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-red-600" />
                    <span className="text-lg font-bold text-red-600">
                      {formatCurrency(expense.amount)}
                    </span>
                  </div>
                  {expense.branchName && (
                    <span className="text-xs text-muted-foreground">
                      {expense.branchName}
                    </span>
                  )}
                </div>
              </div>

              {expense.notes && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {highlightText(expense.notes)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
