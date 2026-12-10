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
import { Pencil, Trash2, Eye, CreditCard } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import type { Payroll } from "@/lib/types";

const getPayrollTypeLabel = (type: string) => {
    const types: Record<string, string> = {
        monthly: "Mensual",
        biweekly: "Quincenal",
        weekly: "Semanal",
        extra: "Extraordinaria",
    };
    return types[type] || type;
};

interface PayrollsTableProps {
    payrolls: Payroll[];
    isLoading: boolean;
    search: string;
    onEdit: (payroll: Payroll) => void;
    onDelete: (payroll: Payroll) => void;
    onView: (payroll: Payroll) => void;
    onPay?: (payroll: Payroll) => void;
    canEdit: boolean;
    canDelete: boolean;
    canViewDetails: boolean;
    canToggleStatus: boolean;
}

export function PayrollsTable({
    payrolls,
    isLoading,
    search,
    onEdit,
    onDelete,
    onView,
    onPay,
    canEdit,
    canDelete,
    canViewDetails,
    canToggleStatus,
}: PayrollsTableProps) {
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

    const STATUS_LABELS: Record<string, string> = {
        pending: "Pendiente",
        approved: "Aprobada",
        paid: "Pagada",
    };

    const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline"> = {
        pending: "secondary",
        approved: "outline",
        paid: "default",
    };

    return (
        <div className="rounded-lg border bg-card shadow-sm hidden md:block">
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Periodo</TableHead>
                            <TableHead>Empleado</TableHead>
                            <TableHead>Tipo</TableHead>
                            <TableHead className="text-right">Días</TableHead>
                            <TableHead className="text-right">Horas</TableHead>
                            <TableHead className="text-right">Bruto</TableHead>
                            <TableHead className="text-right">Neto</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={9} className="text-center py-8">
                                Cargando...
                            </TableCell>
                        </TableRow>
                    ) : payrolls.length === 0 ? (
                        <TableRow>
                            <TableCell
                                colSpan={9}
                                className="text-center py-8 text-muted-foreground"
                            >
                                {search
                                    ? "No se encontraron planillas que coincidan con tu búsqueda"
                                    : "No hay planillas registradas"}
                            </TableCell>
                        </TableRow>
                    ) : (
                        payrolls.map((payroll) => (
                            <TableRow key={payroll.id} className="hover:bg-muted/5">
                                <TableCell className="font-medium">
                                    <div className="flex flex-col">
                                        <span>{formatDate(payroll.periodStart)}</span>
                                        <span className="text-xs text-muted-foreground">
                                            {formatDate(payroll.periodEnd)}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {payroll.user
                                        ? highlightText(`${payroll.user.firstName} ${payroll.user.lastName}`)
                                        : "Usuario desconocido"}
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline">
                                        {getPayrollTypeLabel(payroll.type)}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right text-sm">
                                    {(() => {
                                        const start = new Date(payroll.periodStart);
                                        const end = new Date(payroll.periodEnd);
                                        const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                                        return days;
                                    })()}
                                </TableCell>
                                <TableCell className="text-right text-sm">
                                    {payroll.hoursWorked.toFixed(1)}h
                                </TableCell>
                                <TableCell className="text-right text-muted-foreground">
                                    {formatCurrency(payroll.grossPay)}
                                </TableCell>
                                <TableCell className="text-right font-semibold">
                                    {formatCurrency(payroll.netPay)}
                                </TableCell>
                                <TableCell>
                                    <Badge variant={STATUS_VARIANTS[payroll.status] ?? "secondary"}>
                                        {STATUS_LABELS[payroll.status] ?? payroll.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        {payroll.status === "pending" && canToggleStatus && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="border-blue-600 text-blue-600 hover:bg-blue-50 rounded-full"
                                                onClick={() => onEdit(payroll)}
                                            >
                                                Aprobar
                                            </Button>
                                        )}
                                        {payroll.status === "approved" && onPay && canToggleStatus && (
                                            <Button
                                                size="sm"
                                                className="bg-green-600 hover:bg-green-700 text-white rounded-full"
                                                onClick={() => onPay(payroll)}
                                            >
                                                <CreditCard className="h-4 w-4 mr-1" />
                                                Pagar
                                            </Button>
                                        )}
                                        {canViewDetails && (
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-purple-600 hover:bg-purple-50"
                                                        onClick={() => onView(payroll)}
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
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-blue-600 hover:bg-blue-50"
                                                        onClick={() => onEdit(payroll)}
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Editar planilla</p>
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
                                                        onClick={() => onDelete(payroll)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Eliminar planilla</p>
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
        </div>
    );
}
