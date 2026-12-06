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
import { PlusCircle, Trash2, MoreVertical, Package, Tag, Hash } from "lucide-react";
import type { VehicleProduct } from "@/lib/types";
import { ProductImage } from "@/components/ui/product-image";
import { formatCurrency } from "@/lib/format-utils";

interface VehicleProductsMobileViewProps {
    data: VehicleProduct[];
    isLoading: boolean;
    emptyMessage?: string;
    onEdit: (vp: VehicleProduct) => void;
    onDelete: (vp: VehicleProduct) => void;
    recentlyUpdated?: Set<string>;
}

export function VehicleProductsMobileView({
    data,
    isLoading,
    emptyMessage = "No hay productos en este vehículo",
    onEdit,
    onDelete,
    recentlyUpdated = new Set()
}: VehicleProductsMobileViewProps) {
    return (
        <div className="md:hidden space-y-4 relative">
            {isLoading && (
                <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                        Actualizando...
                    </div>
                </div>
            )}
            {isLoading ? (
                <Card key="loading"><CardContent className="p-6 text-center text-muted-foreground">Cargando inventario...</CardContent></Card>
            ) : data.length === 0 ? (
                <Card key="empty"><CardContent className="p-6 text-center text-muted-foreground">{emptyMessage}</CardContent></Card>
            ) : (
                data.map((vp, index) => (
                    <Card 
                        key={`${vp.id}-${index}`} 
                        className={`border-2 hover:shadow-md transition-shadow overflow-hidden ${
                            recentlyUpdated.has(vp.id) 
                                ? 'border-green-500 bg-green-50 animate-pulse' 
                                : ''
                        }`}
                    >
                        <div className="h-1.5 bg-primary/20" />
                        <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex gap-3 flex-1 min-w-0">
                                    <div className="h-14 w-14 overflow-hidden rounded-lg border flex-shrink-0 bg-muted">
                                        <ProductImage
                                            src={vp.product?.photo}
                                            alt={vp.product?.name || ""}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 mb-0.5">
                                            <Tag className="h-3 w-3 text-muted-foreground" />
                                            <span className="text-[10px] font-mono text-muted-foreground uppercase">{vp.product?.code}</span>
                                        </div>
                                        <h3 className="font-bold text-sm truncate leading-tight">{vp.product?.name}</h3>
                                        <p className="text-[11px] text-muted-foreground truncate">{vp.product?.brand || "Sin marca"}</p>
                                    </div>
                                </div>

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => onEdit(vp)} className="text-blue-600">
                                            <PlusCircle className="h-4 w-4 mr-2" /> Aumentar stock
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => onDelete(vp)} className="text-red-600">
                                            <Trash2 className="h-4 w-4 mr-2" /> Retirar
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            <div className="flex items-center justify-end pt-3 border-t bg-muted/10 -mx-4 px-4 pb-0">
                                <div className="flex flex-col items-end">
                                    <span className="text-[9px] uppercase text-muted-foreground font-semibold">Stock en Vehículo</span>
                                    <Badge variant={vp.stock > 0 ? "default" : "destructive"} className="font-bold">
                                        {vp.stock} {vp.product?.unit || 'uds'}
                                    </Badge>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))
            )}
        </div>
    );
}
