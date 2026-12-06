"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

import { InstallationKit, InstallationKitComponent, Product, Sale, Vehicle } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { formatCurrency } from "@/lib/format-utils";
import {
  Loader2,
  Calendar as CalendarIcon,
  Clock,
  User as UserIcon,
  DollarSign,
  FileText,
  MapPin,
  Phone,
  Settings,
  Sun,
  Moon,
  Wrench,
  CalendarClock,
  Package,
  Trash2,
  ArrowLeft,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import { useInstallationKits } from "@/hooks/use-installation-kits";
import { useProducts } from "@/hooks/use-products-query";
import { InstallationPrint, openPrintWindow } from "./installation-print";
import { logger } from "@/lib/server/logger";

const installationSchema = z
  .object({
    serviceType: z.enum(["installation", "technical_visit"], {
      required_error: "El tipo de servicio es requerido",
    }),
    date: z
      .date({
        required_error: "La fecha es requerida",
      })
      .refine(
        (date) => {
          const now = new Date();
          const currentHour = now.getHours();
          const selectedDate = new Date(date);
          selectedDate.setHours(0, 0, 0, 0);
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (currentHour >= 18) {
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            return selectedDate >= tomorrow;
          }

          return selectedDate >= today;
        },
        {
          message: "La fecha no puede ser anterior a la fecha mínima permitida",
        },
      ),
    shift: z.enum(["morning", "afternoon"], {
      required_error: "El turno es requerido",
    }),
    timeStart: z
      .string()
      .optional()
      .refine(
        (time) => {
          if (!time) return true;
          const [hours] = time.split(":").map(Number);
          return hours >= 8 && hours < 18;
        },
        {
          message: "La hora de inicio debe estar entre las 08:00 y las 18:00",
        },
      ),
    timeEnd: z
      .string()
      .optional()
      .refine(
        (time) => {
          if (!time) return true;
          const [hours] = time.split(":").map(Number);
          return hours >= 8 && hours <= 18;
        },
        {
          message: "La hora de fin debe estar entre las 08:00 y las 18:00",
        },
      ),
    vehicleId: z.string().optional(),
    commission: z.number().min(0, "La comisión debe ser mayor o igual a 0"),
    details: z.string().optional(),
    manualClientName: z.string().optional(),
    manualClientPhone: z.string().min(1, "El teléfono es requerido").optional(),
    manualClientCi: z.string().min(1, "El CI es requerido").optional(),
    manualClientAddress: z
      .string()
      .min(1, "La dirección es requerida")
      .optional(),
    manualInstallationCost: z.coerce
      .number()
      .min(0, "El precio debe ser mayor or igual a 0")
      .optional(),
    technicalDescription: z.string().optional(),
    technicalDiagnosis: z.string().optional(),
    workToDo: z.string().optional(),
    extraChargesApplicable: z.boolean().default(false),
    extraChargesNote: z.string().optional(),
    kits: z
      .array(
        z.object({
          kitId: z.string(),
          quantity: z.number().min(1),
          unitPrice: z.number(),
          name: z.string(),
          description: z.string().optional(),
          components: z.array(z.unknown()).optional(),
          features: z.array(z.unknown()).optional(),
          warranty: z.string().optional(),
        }),
      )
      .optional()
      .default([]),
  })
  .refine(
    (data) => {
      if (data.timeStart && data.timeEnd) {
        const [startHours, startMinutes] = data.timeStart
          .split(":")
          .map(Number);
        const [endHours, endMinutes] = data.timeEnd.split(":").map(Number);

        const startTime = startHours * 60 + startMinutes;
        const endTime = endHours * 60 + endMinutes;

        return endTime > startTime;
      }
      return true;
    },
    {
      message: "La hora de fin debe ser posterior a la hora de inicio",
      path: ["timeEnd"],
    },
  );

type InstallationFormData = z.infer<typeof installationSchema>;

type InstallationFormKit = InstallationFormData["kits"][number];

type KitComponent = string | InstallationKitComponent;

type KitOption =
  | InstallationKit
  | { id: "custom-kit-id-somme"; name: string };

type ExistingInstallationKit = {
  kitId?: string;
  name?: string | null;
  quantity?: number;
  unitPrice?: number;
  components?: unknown[];
  features?: unknown[];
  kit?: { name?: string | null; components?: unknown[] };
};

type ExistingInstallation = {
  id?: string;
  serviceType?: string | null;
  shift?: string | null;
  installationScheduledAt?: string | Date;
  vehicleId?: string | null;
  installerCommission?: number;
  installationDetails?: string | null;
  clientName?: string | null;
  clientPhone?: string | null;
  clientCi?: string | null;
  clientAddress?: string | null;
  installationCost?: number;
  technicalDescription?: string | null;
  technicalDiagnosis?: string | null;
  workToDo?: string | null;
  kits?: unknown[];
};

interface ScheduleInstallationFormProps {
  saleId?: string;
  defaultDate?: Date | null;
  existingData?: ExistingInstallation;
  isRescheduling?: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
}

function buildScheduledAt(date: Date, timeStart?: string): string {
  const [hours, minutes] = (timeStart || "08:00").split(":");
  const d = new Date(date);
  d.setHours(parseInt(hours, 10));
  d.setMinutes(parseInt(minutes, 10));
  d.setSeconds(0);
  d.setMilliseconds(0);
  return d.toISOString();
}

function CustomKitEquipmentEditor({
  index,
  kit,
  onComponentsChange,
}: {
  index: number;
  kit: InstallationFormKit;
  onComponentsChange: (index: number, comps: KitComponent[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: productsData, isLoading: isLoadingProducts } = useProducts({
    search: search.trim(),
    limit: 50,
  });

  const products = productsData?.data ?? [];

  const addComponent = (productId: string | undefined, name: string) => {
    const current: KitComponent[] = [...(kit.components || [])] as KitComponent[];
    const existingIndex = current.findIndex(
      (c) =>
        typeof c !== "string" &&
        c.productId === productId &&
        c.name === name,
    );
    if (existingIndex >= 0) {
      const existing = current[existingIndex];
      if (typeof existing !== "string") {
        existing.quantity = (existing.quantity || 1) + 1;
      }
    } else {
      current.push({
        productId,
        name,
        quantity: 1,
      });
    }
    onComponentsChange(index, current);
    setOpen(false);
    setSearch("");
  };

  const pickFromCatalog = (product: Product) => {
    addComponent(product.id, product.name);
  };

  const pickFreeText = () => {
    const freeName = search.trim();
    if (!freeName) return;
    addComponent(undefined, freeName);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="h-9 rounded-full flex-1 justify-start font-normal text-sm text-muted-foreground"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Buscar producto...</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-full min-w-[260px] p-0"
            sideOffset={6}
          >
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Nombre, código, marca..."
                value={search}
                onValueChange={setSearch}
              />
              <CommandList className="max-h-[240px] overflow-y-auto">
                {isLoadingProducts && (
                  <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Buscando en catálogo...
                  </div>
                )}
                {!isLoadingProducts && products.length === 0 && (
                  <CommandEmpty>Sin resultados</CommandEmpty>
                )}
                <CommandGroup>
                  <CommandItem
                    value="__free__"
                    onSelect={pickFreeText}
                    className="justify-between border-b border-border/40 last:border-none"
                  >
                    <span>
                      Usar "
                      <span className="font-medium text-primary">
                        {search.trim() || "escriba un producto"}
                      </span>
                      " como producto
                    </span>
                    <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </CommandItem>
                  {products.map((product) => (
                    <CommandItem
                      key={product.id}
                      value={product.id}
                      onSelect={() => pickFromCatalog(product)}
                      className="flex flex-col items-start py-2"
                    >
                      <span className="font-medium truncate w-full">
                        {product.name}
                      </span>
                      <span className="text-xs text-muted-foreground truncate w-full">
                        {product.code} · {product.brand} {product.model}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

export function ScheduleInstallationForm({
  saleId,
  defaultDate,
  existingData,
  isRescheduling = false,
  onSuccess,
  onCancel,
}: ScheduleInstallationFormProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const isListMode = !saleId;

  const { data: kitsData, isLoading: isLoadingKits } = useInstallationKits({
    status: "active",
  });

  const form = useForm<InstallationFormData>({
    resolver: zodResolver(installationSchema),
    defaultValues: {
      serviceType: (existingData?.serviceType as
        | "installation"
        | "technical_visit") || "installation",
      shift: (existingData?.shift as "morning" | "afternoon") || "morning",
      date: existingData?.installationScheduledAt
        ? (() => {
            const date = new Date(existingData.installationScheduledAt);
            const year = date.getFullYear();
            const month = date.getMonth();
            const day = date.getDate();
            return new Date(year, month, day);
          })()
        : defaultDate
          ? (() => {
              const date = new Date(defaultDate);
              const year = date.getFullYear();
              const month = date.getMonth();
              const day = date.getDate();
              return new Date(year, month, day);
            })()
          : (() => {
              const now = new Date();
              const currentHour = now.getHours();
              if (currentHour >= 18) {
                const tomorrow = new Date(now);
                tomorrow.setDate(tomorrow.getDate() + 1);
                tomorrow.setHours(0, 0, 0, 0);
                return tomorrow;
              }
              now.setHours(0, 0, 0, 0);
              return now;
            })(),
      timeStart: existingData?.installationScheduledAt
        ? new Date(existingData.installationScheduledAt).toLocaleTimeString(
            "es-ES",
            { hour: "2-digit", minute: "2-digit" },
          )
        : "",
      timeEnd: existingData?.installationScheduledAt
        ? (() => {
            const date = new Date(existingData.installationScheduledAt);
            date.setMinutes(date.getMinutes() + 30);
            return date.toLocaleTimeString("es-ES", {
              hour: "2-digit",
              minute: "2-digit",
            });
          })()
        : "",
      vehicleId: existingData?.vehicleId || "none",
      commission: existingData?.installerCommission || 0,
      details: existingData?.installationDetails || "",
      manualClientName: existingData?.clientName || "",
      manualClientPhone: existingData?.clientPhone || "",
      manualClientCi: existingData?.clientCi || "",
      manualClientAddress: existingData?.clientAddress || "",
      manualInstallationCost: existingData?.installationCost || 0,
      technicalDescription: existingData?.technicalDescription || "",
      technicalDiagnosis: existingData?.technicalDiagnosis || "",
      workToDo: existingData?.workToDo || "",
      extraChargesApplicable: true,
      extraChargesNote: "Se cobrará extra por trabajos que no estén en el presupuesto realizado.",
      kits:
        existingData?.kits?.map((item) => {
          const k = item as ExistingInstallationKit;
          return {
            kitId: k.kitId,
            name: k.name || k.kit?.name || "Kit de instalación",
            quantity: k.quantity,
            unitPrice: k.unitPrice,
            components: k.components || k.kit?.components || [],
          };
        }) || [],
    },
  });

  useEffect(() => {
    fetchVehicles();
  }, []);

  const watchedKits = form.watch("kits");
  const [kitSelectOpen, setKitSelectOpen] = useState(false);
  const [kitSearch, setKitSearch] = useState("");
  useEffect(() => {
    if (watchedKits && watchedKits.length > 0) {
      const totalKits = watchedKits.reduce(
        (sum, kit) => sum + kit.unitPrice * kit.quantity,
        0,
      );
      form.setValue("manualInstallationCost", totalKits, { shouldDirty: true });
    }
  }, [watchedKits, form]);

  async function fetchVehicles() {
    try {
      const data = await apiFetchJson<Vehicle[]>("/api/vehicles");
      const vehiclesArray = Array.isArray(data) ? data : [];
      const activeVehicles = vehiclesArray.filter(
        (vehicle) => vehicle.activo,
      );
      setVehicles(activeVehicles);
    } catch (error) {
      logger.error("Error fetching vehicles:", error);
      setVehicles([]);
    }
  }

  async function onSubmit(values: InstallationFormData) {
    const scheduledAt = buildScheduledAt(
      values.date,
      values.timeStart || "08:00",
    );
    const targetSaleId = saleId;

    const isManualInstallation = isListMode && !targetSaleId;

    if (isManualInstallation && !values.manualClientName?.trim()) {
      toast.error("Por favor ingresa el nombre del cliente");
      return;
    }

    if (isManualInstallation) {
      if (!values.manualClientPhone?.trim()) {
        toast.error("El teléfono es requerido para instalaciones manuales");
        return;
      }
      if (!values.manualClientCi?.trim()) {
        toast.error("El CI es requerido para instalaciones manuales");
        return;
      }
      if (!values.manualClientAddress?.trim()) {
        toast.error("La dirección es requerida para instalaciones manuales");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      let clientName = "Cliente Manual";
      let clientAddress = null;
      let clientCi = null;
      let clientId = null;

      if (targetSaleId) {
        const sale = await apiFetchJson<Sale>(`/api/sales/${targetSaleId}`);
        clientName = sale.client
          ? `${sale.client.firstName} ${sale.client.lastName}`
          : sale.clientName || "Cliente sin nombre";

        clientAddress = sale.client?.address || sale.clientAddress || null;
        clientId = sale.clientId || null;
        clientCi = sale.client?.ci || sale.clientCi || null;
      } else {
        clientName = values.manualClientName || "Cliente Manual";
        clientAddress = values.manualClientAddress || null;
        clientCi = values.manualClientCi || null;
      }

      let installerIds: string[] = [];
      if (values.vehicleId && values.vehicleId !== "none") {
        const selectedVehicle = vehicles.find((v) => v.id === values.vehicleId);
        if (selectedVehicle && selectedVehicle.operators) {
          installerIds = selectedVehicle.operators.map((op) => op.id);
        }
      }

      const result = await apiFetchJson<{ id: string }>(`/api/installations`, {
        method: "POST",
        body: JSON.stringify({
          id: existingData?.id || null,
          serviceType: values.serviceType,
          shift: values.shift,
          saleId: targetSaleId || null,
          scheduledAt,
          timeStart: values.timeStart || "08:00",
          timeEnd: values.timeEnd || "18:00",
          vehicleId: values.vehicleId === "none" ? null : values.vehicleId,
          installerIds: installerIds.length > 0 ? installerIds : null,
          installerCommission: values.commission || 0,
          installationDetails: values.details || null,
          clientName,
          clientAddress,
          clientId,
          clientPhone: values.manualClientPhone || null,
          clientCi: clientCi || null,
          installationCost: values.manualInstallationCost || 0,
          technicalDescription: values.technicalDescription || null,
          technicalDiagnosis: values.technicalDiagnosis || null,
          workToDo: values.workToDo || null,
          extraChargesApplicable: true,
          extraChargesNote: "Se cobrará extra por trabajos que no estén en el presupuesto realizado.",
          kits:
            values.kits?.map((k) => ({
              kitId: k.kitId,
              name: k.name,
              description: k.description || null,
              components: k.components || null,
              features: k.features || null,
              warranty: k.warranty || null,
              quantity: k.quantity,
              unitPrice: k.unitPrice,
            })) || [],
        }),
      });

      toast.success(
        values.serviceType === "technical_visit"
          ? "Servicio técnico programado correctamente"
          : "Instalación programada correctamente",
      );

      window.dispatchEvent(
        new CustomEvent(
          isRescheduling ? "installation-updated" : "installation-created",
          {
            detail: {
              installationId: result.id,
              serviceType: values.serviceType,
              isRescheduling,
            },
          },
        ),
      );

      triggerPrint();

      onSuccess?.();
      form.reset();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : values.serviceType === "technical_visit"
            ? "Error al programar servicio técnico"
            : "Error al programar instalación",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const isTechnicalVisit = form.watch("serviceType") === "technical_visit";

  const printSale = {
    id: existingData?.id || "NUEVO",
    serviceType: form.watch("serviceType"),
    shift: form.watch("shift"),
    timeStart: form.watch("timeStart"),
    timeEnd: form.watch("timeEnd"),
    installationScheduledAt: form.watch("date")
      ? new Date(form.watch("date")).toISOString()
      : null,
    clientName:
      form.watch("manualClientName") ||
      existingData?.clientName ||
      null,
    clientAddress:
      form.watch("manualClientAddress") ||
      existingData?.clientAddress ||
      null,
    clientPhone:
      form.watch("manualClientPhone") ||
      existingData?.clientPhone ||
      null,
    kits:
      (form.watch("kits") || []).map((k) => ({
        quantity: k.quantity,
        unitPrice: k.unitPrice,
        kit: {
          name: k.name,
          description: k.description,
          features: k.features,
          components: k.components as Array<string | { name: string; quantity?: number }> | undefined,
          warranty: k.warranty,
        },
      })) || [],
    installationCost: form.watch("manualInstallationCost") || 0,
    workToDo: form.watch("workToDo") || null,
    installationDetails: form.watch("details") || null,
    technicalDescription:
      form.watch("technicalDescription") || null,
    extraChargesApplicable: true,
    extraChargesNote:
      "Se cobrará extra por trabajos que no estén en el presupuesto realizado.",
  };

  const triggerPrint = () => {
    if (printRef.current) openPrintWindow(printRef.current);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarClock className="h-6 w-6" />
            {isRescheduling
              ? `Reprogramar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`
              : `Programar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isRescheduling
              ? "Modifica la fecha y hora del servicio."
              : isTechnicalVisit
                ? "Define fecha, hora y asigna un técnico para el servicio."
                : "Define fecha, hora y asigna un instalador."}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onCancel}
          className="h-10 w-10 shrink-0"
          title="Volver"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-5 sm:space-y-6"
            >
              {/* Tipo de Servicio */}
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Tipo de Servicio
                  </h3>
                </div>

                <FormField
                  control={form.control}
                  name="serviceType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Servicio <span className="text-red-500">*</span>
                      </FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="rounded-full w-full">
                            <SelectValue placeholder="Selecciona el tipo de servicio" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="installation">
                            <div className="flex items-center gap-2">
                              <Settings className="h-4 w-4 text-blue-600" />
                              <span>Instalación</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="technical_visit">
                            <div className="flex items-center gap-2">
                              <Wrench className="h-4 w-4 text-orange-600" />
                              <span>Servicio Técnico</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="shift"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Turno <span className="text-red-500">*</span>
                      </FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="rounded-full w-full">
                            <SelectValue placeholder="Selecciona el turno" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="morning">
                            <div className="flex items-center gap-2">
                              <Sun className="h-4 w-4 text-yellow-600" />
                              <span>Mañana (8:00 - 12:00)</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="afternoon">
                            <div className="flex items-center gap-2">
                              <Moon className="h-4 w-4 text-blue-600" />
                              <span>Tarde (14:00 - 18:00)</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Información del Cliente Manual */}
              {isListMode && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b">
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        Datos del Cliente
                      </h3>
                    </div>
                    <span className="text-[10px] sm:text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                      Requerido
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <FormField
                        control={form.control}
                        name="manualClientName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              Nombre del cliente <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                  placeholder="Nombre completo del cliente"
                                  className="pl-10 rounded-full w-full"
                                  {...field}
                                  onChange={(e) => {
                                    const capitalizedValue = e.target.value
                                      .toLowerCase()
                                      .split(" ")
                                      .map(
                                        (word) =>
                                          word.charAt(0).toUpperCase() + word.slice(1),
                                      )
                                      .join(" ");
                                    field.onChange(capitalizedValue);
                                  }}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="manualClientCi"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              CI <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                  placeholder="CI del cliente"
                                  className="pl-10 rounded-full w-full"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <FormField
                        control={form.control}
                        name="manualClientPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              Teléfono <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                  type="tel"
                                  placeholder="Teléfono de contacto"
                                  className="pl-10 rounded-full w-full"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="manualClientAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              Dirección <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                  placeholder="Dirección de instalación"
                                  className="pl-10 rounded-full w-full"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:gap-4">
                    </div>
                  </div>
                </div>
              )}

              {/* Información de Programación */}
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {isRescheduling
                      ? "Nueva Fecha y Hora"
                      : "Información de Programación"}
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Fecha <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                              type="date"
                              className="pl-10 rounded-full w-full"
                              {...field}
                              value={
                                field.value
                                  ? (() => {
                                      const year = field.value.getFullYear();
                                      const month = String(
                                        field.value.getMonth() + 1,
                                      ).padStart(2, "0");
                                      const day = String(
                                        field.value.getDate(),
                                      ).padStart(2, "0");
                                      return `${year}-${month}-${day}`;
                                    })()
                                  : ""
                              }
                              onChange={(e) => {
                                if (e.target.value) {
                                  const [year, month, day] = e.target.value
                                    .split("-")
                                    .map(Number);
                                  const date = new Date(
                                    year,
                                    month - 1,
                                    day,
                                  );
                                  field.onChange(date);
                                } else {
                                  field.onChange(null);
                                }
                              }}
                              min={(() => {
                                const now = new Date();
                                const currentHour = now.getHours();

                                if (currentHour >= 18) {
                                  const tomorrow = new Date(now);
                                  tomorrow.setDate(tomorrow.getDate() + 1);
                                  const year = tomorrow.getFullYear();
                                  const month = String(
                                    tomorrow.getMonth() + 1,
                                  ).padStart(2, "0");
                                  const day = String(
                                    tomorrow.getDate(),
                                  ).padStart(2, "0");
                                  return `${year}-${month}-${day}`;
                                }

                                const year = now.getFullYear();
                                const month = String(
                                  now.getMonth() + 1,
                                ).padStart(2, "0");
                                const day = String(now.getDate()).padStart(
                                  2,
                                  "0",
                                );
                                return `${year}-${month}-${day}`;
                              })()}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="timeStart"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>De</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                              type="time"
                              className="pl-10 rounded-full w-full"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="timeEnd"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>A</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                              type="time"
                              className="pl-10 rounded-full w-full"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Vehículo e Instaladores */}
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <UserIcon className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Vehículo e Instaladores
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={form.control}
                    name="vehicleId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vehículo</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger className="rounded-full w-full">
                              <SelectValue placeholder="Selecciona vehículo" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Sin vehículo</SelectItem>
                            {vehicles.map((vehicle) => (
                              <SelectItem key={vehicle.id} value={vehicle.id}>
                                <div className="flex flex-col">
                                  <span className="font-medium">
                                    {vehicle.placa} - {vehicle.marca}{" "}
                                    {vehicle.modelo}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {vehicle.operators &&
                                    vehicle.operators.length > 0
                                      ? vehicle.operators
                                          .map(
                                            (op) =>
                                              `${op.firstName} ${op.lastName}`,
                                          )
                                          .join(", ")
                                      : "Sin operadores"}
                                  </span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Kits de Instalación */}
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between pb-2 border-b">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      Kits de Instalación
                    </h3>
                  </div>
                  <span className="text-[10px] sm:text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    Opcional
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {form.watch("serviceType") !== "technical_visit" && (
                      <div className="space-y-1.5">
                      <FormLabel>Kit de Instalación</FormLabel>
                      <Popover open={kitSelectOpen} onOpenChange={setKitSelectOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            role="combobox"
                            aria-expanded={kitSelectOpen}
                            disabled={isLoadingKits}
                            className="rounded-full w-full justify-start font-normal text-sm h-9"
                          >
                            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                            {isLoadingKits
                              ? "Cargando kits..."
                              : "Seleccionar kit para agregar"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          align="start"
                          className="w-full min-w-[280px] p-0"
                          sideOffset={6}
                        >
                          <Command shouldFilter={false}>
                            <CommandInput
                              placeholder="Buscar kit..."
                              value={kitSearch}
                              onValueChange={setKitSearch}
                            />
                            <CommandList className="max-h-[240px] overflow-y-auto">
                              {(() => {
                                const term = kitSearch.trim().toLowerCase();
                                const customOption = {
                                  id: "custom-kit-id-somme",
                                  name: "✨ Kit Especial (Personalizado)",
                                } as const;
                                const filteredKits = [
                                  ...(kitsData?.kits.filter(
                                    (k) =>
                                      !term ||
                                      k.name.toLowerCase().includes(term),
                                  ) ?? []),
                                  customOption,
                                ];
                                if (filteredKits.length === 0) {
                                  return (
                                    <CommandEmpty>
                                      Sin resultados
                                    </CommandEmpty>
                                  );
                                }
                                return (
                                  <CommandGroup>
                                    {filteredKits.map((item) => {
                                      const kit = item as InstallationKit;
                                      return kit.id === "custom-kit-id-somme" ? (
                                        <CommandItem
                                          key={kit.id}
                                          value={kit.id}
                                          onSelect={() => {
                                            const currentKits =
                                              form.getValues("kits") || [];
                                            const newKits = [
                                              ...currentKits,
                                              {
                                                kitId: kit.id,
                                                name: kit.name,
                                                quantity: 1,
                                                unitPrice: 0,
                                                components: [],
                                              },
                                            ];
                                            form.setValue("kits", newKits, {
                                              shouldDirty: true,
                                            });
                                            setKitSelectOpen(false);
                                            setKitSearch("");
                                          }}
                                          className="font-medium text-primary"
                                        >
                                          ✨ Kit Especial (Personalizado)
                                        </CommandItem>
                                      ) : (
                                        <CommandItem
                                          key={kit.id}
                                          value={kit.id}
                                          onSelect={() => {
                                            const currentKits =
                                              form.getValues("kits") || [];
                                            const alreadyAdded =
                                              currentKits.find(
                                                (k) =>
                                                  k.kitId === kit.id,
                                              );
                                            if (alreadyAdded) {
                                              setKitSelectOpen(false);
                                              setKitSearch("");
                                              return;
                                            }
                                            const newKits = [
                                              ...currentKits,
                                              {
                                                kitId: kit.id,
                                                name: kit.name,
                                                quantity: 1,
                                                unitPrice: kit.price,
                                                components:
                                                  kit.components || [],
                                              },
                                            ];
                                            form.setValue("kits", newKits, {
                                              shouldDirty: true,
                                            });
                                            const newTotal = newKits.reduce(
                                              (sum, k) =>
                                                sum +
                                                k.unitPrice * k.quantity,
                                              0,
                                            );
                                            form.setValue(
                                              "manualInstallationCost",
                                              newTotal,
                                              { shouldDirty: true },
                                            );
                                            setKitSelectOpen(false);
                                            setKitSearch("");
                                          }}
                                          className="flex flex-col items-start py-2"
                                        >
                                          <span className="font-medium truncate w-full">
                                            {kit.name}
                                          </span>
                                          <span className="text-xs text-muted-foreground">
                                            Bs {kit.price.toLocaleString()}
                                          </span>
                                        </CommandItem>
                                      );
                                    })}
                                  </CommandGroup>
                                );
                              })()}
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                    )}

                    <FormField
                      control={form.control}
                      name="manualInstallationCost"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {form.watch("serviceType") === "technical_visit"
                              ? "Costo del Servicio Técnico"
                              : "Precio de Instalación"}
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                className="pl-10 rounded-full w-full"
                                {...field}
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    {form.watch("kits")?.map((kit, index: number) => (
                      <div
                        key={`${kit.kitId}-${index}`}
                        className={`flex flex-col gap-3 p-4 border rounded-xl ${
                          kit.kitId === "custom-kit-id-somme"
                            ? "border-primary/30 bg-primary/3"
                            : "border-border/60 bg-muted/20"
                        }`}
                      >
                        <div className="space-y-1 flex-1">
                          {kit.kitId === "custom-kit-id-somme" ? (
                            <div className="space-y-4 pt-1">
                              {/* Badge + Name row */}
                              <div className="flex items-center gap-2 mb-1">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                                  ✨ Kit personalizado
                                </span>
                              </div>

                              {/* Nombre del kit */}
                              <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
                                  Nombre del kit
                                </label>
                                <Input
                                  placeholder="Ej: Kit Cámara 4K Exterior..."
                                  value={kit.name === "Nuevo Kit Personalizado" ? "" : kit.name}
                                  onChange={(e) => {
                                    const newName = e.target.value;
                                    const currentKits = [
                                      ...(form.getValues("kits") || []),
                                    ];
                                    currentKits[index].name = newName || "Nuevo Kit Personalizado";
                                    form.setValue("kits", currentKits, {
                                      shouldDirty: true,
                                    });
                                  }}
                                  className="h-9 rounded-full border-border/60 focus-visible:ring-primary text-sm font-medium"
                                />
                              </div>

                              {/* Garantía + Precio inline */}
                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                  <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
                                    Garantía
                                  </label>
                                  <Input
                                    placeholder="Ej: 1 año"
                                    value={kit.warranty || ""}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      const currentKits = [
                                        ...(form.getValues("kits") || []),
                                      ];
                                      currentKits[index].warranty = val;
                                      form.setValue("kits", currentKits, {
                                        shouldDirty: true,
                                      });
                                    }}
                                    className="h-9 rounded-full text-sm"
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
                                    Precio (Bs)
                                  </label>
                                  <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                                      Bs
                                    </span>
                                    <Input
                                      type="number"
                                      value={kit.unitPrice}
                                      onChange={(e) => {
                                        const newPrice = parseFloat(e.target.value) || 0;
                                        const currentKits = [
                                          ...(form.getValues("kits") || []),
                                        ];
                                        currentKits[index].unitPrice = newPrice;
                                        const newTotal = currentKits.reduce(
                                          (sum, k) => sum + k.unitPrice * k.quantity,
                                          0,
                                        );
                                        form.setValue("kits", currentKits, { shouldDirty: true });
                                        form.setValue("manualInstallationCost", newTotal, { shouldDirty: true });
                                      }}
                                      className="h-9 pl-8 rounded-full text-sm"
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Equipamiento */}
                              <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
                                  Equipamiento
                                </label>
                                <CustomKitEquipmentEditor
                                  index={index}
                                  kit={kit}
                                  onComponentsChange={(
                                    idx: number,
                                    comps: KitComponent[],
                                  ) => {
                                    const currentKits = [
                                      ...(form.getValues("kits") || []),
                                    ];
                                    currentKits[idx].components = comps;
                                    form.setValue("kits", currentKits, {
                                      shouldDirty: true,
                                    });
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="font-medium text-sm">
                              {kit.name}
                            </div>
                          )}
                          {kit.kitId !== "custom-kit-id-somme" && (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                Precio:
                              </span>
                              <div className="relative max-w-[100px]">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                                  Bs
                                </span>
                                <Input
                                  type="number"
                                  value={kit.unitPrice}
                                  onChange={(e) => {
                                    const newPrice =
                                      parseFloat(e.target.value) || 0;
                                    const currentKits = [
                                      ...(form.getValues("kits") || []),
                                    ];
                                    currentKits[index].unitPrice = newPrice;
                                    form.setValue("kits", currentKits, {
                                      shouldDirty: true,
                                    });
                                  }}
                                  className="h-7 pl-6 pr-2 py-0 text-xs rounded-full w-full"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                        {kit.components && kit.components.length > 0 && (
                          <div className="overflow-hidden rounded-lg border border-border/40">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="bg-muted/50 text-left text-muted-foreground">
                                  <th className="px-3 py-1.5 font-medium w-8">#</th>
                                  <th className="px-3 py-1.5 font-medium">
                                    Productos del kit
                                  </th>
                                  <th className="px-3 py-1.5 font-medium text-right">
                                    Cant.
                                  </th>
                                  <th className="px-3 py-1.5 font-medium text-right w-10">
                                    <span className="sr-only">Eliminar</span>
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border/40">
                                {kit.components.map(
                                  (c: unknown, ci: number) => {
                                    const comp =
                                      typeof c === "string" ? null : (c as InstallationKitComponent);
                                    const name = comp
                                      ? comp.name
                                      : typeof c === "string"
                                        ? c
                                        : "";
                                    const qty = comp ? comp.quantity ?? 1 : 1;
                                    if (!name?.trim()) return null;
                                    return (
                                      <tr key={ci}>
                                        <td className="px-3 py-1.5 text-muted-foreground">
                                          {ci + 1}
                                        </td>
                                        <td className="px-3 py-1.5">
                                          {name.trim()}
                                        </td>
                                        <td className="px-3 py-1.5">
                                          <div className="flex items-center gap-1 justify-end">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const currentKits = [
                                                  ...(form.getValues("kits") ||
                                                    []),
                                                ];
                                                const comps: KitComponent[] = [
                                                  ...(currentKits[index]
                                                    .components || []),
                                                ] as KitComponent[];
                                                if (
                                                  ((comps[ci] as InstallationKitComponent).quantity ||
                                                    1) > 1
                                                ) {
                                                  (comps[ci] as InstallationKitComponent).quantity =
                                                    ((comps[ci] as InstallationKitComponent).quantity || 1) -
                                                    1;
                                                  currentKits[index].components =
                                                    comps;
                                                  form.setValue(
                                                    "kits",
                                                    currentKits,
                                                    { shouldDirty: true },
                                                  );
                                                }
                                              }}
                                              className="w-6 h-6 flex items-center justify-center rounded-full border border-border/60 hover:bg-muted transition-colors text-sm disabled:opacity-40"
                                              title="Disminuir cantidad"
                                              disabled={
                                                (typeof c === "string"
                                                  ? 1
                                                  : (c as InstallationKitComponent).quantity ?? 1) <= 1
                                              }
                                            >
                                              −
                                            </button>
                                            <span className="w-8 text-center font-medium">
                                              {qty}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const currentKits = [
                                                  ...(form.getValues("kits") ||
                                                    []),
                                                ];
                                                const comps: KitComponent[] = [
                                                  ...(currentKits[index]
                                                    .components || []),
                                                ] as KitComponent[];
                                                (comps[ci] as InstallationKitComponent).quantity =
                                                  ((comps[ci] as InstallationKitComponent).quantity || 1) + 1;
                                                currentKits[index].components =
                                                  comps;
                                                form.setValue("kits", currentKits, {
                                                  shouldDirty: true,
                                                });
                                              }}
                                              className="w-6 h-6 flex items-center justify-center rounded-full border border-border/60 hover:bg-muted transition-colors text-sm"
                                              title="Aumentar cantidad"
                                            >
                                              +
                                            </button>
                                          </div>
                                        </td>
                                        <td className="px-3 py-1.5 text-right">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const currentKits = [
                                                ...(form.getValues("kits") ||
                                                  []),
                                              ];
                                              const comps = [
                                                ...(currentKits[index]
                                                  .components || []),
                                              ];
                                              comps.splice(ci, 1);
                                              currentKits[index].components =
                                                comps;
                                              form.setValue("kits", currentKits, {
                                                shouldDirty: true,
                                              });
                                            }}
                                            className="text-muted-foreground hover:text-red-500 transition-colors"
                                            title="Quitar producto"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  },
                                )}
                              </tbody>
                            </table>
                          </div>
                        )}
                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/30 mt-2">
                          <div className="flex items-center border rounded-full overflow-hidden h-8">
                            <button
                              type="button"
                              className="px-2 hover:bg-muted transition-colors disabled:opacity-50 text-sm"
                              onClick={() => {
                                const currentKits = [
                                  ...(form.getValues("kits") || []),
                                ];
                                if (currentKits[index].quantity > 1) {
                                  currentKits[index].quantity -= 1;
                                  form.setValue("kits", currentKits, {
                                    shouldDirty: true,
                                  });
                                }
                              }}
                              disabled={kit.quantity <= 1}
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-sm font-medium">
                              {kit.quantity}
                            </span>
                            <button
                              type="button"
                              className="px-2 hover:bg-muted transition-colors text-sm"
                              onClick={() => {
                                const currentKits = [
                                  ...(form.getValues("kits") || []),
                                ];
                                currentKits[index].quantity += 1;
                                form.setValue("kits", currentKits, {
                                  shouldDirty: true,
                                });
                              }}
                            >
                              +
                            </button>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => {
                              const currentKits =
                                form.getValues("kits") || [];
                              form.setValue(
                                "kits",
                                currentKits.filter((_, i) => i !== index),
                                { shouldDirty: true },
                              );
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Orden de Servicio / Contrato */}
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Orden de Servicio / Contrato
                  </h3>
                </div>

                {isTechnicalVisit && (
                  <FormField
                    control={form.control}
                    name="technicalDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Motivo del Servicio Técnico</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Wrench className="absolute left-3 top-3 text-muted-foreground h-4 w-4" />
                            <Textarea
                              placeholder="Describe el problema, mantenimiento o motivo del servicio técnico..."
                              className="pl-10 rounded-full resize-none"
                              rows={3}
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="workToDo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {isTechnicalVisit
                          ? "Trabajos a realizar (alcance del servicio)"
                          : "Trabajos a realizar (alcance de la instalación)"}
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder={
                            isTechnicalVisit
                              ? "Ej: Revisión del sistema, prueba de cámaras, actualización de firmware..."
                              : "Ej: Instalación de cámara 4K, cableado por canaleta, configuración de app..."
                          }
                          className="rounded-full resize-none"
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              </div>

              {/* Detalles Adicionales */}
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Detalles Adicionales
                  </h3>
                </div>

                <FormField
                  control={form.control}
                  name="details"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          placeholder="Observaciones o requerimientos especiales para la instalación..."
                          className="rounded-full resize-none"
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Botones */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  className="rounded-full order-2 sm:order-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-full order-1 sm:order-2 flex-1 sm:flex-none"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {isRescheduling
                        ? "Reprogramando..."
                        : "Programando..."}
                    </>
                  ) : (
                    <>
                      <CalendarClock className="h-4 w-4 mr-2" />
                      {isRescheduling
                        ? `Reprogramar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`
                        : `Programar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <InstallationPrint ref={printRef} sale={printSale} />
    </div>
  );
}
