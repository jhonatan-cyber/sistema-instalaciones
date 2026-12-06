"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format-utils";
import { ModalLayout } from "@/components/ui/modal-layout";
import type { Expense } from "@/lib/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar, DollarSign, Tag, User, FileText, Receipt, Eye } from "lucide-react";

interface ExpenseDetailsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    expense: Expense | null;
}

export function ExpenseDetailsDialog({
    open,
    onOpenChange,
    expense,
}: ExpenseDetailsDialogProps) {
    if (!expense) return null;

    const details = [
        {
            icon: Calendar,
            label: "Fecha y Hora",
            value: format(new Date(expense.date), "dd 'de' MMMM 'de' yyyy 'a las' HH:mm", {
                locale: es,
            }),
        },
        {
            icon: DollarSign,
            label: "Monto",
            value: formatCurrency(expense.amount),
            highlight: true,
        },
        {
            icon: Tag,
            label: "Categoría",
            value: expense.category,
            badge: true,
        },
        {
            icon: User,
            label: "Responsable",
            value: expense.responsible
                ? `${expense.responsible.firstName} ${expense.responsible.lastName}`
                : "No asignado",
        },
        ...(expense.branchName
            ? [
                  {
                      icon: Receipt,
                      label: "Sucursal",
                      value: expense.branchName,
                  },
              ]
            : []),
    ];

    return (
        <ModalLayout
            open={open}
            onOpenChange={onOpenChange}
            title="Detalles del Gasto"
            description="Información completa del gasto registrado"
            icon={<Eye className="h-5 w-5" />}
            maxWidth="2xl"
            headerColor="danger"
            actions={[
                {
                    label: "Cerrar",
                    onClick: () => onOpenChange(false),
                    variant: "outline",
                    className: "min-w-[120px] rounded-full w-full sm:w-auto",
                },
            ]}
        >
            <div className="space-y-6">
                {/* Descripción principal */}
                <div className="bg-muted/50 rounded-lg p-4">
                    <h3 className="text-lg font-semibold text-center sm:text-left">
                        {expense.description}
                    </h3>
                </div>

                {/* Detalles en grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {details.map((detail, index) => {
                        const Icon = detail.icon;
                        return (
                            <div
                                key={index}
                                className="flex items-start gap-3 p-3 rounded-lg border bg-card"
                            >
                                <div className="p-2 bg-primary/10 rounded-lg">
                                    <Icon className="h-4 w-4 text-primary" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm text-muted-foreground">
                                        {detail.label}
                                    </p>
                                    {detail.badge ? (
                                        <Badge variant="outline" className="mt-1">
                                            {detail.value}
                                        </Badge>
                                    ) : (
                                        <p
                                            className={`font-semibold mt-1 ${detail.highlight ? "text-red-600 text-lg" : ""
                                                }`}
                                        >
                                            {detail.value}
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Notas */}
                {expense.notes && (
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <h4 className="font-semibold">Notas</h4>
                        </div>
                        <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                            {expense.notes}
                        </p>
                    </div>
                )}

                {/* Fecha de creación */}
                <div className="text-xs text-muted-foreground text-center pt-4 border-t">
                    Registrado el{" "}
                    {format(new Date(expense.createdAt), "dd/MM/yyyy 'a las' HH:mm", {
                        locale: es,
                    })}
                </div>
            </div>
        </ModalLayout>
    );
}
