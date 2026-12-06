"use client";

import { useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate, formatDateTime, formatTime } from "@/lib/format-utils";
import type { Payroll, Attendance } from "@/lib/types";
import { Clock, Loader2 } from "lucide-react";
import { apiFetchJson } from "@/lib/api-config";
import { Button } from "@/components/ui/button";

const getPayrollTypeLabel = (type: string) => {
    const types: Record<string, string> = {
        monthly: "Mensual",
        biweekly: "Quincenal",
        weekly: "Semanal",
        extra: "Extraordinaria",
    };
    return types[type] || type;
};

interface PayrollDetailsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    payroll: Payroll | null;
}

export function PayrollDetailsDialog({
    open,
    onOpenChange,
    payroll,
}: PayrollDetailsDialogProps) {
    const [attendances, setAttendances] = useState<Attendance[]>([]);
    const [isLoadingAttendances, setIsLoadingAttendances] = useState(false);

    useEffect(() => {
        async function fetchAttendances() {
            if (!payroll || !open) return;

            setIsLoadingAttendances(true);
            try {
                const data = await apiFetchJson<Attendance[]>(
                    `/api/attendances?userId=${payroll.userId}&startDate=${payroll.periodStart}&endDate=${payroll.periodEnd}`
                );
                setAttendances(data);
            } catch (error) {
                setAttendances([]);
            } finally {
                setIsLoadingAttendances(false);
            }
        }

        fetchAttendances();
    }, [payroll, open]);

    if (!payroll) return null;

    // Calcular ganancia por día
    const calculateDailyEarnings = (attendance: Attendance) => {
        const hoursWorked = attendance.hoursWorked || 0;
        const standardHours = 8; // Esto debería venir de la configuración
        const regularHours = Math.min(hoursWorked, standardHours);
        const overtimeHours = Math.max(0, hoursWorked - standardHours);

        const dailyEarnings = (regularHours * payroll.hourlyRate) + (overtimeHours * payroll.overtimeRate);
        return dailyEarnings;
    };

    const incomeBreakdown = [
        { label: "Salario base", value: payroll.baseSalary },
        { label: "Horas trabajadas", value: payroll.hoursWorked * payroll.hourlyRate },
        { label: "Horas extra", value: payroll.overtimeHours * payroll.overtimeRate },
        { label: "Comisiones ventas", value: payroll.salesCommissions },
        { label: "Comisiones instalación", value: payroll.installCommissions },
        { label: "Bonos y asignaciones", value: payroll.bonuses },
    ].filter((item) => item.value && item.value !== 0);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-hidden p-0 flex flex-col">
                <DialogHeader className="px-6 pt-6 pb-4 border-b flex-shrink-0">
                    <DialogTitle className="text-xl font-semibold">Detalles de la Planilla</DialogTitle>
                </DialogHeader>

                <div className="modal-body-scroll space-y-5 overflow-y-auto px-6 py-4 flex-1">
                    {/* Información General */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 pb-4 border-b">
                        <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Empleado</p>
                            <p className="font-semibold">
                                {payroll.user
                                    ? `${payroll.user.firstName} ${payroll.user.lastName}`
                                    : "Usuario desconocido"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Periodo</p>
                            <p className="font-medium text-sm">
                                {formatDate(payroll.periodStart)} - {formatDate(payroll.periodEnd)}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Tipo</p>
                            <Badge variant="outline">
                                {getPayrollTypeLabel(payroll.type)}
                            </Badge>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Estado</p>
                            <Badge
                                variant={
                                    payroll.status === "paid"
                                        ? "default"
                                        : payroll.status === "approved"
                                            ? "outline"
                                            : "secondary"
                                }
                            >
                                {payroll.status === "paid"
                                    ? "Pagada"
                                    : payroll.status === "approved"
                                        ? "Aprobada"
                                        : "Pendiente"}
                            </Badge>
                        </div>
                    </div>

                    {/* Resumen Financiero */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Resumen Financiero</h4>
                        <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-lg p-4 space-y-2 border-2 border-green-200 dark:border-green-800">
                            {incomeBreakdown.length > 0 && incomeBreakdown.map((item) => (
                                <div className="flex justify-between items-center text-sm" key={item.label}>
                                    <span className="text-muted-foreground">{item.label}</span>
                                    <span className="font-medium">{formatCurrency(item.value)}</span>
                                </div>
                            ))}
                            <div className="flex justify-between items-center pt-2 border-t border-green-200 dark:border-green-800">
                                <span className="text-sm font-medium">Ingreso Bruto</span>
                                <span className="font-semibold">{formatCurrency(payroll.grossPay)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">Deducciones</span>
                                <span className="font-medium text-red-600">-{formatCurrency(payroll.deductions)}</span>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t border-green-200 dark:border-green-800">
                                <span className="font-semibold">Pago Neto</span>
                                <span className="text-2xl font-bold text-green-600">{formatCurrency(payroll.netPay)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Información de Pago */}
                    {payroll.status === "paid" && payroll.paymentDate && (
                        <div className="space-y-3 pt-4 border-t">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Información de Pago</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                                <div>
                                    <p className="text-xs text-muted-foreground mb-1">Fecha de pago</p>
                                    <p className="font-medium">
                                        {formatDate(payroll.paymentDate)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground mb-1">Método</p>
                                    <p className="font-medium">
                                        {payroll.paymentMethod === "bank_transfer"
                                            ? "Transferencia"
                                            : payroll.paymentMethod === "cash"
                                                ? "Efectivo"
                                                : payroll.paymentMethod === "check"
                                                    ? "Cheque"
                                                    : payroll.paymentMethod === "qr_wallet"
                                                        ? "QR / Billetera"
                                                        : payroll.paymentMethod}
                                    </p>
                                </div>
                                {payroll.paymentBankName && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">Banco</p>
                                        <p className="font-medium">{payroll.paymentBankName}</p>
                                    </div>
                                )}
                                {payroll.paymentAccountNumber && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">Cuenta</p>
                                        <p className="font-medium">{payroll.paymentAccountNumber}</p>
                                    </div>
                                )}
                                {payroll.paymentTransactionRef && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">Referencia</p>
                                        <p className="font-medium">{payroll.paymentTransactionRef}</p>
                                    </div>
                                )}
                                {payroll.paymentCheckNumber && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">Nº Cheque</p>
                                        <p className="font-medium">{payroll.paymentCheckNumber}</p>
                                    </div>
                                )}
                                {payroll.paymentWalletName && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">Billetera</p>
                                        <p className="font-medium">{payroll.paymentWalletName}</p>
                                    </div>
                                )}
                                {payroll.paymentWalletNumber && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">Nº Billetera</p>
                                        <p className="font-medium">{payroll.paymentWalletNumber}</p>
                                    </div>
                                )}
                                {payroll.paymentWalletReference && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">Referencia QR</p>
                                        <p className="font-medium">{payroll.paymentWalletReference}</p>
                                    </div>
                                )}
                            </div>
                            {payroll.paymentNotes && (
                                <div className="pt-2">
                                    <p className="text-xs text-muted-foreground mb-1">Notas</p>
                                    <p className="text-sm">{payroll.paymentNotes}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tabla de Asistencias */}
                    <div className="space-y-3 pt-4 border-t">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Detalle de Asistencias</h4>

                        {isLoadingAttendances ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                <span className="ml-2 text-sm text-muted-foreground">Cargando asistencias...</span>
                            </div>
                        ) : attendances.length === 0 ? (
                            <div className="text-center py-8 text-sm text-muted-foreground border rounded-lg">
                                No se encontraron registros de asistencia para este periodo
                            </div>
                        ) : (
                            <div className="border rounded-lg overflow-hidden">
                                <div className="max-h-96 overflow-y-auto">
                                    <Table>
                                        <TableHeader className="sticky top-0 bg-muted">
                                            <TableRow>
                                                <TableHead className="w-[100px]">Fecha</TableHead>
                                                <TableHead className="w-[80px]">Entrada</TableHead>
                                                <TableHead className="w-[80px]">Salida</TableHead>
                                                <TableHead className="w-[80px] text-right">Horas</TableHead>
                                                <TableHead className="w-[80px] text-right">H. Extra</TableHead>
                                                <TableHead className="text-right">Ganado</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {attendances.map((attendance) => {
                                                const hoursWorked = attendance.hoursWorked || 0;
                                                const standardHours = 8;
                                                const regularHours = Math.min(hoursWorked, standardHours);
                                                const overtimeHours = Math.max(0, hoursWorked - standardHours);
                                                const dailyEarnings = calculateDailyEarnings(attendance);

                                                return (
                                                    <TableRow key={attendance.id}>
                                                        <TableCell className="font-medium">
                                                            {formatDate(attendance.date)}
                                                        </TableCell>
                                                        <TableCell className="text-sm">
                                                            {attendance.checkIn
                                                                ? formatTime(attendance.checkIn)
                                                                : "-"}
                                                        </TableCell>
                                                        <TableCell className="text-sm">
                                                            {attendance.checkOut
                                                                ? formatTime(attendance.checkOut)
                                                                : "-"}
                                                        </TableCell>
                                                        <TableCell className="text-right text-sm">
                                                            {regularHours.toFixed(1)}h
                                                        </TableCell>
                                                        <TableCell className="text-right text-sm">
                                                            {overtimeHours > 0 ? (
                                                                <span className="text-orange-600 font-medium">
                                                                    {overtimeHours.toFixed(1)}h
                                                                </span>
                                                            ) : (
                                                                "-"
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right font-semibold text-green-600">
                                                            {formatCurrency(dailyEarnings)}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                            <TableRow className="bg-muted/50 font-semibold">
                                                <TableCell colSpan={3}>Total</TableCell>
                                                <TableCell className="text-right">
                                                    {attendances.reduce((sum, a) => sum + Math.min(a.hoursWorked || 0, 8), 0).toFixed(1)}h
                                                </TableCell>
                                                <TableCell className="text-right text-orange-600">
                                                    {attendances.reduce((sum, a) => sum + Math.max(0, (a.hoursWorked || 0) - 8), 0).toFixed(1)}h
                                                </TableCell>
                                                <TableCell className="text-right text-green-600">
                                                    {formatCurrency(attendances.reduce((sum, a) => sum + calculateDailyEarnings(a), 0))}
                                                </TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Descripción / Notas */}
                    {payroll.description && (
                        <div className="space-y-2 pt-4 border-t">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notas</h4>
                            <p className="text-sm text-muted-foreground">
                                {payroll.description}
                            </p>
                        </div>
                    )}

                    {/* Fecha de creación */}
                    <div className="text-xs text-muted-foreground pt-4 border-t">
                    Registrado el {formatDateTime(payroll.createdAt)}
                    </div>
                </div>

                <div className="flex justify-center pt-4 border-t px-6 pb-4 flex-shrink-0 bg-muted/30">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        className="min-w-[120px] rounded-full w-full sm:w-auto"
                    >
                        Cerrar
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
