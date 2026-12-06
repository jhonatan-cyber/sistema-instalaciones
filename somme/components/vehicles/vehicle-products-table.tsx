"use client"

import { useMemo, useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination"
import { PlusCircle, Trash2, Package } from "lucide-react"
import type { VehicleProduct } from "@/lib/types"
import { ProductImage } from "@/components/ui/product-image"

interface VehicleProductsTableProps {
    vehicleId: string;
    search?: string;
    itemsPerPage?: number;
    refreshTrigger?: number;
    onEdit: (vp: VehicleProduct) => void;
    onDelete: (vp: VehicleProduct) => void;
    isLoading: boolean;
    data: VehicleProduct[];
    recentlyUpdated?: Set<string>;
}

export function VehicleProductsTable({
    vehicleId,
    search = "",
    itemsPerPage = 10,
    refreshTrigger = 0,
    onEdit,
    onDelete,
    isLoading,
    data,
    recentlyUpdated = new Set()
}: VehicleProductsTableProps) {
    const [page, setPage] = useState(1)

    // Client side filtering for visual consistency if needed, but the main data is passed as prop
    const filtered = useMemo(() => data.filter(vp => {
        if (!search) return true;
        const term = search.toLowerCase();
        const p = vp.product;
        return p?.name.toLowerCase().includes(term) ||
            p?.code.toLowerCase().includes(term) ||
            p?.brand?.toLowerCase().includes(term);
    }), [data, search]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage))
    const currentPage = Math.min(page, totalPages)
    const paginated = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage
        return filtered.slice(start, start + itemsPerPage)
    }, [filtered, currentPage, itemsPerPage])

    const visiblePages = useMemo(() => {
        const pages: (number | "ellipsis")[] = []
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) pages.push(i)
            return pages
        }
        pages.push(1)
        if (currentPage > 3) pages.push("ellipsis")
        const start = Math.max(2, currentPage - 1)
        const end = Math.min(totalPages - 1, currentPage + 1)
        for (let i = start; i <= end; i++) pages.push(i)
        if (currentPage < totalPages - 2) pages.push("ellipsis")
        pages.push(totalPages)
        return pages
    }, [currentPage, totalPages])

    return (
        <div className="hidden md:block space-y-4">
            <div className="rounded-lg border bg-card shadow-sm relative">
                {isLoading && (
                    <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                            Actualizando...
                        </div>
                    </div>
                )}
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Foto</TableHead>
                            <TableHead>Código</TableHead>
                            <TableHead>Producto</TableHead>
                            <TableHead>Marca</TableHead>
                            <TableHead>Descripción</TableHead>
                            <TableHead className="text-right">Stock Vehículo</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow key="loading">
                                <TableCell colSpan={7} className="text-center py-8">Cargando productos...</TableCell>
                            </TableRow>
                        ) : filtered.length === 0 ? (
                            <TableRow key="empty">
                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                    No hay productos asignados a este vehículo
                                </TableCell>
                            </TableRow>
                        ) : (
                            paginated.map((vp, index) => (
                                <TableRow
                                    key={`${vp.id}-${index}`}
                                    className={`hover:bg-muted/5 transition-colors ${
                                        recentlyUpdated.has(vp.id)
                                            ? 'bg-green-50 border-l-4 border-l-green-500 animate-pulse'
                                            : ''
                                    }`}
                                >
                                    <TableCell>
                                        <div className="h-10 w-10 overflow-hidden rounded">
                                            <ProductImage
                                                src={vp.product?.photo}
                                                alt={vp.product?.name || ""}
                                                className="h-10 w-10 object-cover rounded"
                                            />
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">{vp.product?.code}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium">{vp.product?.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm">{vp.product?.brand || "-"}</TableCell>
                                    <TableCell className="max-w-[240px]">
                                        {vp.product?.description ? (
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <span className="block truncate text-xs text-muted-foreground cursor-help">
                                                        {vp.product.description}
                                                    </span>
                                                </TooltipTrigger>
                                                <TooltipContent className="max-w-sm">
                                                    <p className="text-xs whitespace-normal leading-relaxed">
                                                        {vp.product.description}
                                                    </p>
                                                </TooltipContent>
                                            </Tooltip>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">-</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${vp.stock > 0 ? 'bg-primary/10 text-primary' : 'bg-red-100 text-red-700'}`}>
                                                {vp.stock} {vp.product?.unit || 'uds'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-blue-600 hover:bg-blue-50"
                                                        onClick={() => onEdit(vp)}
                                                    >
                                                        <PlusCircle className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent><p>Aumentar stock</p></TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-red-600 hover:bg-red-50"
                                                        onClick={() => onDelete(vp)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent><p>Retirar del vehículo</p></TooltipContent>
                                            </Tooltip>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            {!isLoading && filtered.length > 0 && (
                <div className="flex flex-col items-center gap-2">
                    <p className="text-xs text-muted-foreground">
                        Mostrando {(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filtered.length)} de {filtered.length}
                    </p>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault()
                                        if (currentPage > 1) setPage(currentPage - 1)
                                    }}
                                    className={currentPage <= 1 ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                            {visiblePages.map((item, index) => (
                                <PaginationItem key={`${item}-${index}`}>
                                    {item === "ellipsis" ? (
                                        <PaginationEllipsis />
                                    ) : (
                                        <PaginationLink
                                            href="#"
                                            isActive={item === currentPage}
                                            onClick={(e) => {
                                                e.preventDefault()
                                                setPage(item)
                                            }}
                                        >
                                            {item}
                                        </PaginationLink>
                                    )}
                                </PaginationItem>
                            ))}
                            <PaginationItem>
                                <PaginationNext
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault()
                                        if (currentPage < totalPages) setPage(currentPage + 1)
                                    }}
                                    className={currentPage >= totalPages ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    )
}
