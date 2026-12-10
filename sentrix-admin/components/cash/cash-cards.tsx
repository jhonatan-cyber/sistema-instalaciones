"use client";

import type { CashRecord } from "@/lib/types";
import { CashCard } from "./cash-card";

interface CashCardsProps {
    records: CashRecord[];
    isLoading: boolean;
    search: string;
    onView: (record: CashRecord) => void;
    onCloseCash: (record: CashRecord) => void;
    onCashClosed?: () => void;
}

export function CashCards({
    records,
    isLoading,
    search,
    onView,
    onCloseCash,
    onCashClosed,
}: CashCardsProps) {
    if (isLoading) {
        return <div className="text-center py-8">Cargando...</div>;
    }

    if (!records || records.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                {search
                    ? "No se encontraron registros que coincidan con tu búsqueda"
                    : "No hay registros de caja"}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-4">
            {records.map((record) => (
                <CashCard
                    key={record.id}
                    record={record}
                    search={search}
                    onView={onView}
                    onCloseCash={onCloseCash}
                    onCashClosed={onCashClosed}
                />
            ))}
        </div>
    );
}
