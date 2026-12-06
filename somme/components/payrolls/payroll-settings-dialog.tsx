"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  PayrollSettingsSchema,
  type PayrollSettingsInput,
} from "@/modules/payroll-settings/application/validations/payroll-settings";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import type { User } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

interface PayrollSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
  onSuccess?: () => void;
}

const defaultValues: PayrollSettingsInput = {
  userId: "",
  salaryType: "monthly",
  baseSalary: 0,
  hourlyRate: 0,
  standardHoursPerDay: 8,
  standardDaysPerWeek: 5,
  overtimeEnabled: true,
  overtimeMultiplier: 1.5,
  salesCommissionRate: 0,
  installCommissionRate: 0,
  taxRate: 0,
  socialSecurityRate: 0,
  transportAllowance: 0,
  foodAllowance: 0,
};

export function PayrollSettingsDialog({
  open,
  onOpenChange,
  userId,
  onSuccess,
}: PayrollSettingsDialogProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasExisting, setHasExisting] = useState(false);

  const form = useForm<PayrollSettingsInput>({
    resolver: zodResolver(PayrollSettingsSchema),
    defaultValues,
  });

  useEffect(() => {
    async function fetchUsers() {
      try {
        const data = await apiFetchJson<User[]>("/api/users");
        setUsers(data);
      } catch (error) {
        }
    }
    if (open && !userId) {
      fetchUsers();
    }
  }, [open, userId]);

  useEffect(() => {
    if (userId) {
      form.setValue("userId", userId);
    }
  }, [userId, form]);

  const selectedUserId = form.watch("userId");

  // Watch for salary calculation fields
  const salaryWatch = form.watch([
    "salaryType",
    "baseSalary",
    "standardHoursPerDay",
    "standardDaysPerWeek",
    "hourlyRate",
  ]);

  useEffect(() => {
    const loadSettings = async () => {
      if (!selectedUserId) {
        form.reset({ ...defaultValues, userId: "" });
        return;
      }
      setIsLoading(true);
      try {
        const data = await apiFetchJson<PayrollSettingsInput>(
          `/api/payroll-settings/${selectedUserId}`
        );
        form.reset(data);
        setHasExisting(true);
      } catch (error) {
        form.reset({ ...defaultValues, userId: selectedUserId });
        setHasExisting(false);
      } finally {
        setIsLoading(false);
      }
    };
    loadSettings();
  }, [selectedUserId]);

  async function onSubmit(data: PayrollSettingsInput) {
    if (!data.userId) {
      toast.error("Debes seleccionar un empleado");
      return;
    }
    setIsLoading(true);
    try {
      const url = hasExisting
        ? `/api/payroll-settings/${data.userId}`
        : "/api/payroll-settings";
      const method = hasExisting ? "PATCH" : "POST";

      await apiFetchJson(url, {
        method,
        body: JSON.stringify(data),
      });

      toast.success("Configuración guardada correctamente");
      onOpenChange(false);
      onSuccess?.(); // Llamar a onSuccess si existe
    } catch (error) {
      toast.error("No se pudo guardar la configuración", {
        description: (error as { error?: string })?.error || "Intenta nuevamente",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-primary" />
            Configuración de Planilla
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="userId"
              render={({ field }) => (
                <FormItem className={userId ? "hidden" : ""}>
                  <FormLabel>Empleado</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="rounded-full">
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
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="baseSalary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Salario base</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        className="rounded-full"
                        value={field.value || ""}
                        onChange={(e) => {
                          const val =
                            e.target.value === ""
                              ? 0
                              : parseFloat(e.target.value);
                          field.onChange(val);

                          // Calcular tarifa por hora
                          if (!isNaN(val)) {
                            const hours =
                              form.getValues("standardHoursPerDay") || 8;
                            if (hours > 0) {
                              const rate = val / 30 / hours;
                              form.setValue(
                                "hourlyRate",
                                Number(rate.toFixed(2))
                              );
                            }
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-2">
                <FormField
                  control={form.control}
                  name="hourlyRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tarifa hora</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          className="rounded-full"
                          value={field.value || ""}
                          onChange={(e) => {
                            const val =
                              e.target.value === ""
                                ? 0
                                : parseFloat(e.target.value);
                            field.onChange(val);

                            // Calcular salario base
                            if (!isNaN(val)) {
                              const hours =
                                form.getValues("standardHoursPerDay") || 8;
                              if (hours > 0) {
                                const base = val * hours * 30;
                                form.setValue(
                                  "baseSalary",
                                  Number(base.toFixed(2))
                                );
                              }
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="standardHoursPerDay"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Horas día</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          className="rounded-full"
                          value={field.value}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            field.onChange(val);
                            // Recalcular tarifa por hora si hay salario base
                            const baseSalary = form.getValues("baseSalary");
                            if (baseSalary > 0 && val > 0) {
                              const rate = baseSalary / 30 / val;
                              form.setValue(
                                "hourlyRate",
                                Number(rate.toFixed(2))
                              );
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="overtimeEnabled"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-1">
                      <FormLabel>Horas extra habilitadas</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Permitir cálculo automático de horas extra.
                      </p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="overtimeMultiplier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Multiplicador horas extra</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.1"
                        className="rounded-full"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* <FormField
                control={form.control}
                name="salesCommissionRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>% comisión ventas</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        className="rounded-full"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}
              {/* <FormField
                control={form.control}
                name="installCommissionRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>% comisión instalaciones</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        className="rounded-full"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}
              {/* <FormField
                control={form.control}
                name="taxRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>% impuestos</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        className="rounded-full"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}
              {/* <FormField
                control={form.control}
                name="socialSecurityRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>% seguro social</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        className="rounded-full"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}
              {/* <FormField
                control={form.control}
                name="transportAllowance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Asignación transporte</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        className="rounded-full"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}
              {/* <FormField
                control={form.control}
                name="foodAllowance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Asignación alimentación</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        className="rounded-full"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}
            </div>

            <div className="flex flex-row justify-center gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
                className="rounded-full flex-1 sm:flex-initial"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isLoading || !selectedUserId}
                className="rounded-full flex-1 sm:flex-initial"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  "Guardar"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
