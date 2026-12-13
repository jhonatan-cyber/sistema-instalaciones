"use client";

import { useState, useMemo, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Sale } from "@/lib/types";
import { Calendar as CalendarIcon } from "lucide-react";
import { CompleteInstallationDialog } from "./complete-installation-dialog";
import { DayInstallationsFilters } from "./day-installations-filters";
import { DayInstallationDesktopCard } from "./day-installation-desktop-card";
import { DayInstallationMobileCard } from "./day-installation-mobile-card";
import { logger } from "@/lib/server/logger";
import { normalizeInstallationStatus } from "./installation-status";

interface DayInstallationsViewProps {
  date: Date;
  installations: Sale[];
  onBack: () => void;
  onViewDetails: (sale: Sale) => void;
  onSchedule: (saleId: string) => void;
  onUpdateStatus?: (
    saleId: string,
    status: string,
    saleData?: {
      items: { productId: string; quantity: number; price: number }[];
      discount: number;
      iva: number;
      paymentMethod: string;
      installationDetails: string;
    },
  ) => void;
  onDelete?: (saleId: string) => void;
}

export function DayInstallationsView({
  installations,
  onViewDetails,
  onSchedule,
  onUpdateStatus,
  onDelete,
}: DayInstallationsViewProps) {
  const matchesInstallationRecord = (sale: Sale, target: Sale) => {
    const saleId = sale.id;
    const saleInstallationId = sale.installationId;
    const targetId = target.id;
    const targetInstallationId = target.installationId;

    return (
      saleId === targetId ||
      saleId === targetInstallationId ||
      saleInstallationId === targetId ||
      saleInstallationId === targetInstallationId
    );
  };

  const [localInstallations, setLocalInstallations] =
    useState<Sale[]>(installations);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [technicianFilter, setTechnicianFilter] = useState("all");
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [selectedSaleForCompletion, setSelectedSaleForCompletion] =
    useState<Sale | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setLocalInstallations(installations);
  }, [installations]);

  const filteredInstallations = useMemo(() => {
    let filtered = [...localInstallations];

    if (search) {
      filtered = filtered.filter(
        (sale) =>
          sale.clientName?.toLowerCase().includes(search.toLowerCase()) ||
          sale.clientPhone?.includes(search) ||
          sale.installerName?.toLowerCase().includes(search.toLowerCase()) ||
          sale.items?.some((item) =>
            item.product?.name?.toLowerCase().includes(search.toLowerCase()),
          ),
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (sale) =>
          normalizeInstallationStatus(sale.installationStatus) === statusFilter,
      );
    }

    if (technicianFilter !== "all") {
      filtered = filtered.filter(
        (sale) => sale.installerName === technicianFilter,
      );
    }

    return filtered;
  }, [localInstallations, search, statusFilter, technicianFilter]);

  const technicians = useMemo(() => {
    const uniqueTechnicians = new Set<string>();
    localInstallations.forEach((sale) => {
      if (sale.installerName) {
        uniqueTechnicians.add(sale.installerName);
      }
    });
    return Array.from(uniqueTechnicians).sort();
  }, [localInstallations]);

  const stats = useMemo(() => {
    return localInstallations.reduce(
      (acc, sale) => {
        const s = normalizeInstallationStatus(sale.installationStatus);
        if (s === "pendiente" || s === "sin_instalacion") acc.pending++;
        if (s === "en-progreso") acc.inProgress++;
        if (s === "completada") acc.completed++;
        if (s === "cancelada") acc.cancelled++;
        return acc;
      },
      { pending: 0, inProgress: 0, completed: 0, cancelled: 0 },
    );
  }, [localInstallations]);

  const activeFilters = [
    search,
    statusFilter !== "all",
    technicianFilter !== "all",
  ].filter(Boolean).length;

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setTechnicianFilter("all");
  };

  const handleStatusUpdate = async (sale: Sale, newStatus: string) => {
    if (!onUpdateStatus) return;

    if (newStatus === "completada") {
      setSelectedSaleForCompletion(sale);
      setShowCompleteDialog(true);
      return;
    }

    setLocalInstallations((prev) =>
      prev.map((s) =>
        matchesInstallationRecord(s, sale)
          ? { ...s, installationStatus: newStatus }
          : s,
      ),
    );

    try {
      await onUpdateStatus(sale.id, newStatus);
      logger.info("✅ Estado actualizado exitosamente para:", sale.id);
    } catch (error) {
      logger.error("❌ Error actualizando estado, revirtiendo...", { error });

      setLocalInstallations(installations);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCompleteInstallation = async (data: {
    products: {
      productId: string;
      name: string;
      code: string;
      availableQuantity: number;
      selectedQuantity: number;
    }[];
    notes: string;
    warrantyPhoto?: File;
  }) => {
    if (!onUpdateStatus || !selectedSaleForCompletion) return;

    logger.info("handleCompleteInstallation called with:", {
      products: data.products,
      notes: data.notes,
      warrantyPhoto: data.warrantyPhoto
        ? {
            name: data.warrantyPhoto.name,
            size: data.warrantyPhoto.size,
            type: data.warrantyPhoto.type,
          }
        : null,
    });

    setIsUpdating(true);

    setLocalInstallations((prev) =>
      prev.map((s) =>
        matchesInstallationRecord(s, selectedSaleForCompletion)
          ? { ...s, installationStatus: "completada" }
          : s,
      ),
    );

    try {
      const saleData = {
        items: data.products.map((product) => ({
          productId: product.productId,
          name: product.name,
          code: product.code,
          quantity: product.selectedQuantity,
          price: 0,
        })),
        discount: 0,
        iva: 0,
        paymentMethod: "efectivo",
        installationDetails:
          data.notes || selectedSaleForCompletion.installationDetails || "",
        warrantyPhoto: data.warrantyPhoto,
      };

      logger.info("Calling onUpdateStatus with saleData:", saleData);

      await onUpdateStatus(
        selectedSaleForCompletion.id,
        "completada",
        saleData,
      );
      logger.info("✅ Instalación completada exitosamente");
      setShowCompleteDialog(false);
    } catch (error) {
      logger.error("Error completando instalación, revirtiendo...", { error });
      setLocalInstallations(installations);
    } finally {
      setIsUpdating(false);
      setSelectedSaleForCompletion(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <DayInstallationsFilters
        activeFilters={activeFilters}
        onClearFilters={handleClearFilters}
        onSearchChange={setSearch}
        onStatusChange={setStatusFilter}
        onTechnicianChange={setTechnicianFilter}
        search={search}
        stats={stats}
        statusFilter={statusFilter}
        technicianFilter={technicianFilter}
        technicians={technicians}
      />

      <div className="space-y-4">
        {filteredInstallations.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <CalendarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {installations.length === 0
                  ? "No hay instalaciones"
                  : "No hay resultados"}
              </h3>
              <p className="text-gray-500">
                {installations.length === 0
                  ? "No se encontraron instalaciones programadas para esta fecha."
                  : "No se encontraron instalaciones con los filtros aplicados."}
              </p>
              {activeFilters > 0 && (
                <Button
                  variant="outline"
                  onClick={handleClearFilters}
                  className="mt-4 rounded-full"
                >
                  Limpiar filtros
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="block md:hidden">
              <div className="space-y-2 pb-6">
                {filteredInstallations.map((sale) => (
                  <DayInstallationMobileCard
                    currentTime={currentTime}
                    isUpdating={isUpdating}
                    key={sale.id}
                    onDelete={onDelete}
                    onSchedule={onSchedule}
                    onStatusUpdate={handleStatusUpdate}
                    onViewDetails={onViewDetails}
                    sale={sale}
                  />
                ))}
              </div>
            </div>

            <div className="hidden md:block">
              <div className="space-y-4">
                {filteredInstallations.map((sale) => (
                  <DayInstallationDesktopCard
                    currentTime={currentTime}
                    isUpdating={isUpdating}
                    key={sale.id}
                    onDelete={onDelete}
                    onSchedule={onSchedule}
                    onStatusUpdate={handleStatusUpdate}
                    onViewDetails={onViewDetails}
                    sale={sale}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <CompleteInstallationDialog
        open={showCompleteDialog}
        onOpenChange={setShowCompleteDialog}
        installation={selectedSaleForCompletion}
        onComplete={handleCompleteInstallation}
        isLoading={isUpdating}
      />
    </div>
  );
}
