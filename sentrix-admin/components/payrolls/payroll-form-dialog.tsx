"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PayrollSchema, type PayrollInput } from "@/modules/payrolls/application/validations/payroll";
import {
  Dialog,
  DialogContent,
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
import { Button } from "@/components/ui/button";
import {  Loader2, CheckCircle2, AlertCircle, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import type { Payroll, User } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { format } from "date-fns";
import { formatCurrency, parseLocalDate } from "@/lib/format-utils";

type PayrollFormValues = PayrollInput & { paymentDate?: string | null };

interface PayrollFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payroll?: Payroll | null;
  onSuccess: () => void;
}

const PAYROLL_TYPES = [
  { value: "monthly", label: "Mensual" },
  { value: "biweekly", label: "Quincenal" },
  { value: "weekly", label: "Semanal" },
  { value: "extra", label: "Extraordinaria" },
];

const STATUS_OPTIONS = [
  { value: "pending", label: "Pendiente" },
  { value: "approved", label: "Aprobada" },
  { value: "paid", label: "Pagada" },
];

export function PayrollFormDialog({
  open,
  onOpenChange,
  payroll,
  onSuccess,
}: PayrollFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [settingsLoading, setSettingsLoading] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      try {
        const data = await apiFetchJson<User[]>("/api/users");
        setUsers(data);
      } catch  {
        }
    }
    if (open) {
      fetchUsers();
    }
  }, [open]);

  const form = useForm<PayrollFormValues>({
    resolver: zodResolver(PayrollSchema),
    defaultValues: {
      userId: "",
      periodStart: format(new Date(), "yyyy-MM-01"),
      periodEnd: format(new Date(), "yyyy-MM-dd"),
      baseSalary: 0,
      hoursWorked: 0,
      hourlyRate: 0,
      overtimeHours: 0,
      overtimeRate: 0,
      salesCommissions: 0,
      installCommissions: 0,
      bonuses: 0,
      deductions: 0,
      grossPay: 0,
      netPay: 0,
      type: "monthly",
      status: "pending",
      description: "",
      notes: "",
      paymentDate: "",
    },
  });

  useEffect(() => {
    if (payroll) {
      form.reset({
        userId: payroll.userId,
        periodStart: format(parseLocalDate(payroll.periodStart), "yyyy-MM-dd"),
        periodEnd: format(parseLocalDate(payroll.periodEnd), "yyyy-MM-dd"),
        baseSalary: payroll.baseSalary,
        hoursWorked: payroll.hoursWorked,
        hourlyRate: payroll.hourlyRate,
        overtimeHours: payroll.overtimeHours,
        overtimeRate: payroll.overtimeRate,
        salesCommissions: payroll.salesCommissions,
        installCommissions: payroll.installCommissions,
        bonuses: payroll.bonuses,
        deductions: payroll.deductions,
        grossPay: payroll.grossPay,
        netPay: payroll.netPay,
        type: payroll.type as PayrollFormValues["type"],
        status: payroll.status as PayrollFormValues["status"],
        description: payroll.description || "",
        notes: payroll.notes || "",
        paymentDate: payroll.paymentDate
          ? format(parseLocalDate(payroll.paymentDate), "yyyy-MM-dd")
          : "",
      });
    } else {
      form.reset({
        userId: "",
        periodStart: format(new Date(), "yyyy-MM-01"),
        periodEnd: format(new Date(), "yyyy-MM-dd"),
        baseSalary: 0,
        hoursWorked: 0,
        hourlyRate: 0,
        overtimeHours: 0,
        overtimeRate: 0,
        salesCommissions: 0,
        installCommissions: 0,
        bonuses: 0,
        deductions: 0,
        grossPay: 0,
        netPay: 0,
        type: "monthly",
        status: "pending",
        description: "",
        notes: "",
        paymentDate: "",
      });
    }
  }, [payroll, form]);

  const incomeWatch = form.watch([
    "baseSalary",
    "hoursWorked",
    "hourlyRate",
    "overtimeHours",
    "overtimeRate",
    "salesCommissions",
    "installCommissions",
    "bonuses",
    "deductions",
  ]);

  useEffect(() => {
    const [
      baseSalary,
      hoursWorked,
      hourlyRate,
      overtimeHours,
      overtimeRate,
      salesCommissions,
      installCommissions,
      bonuses,
      deductions,
    ] = incomeWatch;

    const hoursPay = (hoursWorked || 0) * (hourlyRate || 0);
    const overtimePay = (overtimeHours || 0) * (overtimeRate || 0);
    const gross =
      (baseSalary || 0) +
      hoursPay +
      overtimePay +
      (salesCommissions || 0) +
      (installCommissions || 0) +
      (bonuses || 0);
    const net = gross - (deductions || 0);
    form.setValue("grossPay", Number(gross.toFixed(2)));
    form.setValue("netPay", Number(net.toFixed(2)));
  }, [form, incomeWatch]);

  const selectedUserId = form.watch("userId");

  const loadSettings = async (userId: string) => {
    if (!userId) return;
    setSettingsLoading(true);
    try {
      const settings = await apiFetchJson<{
        baseSalary: number;
        hourlyRate: number;
        transportAllowance: number;
        foodAllowance: number;
        overtimeMultiplier: number;
      }>(`/api/payroll-settings/${userId}`);
      form.setValue("baseSalary", settings.baseSalary ?? 0);
      form.setValue("hourlyRate", settings.hourlyRate ?? 0);
      form.setValue(
        "bonuses",
        (settings.transportAllowance ?? 0) + (settings.foodAllowance ?? 0)
      );
      form.setValue(
        "overtimeRate",
        (settings.hourlyRate ?? 0) * (settings.overtimeMultiplier ?? 1.5)
      );
    } catch  {
      } finally {
      setSettingsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedUserId && !payroll) {
      loadSettings(selectedUserId);
    }
  }, [selectedUserId, payroll]);

  async function onSubmit(data: PayrollFormValues) {
    try {
      setIsSubmitting(true);
      const url = payroll ? `/api/payrolls/${payroll.id}` : "/api/payrolls";
      const method = payroll ? "PUT" : "POST";

      const payload = {
        ...data,
        periodStart: parseLocalDate(data.periodStart).toISOString(),
        periodEnd: parseLocalDate(data.periodEnd).toISOString(),
        paymentDate: data.paymentDate ? parseLocalDate(data.paymentDate).toISOString() : null,
      };

      await apiFetchJson(url, {
        method,
        body: JSON.stringify(payload),
      });

      toast.success(
        payroll ? "Planilla actualizada exitosamente" : "Planilla creada exitosamente",
        {
          description: `Neto: ${formatCurrency(data.netPay)}`,
          icon: <CheckCircle2 className="h-5 w-5" />,
        }
      );

      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error("Error al guardar planilla", {
        description:
          error instanceof Error ? error.message : "Error desconocido",
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEditMode = Boolean(payroll);
  const formId = "payroll-dialog-form";

  const handleNumberChange = (field: keyof PayrollFormValues) => (value: string) => {
    const parsed = parseFloat(value);
    form.setValue(field, Number.isNaN(parsed) ? 0 : parsed);
  };

  const incomeSummary = useMemo(() => {
    const values = form.getValues();
    return [
      { label: "Salario base", value: values.baseSalary },
      { label: "Horas trabajadas", value: values.hoursWorked * values.hourlyRate },
      { label: "Horas extra", value: values.overtimeHours * values.overtimeRate },
      { label: "Comisiones ventas", value: values.salesCommissions },
      { label: "Comisiones instalación", value: values.installCommissions },
      { label: "Bonos", value: values.bonuses },
    ].filter((item) => item.value && item.value !== 0);
  }, [form, incomeWatch]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[95vw] sm:w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden p-0 flex flex-col"
      >
        <DialogHeader className="bg-gradient-to-r from-primary to-primary/90 text-primary-foreground px-6 py-5 -mx-6 -mt-6 mb-4 flex-shrink-0">
          <div className="flex items-center gap-3 px-6 pt-6">
            <div>
              <DialogTitle className="text-xl font-semibold">
                {isEditMode ? "Editar Planilla" : "Nueva Planilla"}
              </DialogTitle>
              <p className="text-sm text-primary-foreground/80 mt-1">
                {isEditMode
                  ? "Modifica la información de la planilla"
                  : "Calcula automáticamente los totales con la configuración del empleado"}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="modal-body-scroll overflow-y-auto flex-1 px-6 py-4">
          <Form {...form}>
            <form id={formId} onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {/* Información General */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Información General
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <FormField
                      control={form.control}
                      name="userId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Empleado *</FormLabel>
                          <div className="flex gap-2">
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger className="h-9 text-sm">
                                  <SelectValue placeholder="Selecciona un empleado" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {users.map((user) => (
                                  <SelectItem key={user.id} value={user.id}>
                                    {user.firstName} {user.lastName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label="Recargar configuración"
                              className="h-9 w-9 shrink-0"
                              onClick={() => field.value && loadSettings(field.value)}
                              disabled={!field.value || settingsLoading}
                            >
                              {settingsLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RefreshCcw className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Tipo *</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="h-9 text-sm capitalize">
                              <SelectValue placeholder="Selecciona un tipo" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {PAYROLL_TYPES.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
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
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Estado *</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="h-9 text-sm capitalize">
                              <SelectValue placeholder="Selecciona un estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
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
                    name="periodStart"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Periodo inicio *</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            className="h-9 text-sm"
                            value={field.value as string}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="periodEnd"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Periodo fin *</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            className="h-9 text-sm"
                            value={field.value as string}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="border-t pt-3" />

              {/* Cálculos Salariales y Resumen */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Columna 1: Salario y Horas */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Salario y Horas
                  </h3>
                  <FormField
                    control={form.control}
                    name="baseSalary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Salario base</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            className="h-9 text-sm"
                            value={field.value}
                            onChange={(e) => handleNumberChange("baseSalary")(e.target.value)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name="hoursWorked"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Horas</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              className="h-9 text-sm"
                              value={field.value}
                              onChange={(e) => handleNumberChange("hoursWorked")(e.target.value)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hourlyRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Tarifa/h</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              className="h-9 text-sm"
                              value={field.value}
                              onChange={(e) => handleNumberChange("hourlyRate")(e.target.value)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name="overtimeHours"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">H. extra</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              className="h-9 text-sm"
                              value={field.value}
                              onChange={(e) => handleNumberChange("overtimeHours")(e.target.value)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="overtimeRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Tarifa extra</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              className="h-9 text-sm"
                              value={field.value}
                              onChange={(e) => handleNumberChange("overtimeRate")(e.target.value)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Columna 2: Comisiones y Bonos */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Comisiones y Bonos
                  </h3>
                  <FormField
                    control={form.control}
                    name="salesCommissions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Comisiones de venta</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            className="h-9 text-sm"
                            value={field.value}
                            onChange={(e) => handleNumberChange("salesCommissions")(e.target.value)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="installCommissions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Comisiones de instalación</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            className="h-9 text-sm"
                            value={field.value}
                            onChange={(e) =>
                              handleNumberChange("installCommissions")(e.target.value)
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="bonuses"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Bonos y asignaciones</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            className="h-9 text-sm"
                            value={field.value}
                            onChange={(e) => handleNumberChange("bonuses")(e.target.value)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="deductions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Deducciones</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            className="h-9 text-sm"
                            value={field.value}
                            onChange={(e) => handleNumberChange("deductions")(e.target.value)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Columna 3: Resumen Financiero */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Resumen Financiero
                  </h3>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-lg p-4 space-y-2 border-2 border-green-200 dark:border-green-800">
                    {incomeSummary.map((item) => (
                      <div className="flex items-center justify-between text-sm" key={item.label}>
                        <span className="text-muted-foreground">{item.label}</span>
                        <span className="font-medium">{formatCurrency(item.value)}</span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between pt-2 border-t border-green-200 dark:border-green-800">
                      <span className="text-sm font-medium">Ingreso bruto</span>
                      <span className="font-semibold">{formatCurrency(form.getValues("grossPay"))}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Deducciones</span>
                      <span className="font-medium text-red-600">
                        -{formatCurrency(form.getValues("deductions"))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-green-200 dark:border-green-800">
                      <span className="font-semibold">Pago Neto</span>
                      <span className="text-2xl font-bold text-green-600">
                        {formatCurrency(form.getValues("netPay"))}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-3" />

              {/* Notas */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Notas Adicionales
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Descripción</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Resumen general de la planilla"
                            className="resize-none min-h-20 text-sm"
                            value={field.value || ""}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Notas internas</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Notas para RR.HH. o contabilidad"
                            className="resize-none min-h-20 text-sm"
                            value={field.value || ""}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </form>
          </Form>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4 border-t px-6 pb-6 bg-muted/30 mt-auto flex-shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {isEditMode ? "Actualizar" : "Crear"}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
