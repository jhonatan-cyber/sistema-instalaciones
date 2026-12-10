"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Wallet, Eye, Lock, DollarSign, Smartphone, CreditCard, ArrowRight } from "lucide-react";
import type { CashRecord } from "@/lib/types";
import { calculateCashOnHand } from "@/modules/cash/domain/cash-ledger";

interface CashCardProps {
    record: CashRecord;
    search: string;
    onView: (record: CashRecord) => void;
    onCloseCash: (record: CashRecord) => void;
    onCashClosed?: () => void;
}

export function CashCard({ record, onView, onCloseCash }: CashCardProps) {
    // ponytail: local helpers — different from shared formatCurrency (strips .00) and formatDate (month abbr)
    const formatCurrency = (amount: number) => {
        const formatted = new Intl.NumberFormat("es-BO", {
            style: "currency",
            currency: "BOB",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(amount);
        // Remove .00 decimals
        return formatted.replace(/\.00$/, "");
    };

    const formatDate = (date: Date | string) => {
        if (typeof date === 'string' && date.match(/^\d{4}-\d{2}-\d{2}$/)) {
            const [year, month, day] = date.split('-').map(Number);
            return new Date(year, month - 1, day).toLocaleDateString("es-BO", {
                year: "numeric",
                month: "short",
                day: "numeric",
            });
        }
        return new Date(date).toLocaleDateString("es-BO", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const isClosed = record.status === "closed";

    // ── Todos los valores de este componente provienen del ledger CashMovement ──
    // El repositorio (prisma-cash-record-query-repository) ya calcula estos campos
    // desde el ledger: cashIncome=efectivo, qrIncome, cardIncome, transferIncome,
    // cashExpenses=totalOutgoing. Los campos legacy en CashRecord son solo un
    // contenedor de conveniencia; la fuente de verdad es CashMovement.
    const totalIncome =
        (record.cashIncome || 0) +
        (record.qrIncome || 0) +
        (record.cardIncome || 0) +
        (record.transferIncome || 0);

    // Balance: para abiertas es expectedBalance del ledger, para cerradas es el saldo físico real
    // cashExpenses ya contiene totalOutgoing del ledger (no un acumulador legacy)
    const balance = record.closingBalance;
    const cashOnHand = isClosed
        ? Number(record.closingBalance || 0)
        : calculateCashOnHand(
            record.openingBalance,
            record.cashIncome || 0,
            record.cashExpenses || 0,
        );

    const methods = [
        { icon: <DollarSign className="h-3.5 w-3.5" />, label: "Efectivo", amount: cashOnHand, color: "text-green-700 dark:text-green-300", bg: "bg-green-100 dark:bg-green-900/40" },
        { icon: <Smartphone className="h-3.5 w-3.5" />, label: "QR", amount: record.qrIncome || 0, color: "text-orange-700 dark:text-orange-300", bg: "bg-orange-100 dark:bg-orange-900/40" },
        { icon: <CreditCard className="h-3.5 w-3.5" />, label: "Tarjeta", amount: record.cardIncome || 0, color: "text-purple-700 dark:text-purple-300", bg: "bg-purple-100 dark:bg-purple-900/40" },
        { icon: <ArrowRight className="h-3.5 w-3.5" />, label: "Transferencia", amount: record.transferIncome || 0, color: "text-teal-700 dark:text-teal-300", bg: "bg-teal-100 dark:bg-teal-900/40" },
    ].filter(m => m.amount > 0);

    return (
        <Card className={`@container/cash-card group relative min-w-0 overflow-hidden border-2 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
            isClosed
                ? "bg-stone-50/80 dark:bg-stone-950/50 border-stone-200 dark:border-stone-800"
                : "bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800"
        }`}>
            {/* Status indicator strip */}
            <div className={`absolute top-0 left-0 right-0 h-1 ${
                isClosed ? "bg-stone-300 dark:bg-stone-700" : "bg-green-500"
            }`} />

            <CardContent className="p-4 pt-5">
                {/* Header */}
                <div className="mb-3 flex min-w-0 flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className={`shrink-0 p-2 rounded-lg ${
                            isClosed
                                ? "bg-stone-100 dark:bg-stone-900"
                                : "bg-amber-50 dark:bg-amber-950/30"
                        }`}>
                            <Calendar className={`h-4 w-4 ${
                                isClosed ? "text-stone-500" : "text-amber-600"
                            }`} />
                        </div>
                        <div className="min-w-0">
                            <span className="block truncate text-sm font-semibold leading-tight">
                                {formatDate(record.date)}
                            </span>
                            {record.cashCode && (
                                <span className="block truncate font-mono text-xs text-muted-foreground">
                                    {record.cashCode}
                                </span>
                            )}
                        </div>
                    </div>
                    <Badge variant={isClosed ? "secondary" : "default"} className={
                        isClosed ? "" : "bg-green-600 hover:bg-green-700 text-white"
                    }>
                        {isClosed ? "Cerrada" : "Abierta"}
                    </Badge>
                </div>

                {/* Main amounts grid */}
                <div className="mb-3 grid grid-cols-3 gap-1.5 @[340px]/cash-card:gap-2">
                    <div className="min-w-0 rounded-lg bg-amber-50 p-2 text-center dark:bg-amber-950/30">
                        <p className="text-xs text-amber-700 dark:text-amber-400 mb-0.5">Apertura</p>
                        <p className="truncate text-xs font-semibold text-amber-800 @[340px]/cash-card:text-sm dark:text-amber-300" title={formatCurrency(record.openingBalance)}>{formatCurrency(record.openingBalance)}</p>
                    </div>
                    <div className="min-w-0 rounded-lg bg-emerald-50 p-2 text-center dark:bg-emerald-950/30">
                        <p className="text-xs text-emerald-600 mb-0.5">Ingresos</p>
                        <p className="truncate text-xs font-semibold text-emerald-700 @[340px]/cash-card:text-sm dark:text-emerald-300" title={formatCurrency(totalIncome)}>{formatCurrency(totalIncome)}</p>
                    </div>
                    <div className="min-w-0 rounded-lg bg-rose-50 p-2 text-center dark:bg-rose-950/30">
                        <p className="text-xs text-rose-600 mb-0.5">Egresos</p>
                        <p className="truncate text-xs font-semibold text-rose-700 @[340px]/cash-card:text-sm dark:text-rose-300" title={formatCurrency(record.cashExpenses)}>{formatCurrency(record.cashExpenses)}</p>
                    </div>
                </div>

                {/* Balance highlight */}
                <div className={`p-3 rounded-lg mb-3 ${
                    isClosed
                        ? "bg-stone-100 dark:bg-stone-900"
                        : "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/30"
                }`}>
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                            <Wallet className={`h-4 w-4 ${isClosed ? "text-stone-500" : "text-emerald-600"}`} />
                            <span className="text-xs font-medium text-muted-foreground">
                                {isClosed ? "Cierre" : "Saldo actual"}
                            </span>
                        </div>
                        <span className={`min-w-0 break-words text-right text-base font-bold @[340px]/cash-card:text-lg ${
                            balance >= 0
                                ? "text-emerald-700 dark:text-emerald-300"
                                : "text-rose-700 dark:text-rose-300"
                        }`}>
                            {formatCurrency(balance)}
                        </span>
                    </div>
                </div>

                {/* Payment method breakdown */}
                {methods.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                        {methods.map(m => (
                            <span
                                key={m.label}
                                className={`inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs ${m.bg} ${m.color}`}
                            >
                                {m.icon}
                                <span className="font-medium">{m.label}</span>
                                <span className="font-semibold">{formatCurrency(m.amount)}</span>
                            </span>
                        ))}
                    </div>
                )}

                {/* Footer */}
                <div className="flex min-w-0 flex-col gap-2 border-t border-stone-200 pt-3 dark:border-stone-800">
                    {record.userName && (
                        <span className="min-w-0 truncate text-xs text-muted-foreground" title={record.userName}>
                            {record.userName}
                        </span>
                    )}
                    <div className={`grid w-full grid-cols-1 gap-2 ${isClosed ? "@[280px]/cash-card:grid-cols-1" : "@[380px]/cash-card:grid-cols-2"}`}>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onView(record)}
                            className="min-h-11 w-full rounded-full px-3"
                        >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Ver
                        </Button>
                        {!isClosed && (
                            <Button
                                variant="default"
                                size="sm"
                                onClick={() => onCloseCash(record)}
                                className="min-h-11 w-full rounded-full bg-green-600 px-3 text-white hover:bg-green-700"
                            >
                                <Lock className="h-3.5 w-3.5 mr-1" />
                                Cerrar
                            </Button>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
