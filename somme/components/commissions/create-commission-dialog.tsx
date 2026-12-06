"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { apiFetchJson } from "@/lib/api-config";
import { Loader2, DollarSign, User, Calendar as CalendarIcon2 } from "lucide-react";
import { toast } from "sonner";

// Schema para el formulario
const commissionSchema = z.object({
  userId: z.string().min(1, "El usuario es requerido"),
  saleId: z.string().optional(),
  amount: z.number().min(0.01, "El monto debe ser mayor a 0"),
  percentage: z.number().min(0).max(100).default(0),
  type: z.enum(["sale", "installation"], {
    required_error: "El tipo de comisión es requerido",
  }),
  status: z.enum(["pendiente", "pagada"], {
    required_error: "El estado es requerido",
  }),
  date: z.date({
    required_error: "La fecha es requerida",
  }),
  description: z.string().optional(),

  // Campos para instalación
  installerId: z.string().optional(),
  installerName: z.string().optional(),
  installerCommission: z.number().optional(),
  installationDate: z.date().optional(),
  clientName: z.string().optional(),
});

type CommissionFormData = z.infer<typeof commissionSchema>;

interface User {
  id: string;
  firstName: string;
  lastName: string;
  role?: {
    name: string;
  };
}

interface Sale {
  id: string;
  total: number;
  client?: {
    firstName: string;
    lastName: string;
  } | null;
}

interface CreateCommissionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CreateCommissionDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateCommissionDialogProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isLoadingSales, setIsLoadingSales] = useState(false);

  const form = useForm<CommissionFormData>({
    resolver: zodResolver(commissionSchema),
    defaultValues: {
      userId: "",
      saleId: "none",
      amount: 0,
      percentage: 0,
      type: "sale",
      status: "pendiente",
      date: new Date(),
      description: "",
      installerId: "",
      installerName: "",
      installerCommission: 0,
      installationDate: undefined,
      clientName: "",
    },
  });

  const selectedType = form.watch("type");
  const selectedUserId = form.watch("userId");

  // Cargar usuarios
  useEffect(() => {
    if (open) {
      fetchUsers();
      fetchSales();
    }
  }, [open]);

  // Resetear campos cuando cambia el tipo
  useEffect(() => {
    if (selectedType === "sale") {
      form.setValue("installerId", "");
      form.setValue("installerName", "");
      form.setValue("installerCommission", 0);
      form.setValue("installationDate", undefined);
      form.setValue("clientName", "");
    } else if (selectedType === "installation") {
      const selectedUser = users.find(u => u.id === selectedUserId);
      if (selectedUser) {
        form.setValue("installerId", selectedUser.id);
        form.setValue("installerName", `${selectedUser.firstName} ${selectedUser.lastName}`);
      }
    }
  }, [selectedType, selectedUserId, users, form]);

  async function fetchUsers() {
    setIsLoadingUsers(true);
    try {
      const data = await apiFetchJson<User[]>("/api/users");
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Error al cargar usuarios");
    } finally {
      setIsLoadingUsers(false);
    }
  }

  async function fetchSales() {
    setIsLoadingSales(true);
    try {
      const data = await apiFetchJson<Sale[]>("/api/sales");
      setSales(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Error al cargar ventas");
    } finally {
      setIsLoadingSales(false);
    }
  }

  async function onSubmit(data: CommissionFormData) {
    setIsLoading(true);
    try {
      // Preparar datos para la API
      const commissionData = {
        userId: data.userId,
        saleId: data.saleId && data.saleId !== "none" ? data.saleId : "", // Enviar string vacío si es "none"
        amount: data.amount,
        percentage: data.percentage,
        type: data.type,
        status: data.status,
        date: data.date.toISOString(),
        description: data.description || "",

        // Campos de instalación (solo si es tipo installation)
        installerId: data.type === "installation" ? data.installerId : undefined,
        installerName: data.type === "installation" ? data.installerName : undefined,
        installerCommission: data.type === "installation" ? data.installerCommission : undefined,
        installationDate: data.type === "installation" ? data.installationDate?.toISOString() : undefined,
        clientName: data.type === "installation" ? data.clientName : undefined,
      };

      const response = await apiFetchJson<{ success?: boolean; commission?: { id?: string }; message?: string }>("/api/commissions", {
        method: "POST",
        body: JSON.stringify(commissionData),
      });

      if (response.success || response.commission?.id) {
        toast.success("Comisión creada exitosamente");
        onSuccess();
      } else {
        throw new Error(response.message || "Error al crear comisión");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al crear comisión"
      );
    } finally {
      setIsLoading(false);
    }
  }

  const selectedUser = users.find(u => u.id === selectedUserId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-hidden p-0">
        <DialogHeader className="bg-linear-to-r from-primary to-primary/90 text-primary-foreground px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-foreground/20 rounded-lg">
              <DollarSign className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                Crear Nueva Comisión
              </DialogTitle>
              <DialogDescription className="text-primary-foreground/80 mt-1">
                Complete los datos para registrar una nueva comisión.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="modal-body-scroll overflow-y-auto max-h-[calc(90vh-180px)] px-6 py-6">
          <Form {...form}>
            <form id="create-commission-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Información Básica */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="userId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Usuario *</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isLoadingUsers}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un usuario..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {users.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.firstName} {user.lastName} ({user.role?.name})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Comisión *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona tipo..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="sale">Venta</SelectItem>
                          <SelectItem value="installation">Instalación</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Venta relacionada (solo para tipo venta) */}
              {selectedType === "sale" && (
                <FormField
                  control={form.control}
                  name="saleId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Venta Relacionada</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isLoadingSales}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona una venta (opcional)..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">Sin venta relacionada</SelectItem>
                          {sales.map((sale) => (
                            <SelectItem key={sale.id} value={sale.id}>
                              Venta #{sale.id.slice(-8)} - {sale.client ? `${sale.client.firstName} ${sale.client.lastName}` : "Cliente no registrado"} - ${sale.total}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Monto y Porcentaje */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monto *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="percentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Porcentaje (%)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          placeholder="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estado *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona estado..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="pendiente">Pendiente</SelectItem>
                          <SelectItem value="pagada">Pagada</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Fecha */}
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha de la Comisión *</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP", { locale: es })
                            ) : (
                              <span>Selecciona una fecha</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Campos específicos para instalación */}
              {selectedType === "installation" && (
                <div className="space-y-4 border-t pt-4">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    Detalles de Instalación
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="clientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre del Cliente</FormLabel>
                          <FormControl>
                            <Input placeholder="Nombre del cliente..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="installationDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha de Instalación</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP", { locale: es })
                                  ) : (
                                    <span>Selecciona una fecha</span>
                                  )}
                                  <CalendarIcon2 className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="installerCommission"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Comisión del Instalador</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Campos automáticos basados en el usuario seleccionado */}
                  {selectedUser && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="text-sm">
                        <span className="font-medium">Instalador ID:</span> {selectedUser.id}
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Instalador Nombre:</span> {selectedUser.firstName} {selectedUser.lastName}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Descripción */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Detalles adicionales de la comisión..."
                        className="resize-none"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Botones */}
            </form>
          </Form>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4 border-t px-6 pb-4 bg-muted/30">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="w-full sm:w-auto order-last sm:order-first"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="create-commission-form"
            disabled={isLoading}
            className="w-full sm:w-auto"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Crear Comisión
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
