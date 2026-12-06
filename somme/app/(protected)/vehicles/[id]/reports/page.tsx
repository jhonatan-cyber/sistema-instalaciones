"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
    Calendar, 
    User, 
    Package, 
    TrendingDown, 
    TrendingUp,
    ArrowRight,
    ArrowLeft
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { apiFetchJson } from "@/lib/api-config";
import { PageHeader } from "@/components/common/page-header";
import { FadeIn } from "@/components/common/page-transition";
import { UsersPagination } from "@/components/users/users-pagination";
import type { Vehicle } from "@/lib/types";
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
    reason?: string;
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
    branchName?: string;
    reason?: string;
}

export default function VehicleReportsPage() {
    const params = useParams();
    const router = useRouter();
    const vehicleId = params.id as string;
    
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [withdrawals, setWithdrawals] = useState<ProductWithdrawal[]>([]);
    const [supplies, setSupplies] = useState<ProductSupply[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState("supplies");
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [suppliesPage, setSuppliesPage] = useState(1);
    const [withdrawalsPage, setWithdrawalsPage] = useState(1);

    const suppliesTotalPages = Math.max(1, Math.ceil(supplies.length / itemsPerPage));
    const withdrawalsTotalPages = Math.max(1, Math.ceil(withdrawals.length / itemsPerPage));

    const paginatedSupplies = useMemo(() => {
        const start = (suppliesPage - 1) * itemsPerPage;
        return supplies.slice(start, start + itemsPerPage);
    }, [supplies, suppliesPage, itemsPerPage]);

    const paginatedWithdrawals = useMemo(() => {
        const start = (withdrawalsPage - 1) * itemsPerPage;
        return withdrawals.slice(start, start + itemsPerPage);
    }, [withdrawals, withdrawalsPage, itemsPerPage]);

    useEffect(() => {
        setSuppliesPage(1);
        setWithdrawalsPage(1);
    }, [itemsPerPage]);

    useEffect(() => {
        if (vehicleId) {
            fetchVehicle();
            fetchReports();
        }
    }, [vehicleId]);

    async function fetchVehicle() {
        try {
            const vehicleData = await apiFetchJson<Vehicle>(`/api/vehicles/${vehicleId}`);
            setVehicle(vehicleData);
        } catch (error) {
            logger.error("Error fetching vehicle:", error);
        }
    }

   

    async function fetchReports() {
        try {
            setIsLoading(true);
            
            // Obtener reportes reales del vehículo
            const reportsData = await apiFetchJson<{ withdrawals?: ProductWithdrawal[]; supplies?: ProductSupply[] }>(`/api/vehicles/${vehicleId}/reports`);
            
            setWithdrawals(reportsData.withdrawals || []);
            setSupplies(reportsData.supplies || []);
        } catch (error) {
            logger.error("Error fetching reports:", error);
            setWithdrawals([]);
            setSupplies([]);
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
        <div className="space-y-4 md:space-y-6">
            <FadeIn direction="left">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-3">
                        
                        <PageHeader
                            title="Reportes de Inventario"
                            description={vehicle ? `${vehicle.marca} ${vehicle.modelo} - ${vehicle.placa}` : 'Cargando...'}
                        />
                    </div>
                    <Button 
                        variant="outline" 
                        onClick={() => router.push(`/products-vehicles?vehicleId=${vehicleId}`)}
                        className="rounded-full w-full sm:w-auto"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Volver al Inventario
                    </Button>
                </div>
            </FadeIn>

            <FadeIn delay={0.1}>
                <Card className="bg-linear-to-r from-blue-50 to-blue-100 dark:from-blue-950/30 dark:to-blue-900/30 border-blue-200 dark:border-blue-800">
                    <CardContent className="pt-0">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                                <span className="text-blue-600 dark:text-blue-400 font-medium">Placa:</span>
                                <p className="font-bold text-blue-900 dark:text-blue-100">{vehicle?.placa || 'Cargando...'}</p>
                            </div>
                            <div>
                                <span className="text-blue-600 dark:text-blue-400 font-medium">Marca:</span>
                                <p className="font-bold text-blue-900 dark:text-blue-100">{vehicle?.marca || 'Cargando...'}</p>
                            </div>
                            <div>
                                <span className="text-blue-600 dark:text-blue-400 font-medium">Modelo:</span>
                                <p className="font-bold text-blue-900 dark:text-blue-100">{vehicle?.modelo || 'Cargando...'}</p>
                            </div>
                            <div>
                                <span className="text-blue-600 dark:text-blue-400 font-medium">Estado:</span>
                                <Badge variant={vehicle?.activo ? "default" : "secondary"} className="mt-1">
                                    {vehicle?.activo ? "Operativo" : "Inactivo"}
                                </Badge>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </FadeIn>

            <FadeIn delay={0.2}>
                {isLoading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                            <p className="text-muted-foreground">Cargando reportes...</p>
                        </div>
                    </div>
                ) : (
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <div className="mb-4 flex justify-end">
                            <div className="w-full sm:w-48">
                                <Select value={String(itemsPerPage)} onValueChange={(v) => setItemsPerPage(Number(v))}>
                                    <SelectTrigger className="rounded-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="5">5 por página</SelectItem>
                                        <SelectItem value="10">10 por página</SelectItem>
                                        <SelectItem value="20">20 por página</SelectItem>
                                        <SelectItem value="50">50 por página</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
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
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <TrendingUp className="h-5 w-5 text-green-600" />
                                                Historial de Abastecimientos
                                            </div>
                                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                                {supplies.length} registro{supplies.length !== 1 ? 's' : ''}
                                            </Badge>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="hidden md:block">
                                        <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Producto</TableHead>
                                                        <TableHead className="text-center">Cantidad Agregada</TableHead>
                                                        <TableHead className="text-center">Stock Anterior → Nuevo</TableHead>
                                                        <TableHead>Abastecido por</TableHead>
                                                        <TableHead>Fecha y Hora</TableHead>
                                                        <TableHead>Motivo</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {paginatedSupplies.map((supply) => (
                                                        <TableRow key={supply.id} className="hover:bg-muted/5">
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Package className="h-4 w-4 text-muted-foreground" />
                                                                    <span className="font-medium">{supply.productName}</span>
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
                                                            <TableCell>
                                                                <span className="text-sm text-muted-foreground">
                                                                    {supply.reason || 'Sin motivo especificado'}
                                                                </span>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                        <div className="space-y-3 md:hidden">
                                            {paginatedSupplies.map((supply) => (
                                                <div key={supply.id} className="rounded-xl border p-3">
                                                    <p className="font-semibold">{supply.productName}</p>
                                                    <p className="text-xs text-muted-foreground">{supply.productCode}</p>
                                                    <div className="mt-2 flex items-center gap-2 text-sm">
                                                        <Badge className="bg-green-100 text-green-700">+{supply.quantityAdded}</Badge>
                                                        <span className="text-muted-foreground">{supply.stockBefore} → {supply.stockAfter}</span>
                                                    </div>
                                                    <p className="mt-2 text-xs">Por: {supply.suppliedByName}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {format(new Date(supply.suppliedAt), "dd/MM/yyyy HH:mm:ss", { locale: es })}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">{supply.reason || 'Sin motivo especificado'}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            {supplies.length > 0 && (
                                <UsersPagination
                                    currentPage={suppliesPage}
                                    totalPages={suppliesTotalPages}
                                    setCurrentPage={setSuppliesPage}
                                />
                            )}
                        </TabsContent>

                        <TabsContent value="withdrawals" className="space-y-4">
                            {withdrawals.length === 0 ? (
                                <EmptyState type="withdrawals" />
                            ) : (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <TrendingDown className="h-5 w-5 text-red-600" />
                                                Historial de Retiros
                                            </div>
                                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                                {withdrawals.length} registro{withdrawals.length !== 1 ? 's' : ''}
                                            </Badge>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="hidden md:block">
                                        <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Producto</TableHead>
                                                        <TableHead className="text-center">Cantidad</TableHead>
                                                        <TableHead>Retirado por</TableHead>
                                                        <TableHead>Fecha y Hora</TableHead>
                                                        <TableHead>Código Instalación</TableHead>
                                                        <TableHead>Motivo</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {paginatedWithdrawals.map((withdrawal) => (
                                                        <TableRow key={withdrawal.id} className="hover:bg-muted/5">
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Package className="h-4 w-4 text-muted-foreground" />
                                                                    <span className="font-medium">{withdrawal.productName}</span>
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
                                                            <TableCell>
                                                                <span className="text-sm text-muted-foreground">
                                                                    {withdrawal.reason || 'Sin motivo especificado'}
                                                                </span>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                        <div className="space-y-3 md:hidden">
                                            {paginatedWithdrawals.map((withdrawal) => (
                                                <div key={withdrawal.id} className="rounded-xl border p-3">
                                                    <p className="font-semibold">{withdrawal.productName}</p>
                                                    <p className="text-xs text-muted-foreground">{withdrawal.productCode}</p>
                                                    <div className="mt-2">
                                                        <Badge variant="destructive">-{withdrawal.quantity}</Badge>
                                                    </div>
                                                    <p className="mt-2 text-xs">Por: {withdrawal.withdrawnByName}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {format(new Date(withdrawal.withdrawnAt), "dd/MM/yyyy HH:mm:ss", { locale: es })}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {withdrawal.installationCode ? `Instalación: ${withdrawal.installationCode}` : "Sin instalación"}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">{withdrawal.reason || 'Sin motivo especificado'}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            {withdrawals.length > 0 && (
                                <UsersPagination
                                    currentPage={withdrawalsPage}
                                    totalPages={withdrawalsTotalPages}
                                    setCurrentPage={setWithdrawalsPage}
                                />
                            )}
                        </TabsContent>
                    </Tabs>
                )}
            </FadeIn>
        </div>
    );
}
