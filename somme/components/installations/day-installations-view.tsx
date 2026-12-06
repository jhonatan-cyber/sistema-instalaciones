"use client";

import { useState, useMemo, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Sale } from "@/lib/types";
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  MapPin,
  Phone,
  Wrench,
  CheckCircle,
  AlertCircle,
  Search,
  CalendarDays,
  X,
  Eye,
  Trash2,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CompleteInstallationDialog } from "./complete-installation-dialog";
import { logger } from "@/lib/server/logger";
import {
  normalizeInstallationStatus,
  getInstallationStatusColor,
  getInstallationStatusIcon,
  getInstallationStatusLabel,
  isInstallationPendingLike,
  isInstallationInProgress,
  isInstallationTerminal,
  canRescheduleInstallation,
} from "./installation-status";

interface DayInstallationsViewProps {
  date: Date;
  installations: Sale[];
  onBack: () => void;
  onViewDetails: (sale: Sale) => void;
  onSchedule: (saleId: string) => void;
  onUpdateStatus?: (saleId: string, status: string, saleData?: {
    items: { productId: string; quantity: number; price: number }[];
    discount: number;
    iva: number;
    paymentMethod: string;
    installationDetails: string;
  }) => void;
  onDelete?: (saleId: string) => void;
}

export function DayInstallationsView({
  date,
  installations,
  onBack,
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

  const [localInstallations, setLocalInstallations] = useState<Sale[]>(installations);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [technicianFilter, setTechnicianFilter] = useState("all");
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [selectedSaleForCompletion, setSelectedSaleForCompletion] = useState<Sale | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every minute to refresh overdue status
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(timer);
  }, []);

  // Sincronizar estado local con las props del padre
  useEffect(() => {
    setLocalInstallations(installations);
  }, [installations]);

  // Aplicar filtros locales
  const filteredInstallations = useMemo(() => {
    let filtered = [...localInstallations];

    // Búsqueda
    if (search) {
      filtered = filtered.filter(
        (sale) =>
          sale.clientName?.toLowerCase().includes(search.toLowerCase()) ||
          sale.clientPhone?.includes(search) ||
          sale.installerName?.toLowerCase().includes(search.toLowerCase()) ||
          sale.items?.some((item) =>
            item.product?.name?.toLowerCase().includes(search.toLowerCase())
          )
      );
    }

    // Filtro por estado
    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (sale) => normalizeInstallationStatus(sale.installationStatus) === statusFilter
      );
    }

    // Filtro por técnico
    if (technicianFilter !== "all") {
      filtered = filtered.filter(
        (sale) => sale.installerName === technicianFilter
      );
    }

    return filtered;
  }, [localInstallations, search, statusFilter, technicianFilter]);

  // Obtener lista única de técnicos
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
      { pending: 0, inProgress: 0, completed: 0, cancelled: 0 }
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

    // Si vamos a finalizar una instalación, mostrar diálogo de productos del vehículo
    if (newStatus === "completada") {
      setSelectedSaleForCompletion(sale);
      setShowCompleteDialog(true);
      return;
    }

    // Para otros casos, actualizar directamente
    // Actualización optimista: actualizar el estado local inmediatamente
    setLocalInstallations(prev => 
      prev.map(s =>
        matchesInstallationRecord(s, sale)
          ? { ...s, installationStatus: newStatus }
          : s
      )
    );

    try {
      await onUpdateStatus(sale.id, newStatus);
      logger.info("✅ Estado actualizado exitosamente para:", sale.id);
    } catch (error) {
      logger.error("❌ Error actualizando estado, revirtiendo...", { error });
      // Revertir en caso de error
      setLocalInstallations(installations);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCompleteInstallation = async (data: {
    products: { productId: string; name: string; code: string; availableQuantity: number; selectedQuantity: number }[];
    notes: string;
    warrantyPhoto?: File;
  }) => {
    if (!onUpdateStatus || !selectedSaleForCompletion) return;

    logger.info("handleCompleteInstallation called with:", {
      products: data.products,
      notes: data.notes,
      warrantyPhoto: data.warrantyPhoto ? {
        name: data.warrantyPhoto.name,
        size: data.warrantyPhoto.size,
        type: data.warrantyPhoto.type
      } : null
    });

    setIsUpdating(true);
    // Actualización optimista
    setLocalInstallations(prev => 
      prev.map(s =>
        matchesInstallationRecord(s, selectedSaleForCompletion)
          ? { ...s, installationStatus: "completada" }
          : s
      )
    );

    try {
      // Convertir productos seleccionados al formato esperado por la API
      const saleData = {
        items: data.products.map(product => ({
          productId: product.productId,
          name: product.name,
          code: product.code,
          quantity: product.selectedQuantity,
          price: 0, // No necesitamos precio para el retiro de productos
        })),
        discount: 0,
        iva: 0,
        paymentMethod: "efectivo",
        installationDetails: data.notes || selectedSaleForCompletion.installationDetails || "",
        warrantyPhoto: data.warrantyPhoto,
      };

      logger.info("Calling onUpdateStatus with saleData:", saleData);

      await onUpdateStatus(selectedSaleForCompletion.id, "completada", saleData);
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

  const handleCompleteConfirm = async (saleData: {
    items: { productId: string; quantity: number; price: number }[];
    discount: number;
    iva: number;
    paymentMethod: string;
    installationDetails: string;
  }) => {
    if (!onUpdateStatus || !selectedSaleForCompletion) return;

    setShowCompleteDialog(false);
    setIsUpdating(true);
    try {
      await onUpdateStatus(selectedSaleForCompletion.id, "completada", saleData);
    } finally {
      setIsUpdating(false);
      setSelectedSaleForCompletion(null);
    }
  };

  const getStatusColor = (sale: Sale) => {
    const status = normalizeInstallationStatus(sale.installationStatus);

    // Verificar si está atrasada (solo para servicios técnicos con lógica de turno)
    if (sale.installationScheduledAt && !isInstallationTerminal(status)) {
      const scheduledDate = new Date(sale.installationScheduledAt);

      // Solo aplicar lógica de turno para servicios técnicos
      if (sale.serviceType === "technical_visit" && sale.shift) {
        const today = new Date();
        const isToday = scheduledDate.toDateString() === today.toDateString();

        if (isToday) {
          const currentHour = currentTime.getHours();

          // Turno mañana (8:00 - 12:00): atrasado después de las 12:00
          if (sale.shift === "morning" && currentHour >= 12) {
            return "bg-red-100 text-red-800";
          }

          // Turno tarde (14:00 - 18:00): atrasado después de las 18:00
          if (sale.shift === "afternoon" && currentHour >= 18) {
            return "bg-red-100 text-red-800";
          }
        } else if (scheduledDate < currentTime) {
          // Si es un día anterior, está atrasado
          return "bg-red-100 text-red-800";
        }
      } else {
        // Para instalaciones normales, usar la lógica anterior
        if (scheduledDate < currentTime) {
          return "bg-red-100 text-red-800";
        }
      }
    }

    return getInstallationStatusColor(status);
  };

  const getStatusIcon = (status: string) => {
    const StatusIcon = getInstallationStatusIcon(status);
    return <StatusIcon className="h-3 w-3" />;
  };

  const getStatusLabel = (status: string) => getInstallationStatusLabel(status);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        {/* Pendientes */}
        <Card className="hover:shadow-sm transition-shadow h-full border-amber-500/20 bg-linear-to-br from-card to-amber-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-amber-600 uppercase tracking-tighter">Pendientes</span>
              <div className="bg-amber-100 p-0.5 rounded sm:p-1.5">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-amber-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-amber-600 leading-none">
              {stats.pending}
            </div>
          </CardContent>
        </Card>

        {/* En progreso */}
        <Card className="hover:shadow-sm transition-shadow h-full border-orange-500/20 bg-linear-to-br from-card to-orange-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-orange-600 uppercase tracking-tighter">Activas</span>
              <div className="bg-orange-100 p-0.5 rounded sm:p-1.5">
                <Wrench className="h-3 w-3 sm:h-4 sm:w-4 text-orange-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-orange-600 leading-none">
              {stats.inProgress}
            </div>
          </CardContent>
        </Card>

        {/* Completadas */}
        <Card className="hover:shadow-sm transition-shadow h-full border-emerald-500/20 bg-linear-to-br from-card to-emerald-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-emerald-600 uppercase tracking-tighter">Cerradas</span>
              <div className="bg-emerald-100 p-0.5 rounded sm:p-1.5">
                <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-emerald-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-emerald-600 leading-none">
              {stats.completed}
            </div>
          </CardContent>
        </Card>

        {/* Canceladas */}
        <Card className="hover:shadow-sm transition-shadow h-full border-red-500/20 bg-linear-to-br from-card to-red-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-red-600 uppercase tracking-tighter">Cancel</span>
              <div className="bg-red-100 p-0.5 rounded sm:p-1.5">
                <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 text-red-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-red-600 leading-none">
              {stats.cancelled}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros Compactos - Estilo Flush */}
      <div className="flex flex-col gap-3">
        {/* Búsqueda */}
        <div className="relative w-full">
          <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">Buscar</span>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/60" />
            <Input
              id="installations-search-input"
              placeholder="Nombre, teléfono o producto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-9 rounded-xl border-border/40 h-10 bg-background w-full text-xs"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:flex lg:flex-row gap-3">
          {/* Filtro por estado */}
          <div className="flex flex-col gap-1.5 col-span-1 lg:flex-1">
            <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">Estado</span>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger id="status-filter" className="rounded-xl border-border/40 h-10 bg-background w-full text-xs">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pendiente">Pendiente</SelectItem>
                <SelectItem value="programada">Programado</SelectItem>
                <SelectItem value="en-progreso">En progreso</SelectItem>
                <SelectItem value="completada">Completado</SelectItem>
                <SelectItem value="cancelada">Cancelado</SelectItem>
                <SelectItem value="sin_instalacion">Sin instalación</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Filtro por técnico */}
          {technicians.length > 0 && (
            <div className="flex flex-col gap-1.5 col-span-1 lg:flex-1">
              <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">Técnico</span>
              <Select
                value={technicianFilter}
                onValueChange={setTechnicianFilter}
              >
                <SelectTrigger id="technician-filter" className="rounded-xl border-border/40 h-10 bg-background w-full text-xs">
                  <SelectValue placeholder="Técnico" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {technicians.map((technician) => (
                    <SelectItem key={technician} value={technician}>
                      {technician}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Botón de Limpiar (Solo si hay filtros activos) */}
        {activeFilters > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="h-8 w-fit text-[10px] font-bold uppercase tracking-tight text-muted-foreground hover:text-primary transition-colors"
          >
            <X className="h-3 w-3 mr-1" />
            Limpiar filtros ({activeFilters})
          </Button>
        )}
      </div>

      {/* Lista de Instalaciones */}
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
            {/* Vista de Cards para móvil */}
            <div className="block md:hidden">
              <div className="space-y-2 pb-6">
                {filteredInstallations.map((sale) => {
                  const statusColor = getStatusColor(sale);
                  // Extract border class or simulate it
                  const borderClass = statusColor.includes('red') ? 'border-red-200' :
                    statusColor.includes('yellow') ? 'border-yellow-200' :
                      statusColor.includes('orange') ? 'border-orange-200' :
                        statusColor.includes('green') ? 'border-green-200' : 'border-border/40';

                  return (
                    <Card key={sale.id} className={`hover:shadow-sm transition-shadow border ${borderClass} overflow-hidden shadow-none bg-background`}>
                      <CardContent className="p-3">
                        <div className="flex flex-col gap-2">
                          {/* Header: Cliente y ID */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-xs truncate leading-none mb-1">
                                {sale.client?.firstName && sale.client?.lastName
                                  ? `${sale.client.firstName} ${sale.client.lastName}`
                                  : sale.clientName || "N/A"}
                              </h3>
                              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium uppercase tracking-tight">
                                <span className="opacity-70">#{sale.id.slice(-6).toUpperCase()}</span>
                                <span className="h-2 w-px bg-border/60" />
                                <Badge variant="outline" className="h-4 px-1.5 text-[8px] font-bold uppercase border-blue-200 bg-blue-50 text-blue-700">
                                  {sale.serviceType === "technical_visit" ? "Soporte Técnico" : "Instalación"}
                                </Badge>
                              </div>
                            </div>
                            <Badge className={`${statusColor} text-[9px] px-1.5 py-0 h-4 border-none font-bold uppercase tracking-tighter shrink-0`}>
                              {getStatusLabel(sale.installationStatus || "pendiente")}
                            </Badge>
                          </div>

                          {/* Info Grid: Teléfono, Técnico y Horario */}
                          <div className="grid grid-cols-2 gap-2 bg-muted/30 rounded-lg p-2 border border-border/20">
                            <div className="flex flex-col">
                              <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none mb-0.5">Teléfono</span>
                              <span className="text-[10px] font-bold truncate">{sale.clientPhone || "-"}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none mb-0.5">Técnico</span>
                              <span className="text-[10px] font-bold truncate">{sale.installerName || "-"}</span>
                            </div>
                            <div className="flex flex-col col-span-2 mt-1 pt-1 border-t border-border/10">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-2.5 w-2.5 text-muted-foreground" />
                                  <span className="text-[9px] font-bold">
                                    {(() => {
                                      if (sale.serviceType === "technical_visit" && sale.shift) {
                                        return sale.shift === "morning" ? "08:00 - 12:00" : "14:00 - 18:00";
                                      }
                                      if (sale.timeStart && sale.timeEnd) {
                                        return `${sale.timeStart} - ${sale.timeEnd}`;
                                      }
                                      return "Por definir";
                                    })()}
                                  </span>
                                </div>
                                {sale.clientAddress && (
                                  <span className="text-[9px] text-muted-foreground truncate max-w-[150px] italic">
                                    {sale.clientAddress}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Trabajos a realizar (alcance) */}
                          {sale.workToDo && (
                            <div className="mt-2 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900 rounded-lg p-2">
                              <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none">
                                Trabajos a realizar
                              </span>
                              <p className="text-[10px] font-medium text-foreground mt-0.5 whitespace-pre-wrap leading-snug">
                                {sale.workToDo}
                              </p>
                            </div>
                          )}

                          {/* Aviso de cobro extra */}
                          {sale.extraChargesApplicable && (
                            <div className="mt-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-lg p-2">
                              <span className="text-[8px] text-amber-700 dark:text-amber-400 uppercase font-bold leading-none">
                                Aviso: cobro extra
                              </span>
                              <p className="text-[10px] font-medium text-amber-900 dark:text-amber-200 mt-0.5 leading-snug">
                                Trabajos o materiales fuera del presupuesto se cobran aparte.
                                {sale.extraChargesNote
                                  ? ` ${sale.extraChargesNote}`
                                  : ""}
                              </p>
                            </div>
                          )}

                          {/* Acciones compactas horizontales */}
                          <div className="flex gap-1.5 mt-0.5">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="h-7 w-10 text-[10px] font-bold uppercase tracking-tight py-0 bg-secondary/50 px-0"
                                  onClick={() => onViewDetails(sale)}
                                >
                                  <Eye className="h-3 w-3" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Ver detalles</TooltipContent>
                            </Tooltip>

                            {onDelete &&
                              canRescheduleInstallation(sale.installationStatus) && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 w-10 text-[10px] font-bold uppercase tracking-tight py-0 text-red-600 hover:text-red-700 hover:bg-red-50 px-0"
                                      onClick={() => onDelete(sale.id)}
                                      disabled={isUpdating}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Eliminar instalación</TooltipContent>
                                </Tooltip>
                              )}

                            {/* Botón Reprogramar (Móvil) */}
                            {canRescheduleInstallation(sale.installationStatus) && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-10 text-[10px] font-bold uppercase tracking-tight py-0 text-amber-600 hover:text-amber-700 hover:bg-amber-50 px-0"
                                    onClick={() => onSchedule(sale.id)}
                                    disabled={isUpdating}
                                  >
                                    <CalendarDays className="h-3 w-3" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Reprogramar instalación</TooltipContent>
                                </Tooltip>
                              )}

                            {/* Botón Dinámico de Estado */}
                            {(() => {
                              const status = normalizeInstallationStatus(sale.installationStatus);
                              if (isInstallationPendingLike(status)) {
                                return (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="default"
                                        className="h-7 flex-1 text-[10px] font-bold uppercase tracking-tight py-0 bg-green-600 hover:bg-green-700 text-white"
                                        onClick={() => handleStatusUpdate(sale, "en-progreso")}
                                        disabled={isUpdating}
                                      >
                                        <CheckCircle className="h-3 w-3 mr-1" />
                                        Iniciar
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Iniciar instalación</TooltipContent>
                                  </Tooltip>
                                );
                              }
                              if (isInstallationInProgress(status)) {
                                return (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="default"
                                        className="h-7 flex-1 text-[10px] font-bold uppercase tracking-tight py-0 bg-emerald-600 hover:bg-emerald-700 text-white"
                                        onClick={() => handleStatusUpdate(sale, "completada")}
                                        disabled={isUpdating}
                                      >
                                        <CheckCircle className="h-3 w-3 mr-1" />
                                        Finalizar
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Finalizar y retirar productos</TooltipContent>
                                  </Tooltip>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Vista de tabla para desktop */}
            <div className="hidden md:block">
              <div className="space-y-4">
                {filteredInstallations.map((sale) => (
                  <Card key={sale.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-4">
                          {/* Header con badges */}
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(sale)}>
                              <div className="flex items-center gap-1">
                                {getStatusIcon(sale.installationStatus || "pendiente")}
                                <span className="text-sm">
                                  {getStatusLabel(sale.installationStatus || "pendiente")}
                                </span>
                              </div>
                            </Badge>

                            <Badge
                              variant="outline"
                              className={
                                sale.serviceType === "technical_visit"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : "bg-purple-50 text-purple-700 border-purple-200"
                              }
                            >
                              {sale.serviceType === "technical_visit" ? "Soporte Técnico" : "Instalación"}
                            </Badge>

                            {(() => {
                              if (sale.installationScheduledAt &&
                                !isInstallationTerminal(sale.installationStatus)) {
                                const scheduledDate = new Date(sale.installationScheduledAt);
                                let isOverdue = false;

                                if (sale.serviceType === "technical_visit" && sale.shift) {
                                  const today = new Date();
                                  const isToday = scheduledDate.toDateString() === today.toDateString();

                                  if (isToday) {
                                    const currentHour = currentTime.getHours();
                                    if (sale.shift === "morning" && currentHour >= 12) {
                                      isOverdue = true;
                                    }
                                    if (sale.shift === "afternoon" && currentHour >= 18) {
                                      isOverdue = true;
                                    }
                                  } else if (scheduledDate < currentTime) {
                                    isOverdue = true;
                                  }
                                } else {
                                  if (scheduledDate < currentTime) {
                                    isOverdue = true;
                                  }
                                }

                                if (isOverdue) {
                                  return (
                                    <Badge variant="outline" className="bg-red-50 text-red-600 border-red-200">
                                      Atrasada
                                    </Badge>
                                  );
                                }
                              }
                              return null;
                            })()}

                            <span className="text-sm text-muted-foreground">
                              #{sale.id.slice(-8).toUpperCase()}
                            </span>
                          </div>

                          {/* Información principal */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <h3 className="font-semibold text-lg">
                                {sale.client?.firstName && sale.client?.lastName
                                  ? `${sale.client.firstName} ${sale.client.lastName}`
                                  : sale.clientName || "N/A"}
                              </h3>
                              {sale.clientPhone && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                  <Phone className="h-4 w-4" />
                                  {sale.clientPhone}
                                </div>
                              )}
                              {(sale.clientAddress || sale.client?.address) && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                  <MapPin className="h-4 w-4" />
                                  <span className="truncate">
                                    {sale.clientAddress || sale.client?.address}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div>
                              {sale.installerName && (
                                <div className="flex items-center gap-2 text-sm">
                                  <Wrench className="h-4 w-4 text-muted-foreground" />
                                  <span className="font-medium">{sale.installerName}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                <Clock className="h-4 w-4" />
                                <span>
                                  {(() => {
                                    if (sale.serviceType === "technical_visit" && sale.shift) {
                                      return sale.shift === "morning" ? "08:00-12:00" : "14:00-18:00";
                                    }
                                    if (sale.timeStart && sale.timeEnd) {
                                      return `${sale.timeStart}-${sale.timeEnd}`;
                                    }
                                    if (sale.installationScheduledAt) {
                                      return new Date(sale.installationScheduledAt).toLocaleTimeString("es-ES", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      });
                                    }
                                    return "N/A";
                                  })()}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => onViewDetails(sale)}
                                    className="rounded-full h-8 w-8"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Ver toda la información</TooltipContent>
                              </Tooltip>

                              {/* Botón Iniciar */}
                              {isInstallationPendingLike(sale.installationStatus) && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="icon"
                                        onClick={() => handleStatusUpdate(sale, "en-progreso")}
                                        disabled={isUpdating}
                                        className="bg-green-600 hover:bg-green-700 text-white rounded-full h-8 w-8"
                                      >
                                        <CheckCircle className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Comenzar el trabajo de instalación</TooltipContent>
                                  </Tooltip>
                                )}

                              {/* Botón Reprogramar */}
                              {canRescheduleInstallation(sale.installationStatus) && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={() => onSchedule(sale.id)}
                                        disabled={isUpdating}
                                        className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded-full h-8 w-8"
                                      >
                                        <CalendarDays className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Reprogramar instalación</TooltipContent>
                                  </Tooltip>
                                )}

                              {/* Botón Eliminar */}
                              {onDelete &&
                                canRescheduleInstallation(sale.installationStatus) && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={() => onDelete(sale.id)}
                                        disabled={isUpdating}
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50 rounded-full h-8 w-8"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Eliminar permanentemente</TooltipContent>
                                  </Tooltip>
                                )}

                              {/* Botón Finalizar */}
                              {isInstallationInProgress(sale.installationStatus) && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        onClick={() => handleStatusUpdate(sale, "completada")}
                                        disabled={isUpdating}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full"
                                      >
                                        Finalizar
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Completar y registrar productos</TooltipContent>
                                  </Tooltip>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal de completar instalación */}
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
