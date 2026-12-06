"use client";

import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
    FileText, 
    Calendar, 
    User, 
    Package, 
    Hash, 
    TrendingDown, 
    TrendingUp,
    ArrowRight
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { apiFetchJson } from "@/lib/api-config";
import { logger } from "@/lib/server/logger";

interface ProductWithdrawal {
    id: string;
    productId: string;
    productName: string;
    productCode: string;
    quantity: number;
    withdrawnBy: string;
    withdrawnByName: string;
    withdrawnAt: string;
    installationCode?: string;
    vehicleId: string;
    vehiclePlaca: string;
}

interface ProductSupply {
    id: string;
    productId: string;
    productName: string;
    productCode: string;
    quantityAdded: number;
    stockBefore: number;
    stockAfter: number;
    suppliedBy: string;
    suppliedByName: string;
    suppliedAt: string;
    vehicleId: string;
    vehiclePlaca: string;
}

interface VehicleProductsReportsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    vehicleId: string;
    vehicleName: string;
}

export function VehicleProductsReportsDialog({
    open,
    onOpenChange,
    vehicleId,
    vehicleName,
}: VehicleProductsReportsDialogProps) {
    const [withdrawals, setWithdrawals] = useState<ProductWithdrawal[]>([]);
    const [supplies, setSupplies] = useState<ProductSupply[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState("supplies");

    useEffect(() => {
        if (open && vehicleId) {
            fetchReports();
        }
    }, [open, vehicleId]);

    async function fetchReports() {
        try {
            setIsLoading(true);
            const data = await apiFetchJson<{ withdrawals: ProductWithdrawal[]; supplies: ProductSupply[] }>(
                `/api/vehicles/${vehicleId}/reports`
            );
            setWithdrawals(data.withdrawals);
            setSupplies(data.supplies);
        } catch (error) {
            logger.error("Error fetching reports:", error);
        } finally {
            setIsLoading(false);
        }
    }

    const EmptyState = ({ type }: { type: 'supplies' | 'withdrawals' }) => (
        <Card className="border-dashed border-2">
            <CardContent className="p-12 text-center">
                <div className="mx-auto w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                    {type === 'supplies' ? (
                        <TrendingUp className="h-8 w-8 text-muted-foreground" />
                    ) : (
                        <TrendingDown className="h-8 w-8 text-muted-foreground" />
                    )}
                </div>
                <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                    No hay {type === 'supplies' ? 'abastecimientos' : 'retiros'} registrados
                </h3>
                <p className="text-sm text-muted-foreground">
                    Aún no se han registrado {type === 'supplies' ? 'abastecimientos de productos' : 'retiros de productos'} para este vehículo
                </p>
            </CardContent>
        </Card>
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 overflow-hidden flex flex-col max-h-[90vh]" style={{ width: '95vw', maxWidth: '1400px' }}>
                <DialogHeader className="bg-gradient-to-r from-blue-600 to-blue-500 text-white px-6 py-5 flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 rounded-lg">
                            <FileText className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <DialogTitle className="text-xl font-semibold">
                                Reportes de Inventario
                            </DialogTitle>
                            <DialogDescription className="text-blue-100 mt-1">
                                {vehicleName} - Historial de abastecimientos y retiros
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="modal-body-scroll flex-1 overflow-y-auto px-6 py-4">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-64">
                            <div className="text-center">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                                <p className="text-muted-foreground">Cargando reportes...</p>
                            </div>
                        </div>
                    ) : (
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 mb-6">
                                <TabsTrigger value="supplies" className="flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4" />
                                    Abastecimientos ({supplies.length})
                                </TabsTrigger>
                                <TabsTrigger value="withdrawals" className="flex items-center gap-2">
                                    <TrendingDown className="h-4 w-4" />
                                    Retiros ({withdrawals.length})
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="supplies" className="space-y-4">
                                {supplies.length === 0 ? (
                                    <EmptyState type="supplies" />
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                                <TrendingUp className="h-5 w-5 text-green-600" />
                                                Historial de Abastecimientos
                                            </h3>
                                            <Badge variant="outline" className="text-sm bg-green-50 text-green-700 border-green-200">
                                                {supplies.length} registro{supplies.length !== 1 ? 's' : ''}
                                            </Badge>
                                        </div>

                                        <div className="rounded-lg border bg-card shadow-sm">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Producto</TableHead>
                                                        <TableHead>Código</TableHead>
                                                        <TableHead className="text-center">Cantidad Agregada</TableHead>
                                                        <TableHead className="text-center">Stock Anterior → Nuevo</TableHead>
                                                        <TableHead>Abastecido por</TableHead>
                                                        <TableHead>Fecha y Hora</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {supplies.map((supply) => (
                                                        <TableRow key={supply.id} className="hover:bg-muted/5">
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Package className="h-4 w-4 text-muted-foreground" />
                                                                    <span className="font-medium">{supply.productName}</span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Hash className="h-3 w-3 text-muted-foreground" />
                                                                    <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                                                        {supply.productCode}
                                                                    </code>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell className="text-center">
                                                                <Badge variant="default" className="font-semibold bg-green-100 text-green-700 hover:bg-green-200">
                                                                    +{supply.quantityAdded}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell className="text-center">
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <Badge variant="outline" className="text-xs">
                                                                        {supply.stockBefore}
                                                                    </Badge>
                                                                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                                                    <Badge variant="default" className="text-xs bg-blue-100 text-blue-700">
                                                                        {supply.stockAfter}
                                                                    </Badge>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <User className="h-4 w-4 text-muted-foreground" />
                                                                    <span className="text-sm">{supply.suppliedByName}</span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                                                    <div className="flex flex-col">
                                                                        <span className="text-sm font-medium">
                                                                            {format(new Date(supply.suppliedAt), "dd/MM/yyyy", { locale: es })}
                                                                        </span>
                                                                        <span className="text-xs text-muted-foreground">
                                                                            {format(new Date(supply.suppliedAt), "HH:mm:ss")}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </div>
                                )}
                            </TabsContent>

                            <TabsContent value="withdrawals" className="space-y-4">
                                {withdrawals.length === 0 ? (
                                    <EmptyState type="withdrawals" />
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                                <TrendingDown className="h-5 w-5 text-red-600" />
                                                Historial de Retiros
                                            </h3>
                                            <Badge variant="outline" className="text-sm bg-red-50 text-red-700 border-red-200">
                                                {withdrawals.length} registro{withdrawals.length !== 1 ? 's' : ''}
                                            </Badge>
                                        </div>

                                        <div className="rounded-lg border bg-card shadow-sm">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Producto</TableHead>
                                                        <TableHead>Código</TableHead>
                                                        <TableHead className="text-center">Cantidad</TableHead>
                                                        <TableHead>Retirado por</TableHead>
                                                        <TableHead>Fecha y Hora</TableHead>
                                                        <TableHead>Código Instalación</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {withdrawals.map((withdrawal) => (
                                                        <TableRow key={withdrawal.id} className="hover:bg-muted/5">
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Package className="h-4 w-4 text-muted-foreground" />
                                                                    <span className="font-medium">{withdrawal.productName}</span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Hash className="h-3 w-3 text-muted-foreground" />
                                                                    <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                                                        {withdrawal.productCode}
                                                                    </code>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell className="text-center">
                                                                <Badge variant="destructive" className="font-semibold">
                                                                    -{withdrawal.quantity}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <User className="h-4 w-4 text-muted-foreground" />
                                                                    <span className="text-sm">{withdrawal.withdrawnByName}</span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                                                    <div className="flex flex-col">
                                                                        <span className="text-sm font-medium">
                                                                            {format(new Date(withdrawal.withdrawnAt), "dd/MM/yyyy", { locale: es })}
                                                                        </span>
                                                                        <span className="text-xs text-muted-foreground">
                                                                            {format(new Date(withdrawal.withdrawnAt), "HH:mm:ss")}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                {withdrawal.installationCode ? (
                                                                    <Badge variant="outline" className="font-mono text-xs">
                                                                        {withdrawal.installationCode}
                                                                    </Badge>
                                                                ) : (
                                                                    <span className="text-muted-foreground text-sm">-</span>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </div>
                                )}
                            </TabsContent>
                        </Tabs>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
