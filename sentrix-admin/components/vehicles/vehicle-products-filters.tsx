"use client";

import { Search, X, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface VehicleProductsFiltersProps {
    search: string;
    onSearchChange: (value: string) => void;
    itemsPerPage: number;
    onItemsPerPageChange: (value: number) => void;
    onReportsClick?: () => void;
}

export function VehicleProductsFilters({
    search,
    onSearchChange,
    itemsPerPage,
    onItemsPerPageChange,
    onReportsClick,
}: VehicleProductsFiltersProps) {
    return (
        <Card>
            <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row gap-4 items-center">
                    <div className="relative flex-1 w-full lg:w-auto">
                        <label className="text-xs font-medium text-muted-foreground">Buscar en vehículo:</label>
                        <div className="relative mt-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                placeholder="Buscar por nombre, código o marca..."
                                className="pl-10 pr-10 rounded-full w-full"
                            />
                            {search && (
                                <button
                                    aria-label="Limpiar búsqueda"
                                    onClick={() => onSearchChange("")}
                                    className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                        <div className="flex flex-col gap-1 min-w-[120px]">
                            <label className="text-xs font-medium text-muted-foreground">Registros:</label>
                            <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
                                <SelectTrigger className="rounded-full w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10 por página</SelectItem>
                                    <SelectItem value="20">20 por página</SelectItem>
                                    <SelectItem value="50">50 por página</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-medium text-muted-foreground">Acciones:</label>
                            <Button
                                onClick={onReportsClick}
                                variant="outline"
                                className="rounded-full bg-primary/10 hover:bg-primary/20 text-primary border-primary/20 hover:border-primary/40"
                            >
                                <FileText className="h-4 w-4 mr-2" />
                                Ver Reportes
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
