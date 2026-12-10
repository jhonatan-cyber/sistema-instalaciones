"use client";

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CashPaginationProps {
    totalPages: number;
    currentPage: number;
    onPageChange: (page: number) => void;
}

export function CashPagination({
    totalPages,
    currentPage,
    onPageChange,
}: CashPaginationProps) {
    if (totalPages <= 1) return null;

    return (
        <nav aria-label="Paginación de cajas" className="grid grid-cols-2 items-center gap-2 py-4 sm:flex sm:justify-end">
            <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
            >
                <ChevronLeft className="h-4 w-4" />
                Anterior
            </Button>
            <div className="col-span-2 row-start-1 text-center text-sm font-medium sm:order-none sm:col-auto sm:row-auto">
                Página {currentPage} de {totalPages}
            </div>
            <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
            >
                Siguiente
                <ChevronRight className="h-4 w-4" />
            </Button>
        </nav>
    );
}
