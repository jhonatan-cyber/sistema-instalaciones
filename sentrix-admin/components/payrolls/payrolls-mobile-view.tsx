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
import { Pencil, Trash2, Eye, MoreVertical, Calendar, DollarSign, Tag, User, CreditCard } from "lucide-react";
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

interface PayrollsMobileViewProps {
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

export function PayrollsMobileView({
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
}: PayrollsMobileViewProps) {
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
            ) : payrolls.length === 0 ? (
                <Card>
                    <CardContent className="p-6 text-center">
                        <p className="text-muted-foreground">
                            {search
                                ? "No se encontraron planillas que coincidan con tu búsqueda"
                                : "No hay planillas registradas"}
                        </p>
                    </CardContent>
                </Card>
            ) : (
                payrolls.map((payroll) => (
                    <Card key={payroll.id} className="border-2 hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                        <span className="text-sm text-muted-foreground">
                                            {formatDate(payroll.periodStart)} - {formatDate(payroll.periodEnd)}
                                        </span>
                                    </div>
                                    <h3 className="font-semibold text-base truncate flex items-center gap-2">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        {payroll.user ? `${payroll.user.firstName} ${payroll.user.lastName}` : "Usuario desconocido"}
                                    </h3>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800">
                                        <Tag className="mr-1 h-3 w-3" />
                                        {getPayrollTypeLabel(payroll.type)}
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
                                                    onClick={() => onView(payroll)}
                                                    className="text-purple-600 focus:text-purple-700 focus:bg-purple-50 dark:focus:bg-purple-900/20"
                                                >
                                                    <Eye className="h-4 w-4 mr-2 text-purple-600" />
                                                    Ver detalles
                                                </DropdownMenuItem>
                                            )}
                                            {payroll.status === "approved" && onPay && canToggleStatus && (
                                                <DropdownMenuItem
                                                    onClick={() => onPay(payroll)}
                                                    className="text-green-600 focus:text-green-700 focus:bg-green-50 dark:focus:bg-green-900/20"
                                                >
                                                    <CreditCard className="h-4 w-4 mr-2 text-green-600" />
                                                    Procesar pago
                                                </DropdownMenuItem>
                                            )}
                                            {canEdit && (
                                                <DropdownMenuItem
                                                    onClick={() => onEdit(payroll)}
                                                    className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                                                >
                                                    <Pencil className="h-4 w-4 mr-2 text-blue-600" />
                                                    Editar
                                                </DropdownMenuItem>
                                            )}
                                            {canDelete && (
                                                <DropdownMenuItem
                                                    onClick={() => onDelete(payroll)}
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

                            <div className="flex flex-col gap-2 pt-3 border-t">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <DollarSign className="h-4 w-4" />
                                        <span>Bruto</span>
                                    </div>
                                    <span className="text-sm font-medium text-muted-foreground">
                                        {formatCurrency(payroll.grossPay)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-green-600">Neto</span>
                                    <span className="text-lg font-bold text-green-600">
                                        {formatCurrency(payroll.netPay)}
                                    </span>
                                </div>
                                <div className="flex justify-end">
                                    <Badge variant={
                                        payroll.status === "paid"
                                            ? "default"
                                            : payroll.status === "approved"
                                                ? "outline"
                                                : "secondary"
                                    }>
                                        {payroll.status === "paid"
                                            ? "Pagada"
                                            : payroll.status === "approved"
                                                ? "Aprobada"
                                                : "Pendiente"}
                                    </Badge>
                                </div>
                            </div>

                            {payroll.description && (
                                <div className="mt-3 pt-3 border-t">
                                    <p className="text-sm text-muted-foreground line-clamp-2">
                                        {highlightText(payroll.description)}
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
