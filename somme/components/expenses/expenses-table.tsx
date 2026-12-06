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
import { Pencil, Trash2, Eye } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/format-utils";
import type { Expense } from "@/lib/types";

interface ExpensesTableProps {
    expenses: Expense[];
    isLoading: boolean;
    search: string;
    onEdit: (expense: Expense) => void;
    onDelete: (expense: Expense) => void;
    onView: (expense: Expense) => void;
}

export function ExpensesTable({
    expenses,
    isLoading,
    search,
    onEdit,
    onDelete,
    onView,
}: ExpensesTableProps) {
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
        <div className="rounded-lg border bg-card shadow-sm hidden md:block">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Fecha y Hora</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead>Sucursal</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center py-8">
                                Cargando...
                            </TableCell>
                        </TableRow>
                    ) : expenses.length === 0 ? (
                        <TableRow>
                            <TableCell
                                colSpan={6}
                                className="text-center py-8 text-muted-foreground"
                            >
                                {search
                                    ? "No se encontraron gastos que coincidan con tu búsqueda"
                                    : "No hay gastos registrados"}
                            </TableCell>
                        </TableRow>
                    ) : (
                        expenses.map((expense) => (
                            <TableRow key={expense.id} className="hover:bg-muted/5">
                                <TableCell className="font-medium">
                                    {formatDateTime(expense.date)}
                                </TableCell>
                                <TableCell>
                                    <div className="max-w-xs truncate">
                                        {highlightText(expense.description)}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline">{expense.category}</Badge>
                                </TableCell>
                                <TableCell>
                                    <span className="text-sm text-muted-foreground">
                                        {expense.branchName || "Sin sucursal"}
                                    </span>
                                </TableCell>
                                <TableCell className="text-right font-semibold text-red-600">
                                    {formatCurrency(expense.amount)}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-purple-600 hover:bg-purple-50"
                                                    onClick={() => onView(expense)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Ver detalles</p>
                                            </TooltipContent>
                                        </Tooltip>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-blue-600 hover:bg-blue-50"
                                                    onClick={() => onEdit(expense)}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Editar gasto</p>
                                            </TooltipContent>
                                        </Tooltip>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-red-600 hover:bg-red-50"
                                                    onClick={() => onDelete(expense)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Eliminar gasto</p>
                                            </TooltipContent>
                                        </Tooltip>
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
