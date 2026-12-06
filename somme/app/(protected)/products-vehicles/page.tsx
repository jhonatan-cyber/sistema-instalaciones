"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";
import type { Vehicle, VehicleProduct } from "@/lib/types";
import { VehicleProductsHeader } from "@/components/vehicles/vehicle-products-header";
import { VehicleProductsFilters } from "@/components/vehicles/vehicle-products-filters";
import { VehicleProductsTable } from "@/components/vehicles/vehicle-products-table";
import { VehicleProductsMobileView } from "@/components/vehicles/vehicle-products-mobile-view";
import { AssignProductDialog } from "@/components/vehicles/assign-product-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Truck, Package, Search, X, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn } from "@/components/common/page-transition";
import { Input } from "@/components/ui/input";

function ProductsVehiclesContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [view, setView] = useState<"vehicles" | "products">("vehicles");
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
    const [assignments, setAssignments] = useState<VehicleProduct[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [recentlyUpdated, setRecentlyUpdated] = useState<Set<string>>(new Set());
    const [search, setSearch] = useState("");
    const [vehicleSearch, setVehicleSearch] = useState("");
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState<VehicleProduct | null>(null);

    useEffect(() => {
        fetchVehicles().then((data) => {
            const vehicleId = searchParams?.get("vehicleId");
            if (vehicleId && data) {
                const vehicle = data.find(v => v.id === vehicleId);
                if (vehicle) {
                    setSelectedVehicle(vehicle);
                    setView("products");
                }
            }
        });
    }, [searchParams]);

    useEffect(() => {
        if (selectedVehicle) {
            fetchAssignments(selectedVehicle.id);
        }
    }, [selectedVehicle]);

    async function fetchVehicles(): Promise<Vehicle[] | undefined> {
        try {
            setIsLoading(true);
            const data = await apiFetchJson<Vehicle[]>("/api/vehicles");
            setVehicles(data);
            return data;
        } catch (error) {
            toast.error("Error al cargar vehículos");
        } finally {
            setIsLoading(false);
        }
    }

    async function fetchAssignments(vehicleId: string) {
        try {
            setIsLoading(true);
            const data = await apiFetchJson<VehicleProduct[]>(`/api/products-vehicles?vehicleId=${vehicleId}&t=${Date.now()}`);

            // Deduplicar por ID para evitar problemas con keys duplicadas
            const uniqueData = data.reduce((acc: VehicleProduct[], current) => {
                const exists = acc.find(item => item.id === current.id);
                if (!exists) {
                    acc.push(current);
                }
                return acc;
            }, []);

            setAssignments(uniqueData);
        } catch (error) {
            toast.error("Error al cargar inventario del vehículo");
        } finally {
            setIsLoading(false);
        }
    }

    const handleSelectVehicle = (v: Vehicle) => {
        setSelectedVehicle(v);
        setView("products");
    };

    const handleBack = () => {
        // Navigate to the vehicles module
        router.push("/vehicles");
    };

    const handleEdit = (vp: VehicleProduct) => {
        setSelectedAssignment(vp);
        setDialogOpen(true);
    };

    const handleDelete = (vp: VehicleProduct) => {
        setSelectedAssignment(vp);
        setDeleteOpen(true);
    };

    const confirmDelete = async () => {
        if (!selectedAssignment) return;
        try {
            setIsRefreshing(true);
            await apiFetchJson(`/api/products-vehicles/${selectedAssignment.id}`, { method: "DELETE" });
            toast.success("Producto retirado del vehículo");
            setAssignments(prev => prev.filter(a => a.id !== selectedAssignment.id));
        } catch (error) {
            toast.error("Error al retirar producto");
        } finally {
            setDeleteOpen(false);
            setSelectedAssignment(null);
            setTimeout(() => {
                setIsRefreshing(false);
            }, 300);
        }
    };

    const handleSuccess = (savedProducts: VehicleProduct[]) => {
        setIsRefreshing(true);

        // Marcar productos como recién actualizados
        const updatedIds = new Set(savedProducts.map(p => p.id));
        setRecentlyUpdated(updatedIds);

        setAssignments(prev => {
            let updated = [...prev];

            savedProducts.forEach(product => {
                // Filtrar cualquier duplicado existente primero
                updated = updated.filter(a => a.id !== product.id);
                // Agregar el nuevo/actualizado
                updated.push(product);
            });

            // Ordenar por nombre de producto para mantener consistencia
            return updated.sort((a, b) =>
                (a.product?.name || '').localeCompare(b.product?.name || '')
            );
        });

        // Cerrar el diálogo y limpiar el estado
        setDialogOpen(false);
        setSelectedAssignment(null);

        // Simular un pequeño delay para mostrar el estado de actualización
        setTimeout(() => {
            setIsRefreshing(false);
            // Limpiar el resaltado después de 3 segundos
            setTimeout(() => {
                setRecentlyUpdated(new Set());
            }, 3000);
        }, 500);
    };

    const filteredVehicles = vehicles.filter(v =>
        v.placa.toLowerCase().includes(vehicleSearch.toLowerCase()) ||
        v.marca.toLowerCase().includes(vehicleSearch.toLowerCase())
    );

    const vehiclesContent = (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar vehículo por placa o marca..."
                        className="pl-9 rounded-full"
                        value={vehicleSearch}
                        onChange={(e) => setVehicleSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {isLoading && vehicles.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-muted-foreground underline">Cargando vehículos...</div>
                ) : filteredVehicles.length === 0 ? (
                    <Card className="col-span-full">
                        <CardContent className="p-8 text-center">
                            <Truck className="mx-auto h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                            <p className="text-muted-foreground">No se encontraron vehículos</p>
                        </CardContent>
                    </Card>
                ) : (
                    filteredVehicles.map((v) => (
                        <Card
                            key={v.id}
                            className="group cursor-pointer overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card to-muted/20 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg"
                            onClick={() => handleSelectVehicle(v)}
                        >
                            <div className="h-1.5 bg-muted/70 transition-colors group-hover:bg-primary" />
                            <CardContent className="p-5">
                                <div className="mb-4 flex items-start justify-between gap-3">
                                    <div className="rounded-xl border border-primary/20 bg-primary/10 p-2.5 text-primary">
                                        <Truck className="h-5 w-5" />
                                    </div>
                                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${v.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                                        {v.activo ? 'Operativo' : 'Inactivo'}
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-xl font-extrabold tracking-tight">{v.placa}</h3>
                                    <p className="line-clamp-1 text-sm text-muted-foreground">{v.marca} {v.modelo}</p>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-2">
                                    {v.color && (
                                        <span className="rounded-full border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                                            {v.color}
                                        </span>
                                    )}
                                    {typeof v.anio === "number" && (
                                        <span className="rounded-full border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                                            {v.anio}
                                        </span>
                                    )}
                                </div>
                                <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3">
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                                        Inventario m?vil
                                    </span>
                                    <span className="text-xs font-semibold text-primary transition-transform group-hover:translate-x-0.5">
                                        Gestionar ?
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );

    const productsView = (
        <div className="space-y-4 md:space-y-6">
            <VehicleProductsFilters
                search={search}
                onSearchChange={setSearch}
                itemsPerPage={itemsPerPage}
                onItemsPerPageChange={setItemsPerPage}
                onReportsClick={() => {
                    if (selectedVehicle) {
                        const params = new URLSearchParams({
                            name: `${selectedVehicle.marca} ${selectedVehicle.modelo} - ${selectedVehicle.placa}`,
                            placa: selectedVehicle.placa,
                            marca: selectedVehicle.marca,
                            modelo: selectedVehicle.modelo
                        });
                        router.push(`/vehicles/${selectedVehicle.id}/reports?${params.toString()}`);
                    }
                }}
            />

            <VehicleProductsTable
                vehicleId={selectedVehicle?.id || ""}
                data={assignments}
                isLoading={isLoading || isRefreshing}
                search={search}
                onEdit={handleEdit}
                onDelete={handleDelete}
                recentlyUpdated={recentlyUpdated}
            />

            <VehicleProductsMobileView
                data={assignments}
                isLoading={isLoading || isRefreshing}
                onEdit={handleEdit}
                onDelete={handleDelete}
                recentlyUpdated={recentlyUpdated}
            />
        </div>
    );

    return (
        <div className="space-y-4 md:space-y-6">
            <FadeIn direction="left">
                <VehicleProductsHeader
                    vehicleName={selectedVehicle ? `${selectedVehicle.marca} (${selectedVehicle.placa})` : undefined}
                    onBack={view === "products" ? handleBack : undefined}
                    onAdd={() => {
                        setSelectedAssignment(null);
                        setDialogOpen(true);
                    }}
                />
            </FadeIn>

            {view === "vehicles" ? vehiclesContent : productsView}

            {selectedVehicle && (
                <AssignProductDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    vehicleId={selectedVehicle.id}
                    vehicleName={`${selectedVehicle.marca} ${selectedVehicle.modelo} - ${selectedVehicle.placa}`}
                    assignment={selectedAssignment}
                    onSuccess={handleSuccess}
                />
            )}

            <ConfirmDialog
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                onConfirm={confirmDelete}
                title="¿Retirar producto del vehículo?"
                description="Confirmación de eliminación"
                icon={<Trash2 className="h-5 w-5" />}
                variant="danger"
                confirmLabel="Retirar"
                cancelLabel="Cancelar"
            >
                <p>
                    ¿Estás seguro de que deseas retirar <span className="font-semibold text-foreground">{selectedAssignment?.product?.name}</span> de este vehículo?
                </p>
                <p className="mt-2 text-muted-foreground">
                    Esta acción no elimina el producto del almacén central, solo de este vehículo.
                </p>
            </ConfirmDialog>
        </div>
    );
}

export default function ProductsVehiclesPage() {
    return (
        <Suspense fallback={<div>Cargando...</div>}>
            <ProductsVehiclesContent />
        </Suspense>
    );
}
