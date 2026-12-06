"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/format-utils";
import { cn } from "@/lib/utils";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { Attendance, User } from "@/lib/types";

const permissionSchema = z.object({
  userId: z.string().min(1, "El usuario es requerido"),
  date: z.date({
    required_error: "La fecha es requerida",
  }),
  status: z.enum(["permission", "sick_leave"], {
    required_error: "El tipo es requerido",
  }),
  notes: z.string().optional(),
});

type PermissionFormData = z.infer<typeof permissionSchema>;

interface PermissionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  attendance?: Attendance | null;
  onSuccess: () => void;
}

export function PermissionFormDialog({
  open,
  onOpenChange,
  user,
  attendance,
  onSuccess,
}: PermissionFormDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<PermissionFormData>({
    resolver: zodResolver(permissionSchema),
    defaultValues: {
      userId: user?.id || "",
      date: new Date(),
      status: "permission",
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      if (attendance) {
        form.reset({
          userId: attendance.userId,
          date: new Date(attendance.date),
          status: attendance.status as "permission" | "sick_leave",
          notes: attendance.notes || "",
        });
      } else if (user) {
        form.reset({
          userId: user.id,
          date: new Date(),
          status: "permission",
          notes: "",
        });
      }
    }
  }, [open, attendance, user, form]);

  const onSubmit = async (data: PermissionFormData) => {
    setIsLoading(true);
    try {
      const url = attendance
        ? `/api/attendances/${attendance.id}`
        : "/api/attendances";
      const method = attendance ? "PATCH" : "POST";

      await apiFetchJson(url, {
        method,
        body: JSON.stringify({
          userId: data.userId,
          date: data.date.toISOString().split("T")[0],
          status: data.status,
          notes: data.notes,
        }),
      });

      toast.success(
        attendance
          ? "Permiso actualizado correctamente"
          : "Permiso registrado correctamente"
      );
      form.reset();
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error((error as { error?: string })?.error || "Error al guardar el permiso");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden p-0 flex flex-col">
        <DialogHeader className="bg-linear-to-r from-primary to-primary/90 text-primary-foreground px-6 py-5 -mx-6 -mt-6 mb-4 shrink-0">
          <div className="flex items-center gap-3 px-6 pt-6">
            <div className="p-2 bg-primary-foreground/20 rounded-lg">
              <CalendarIcon className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                {attendance ? "Editar Permiso" : "Solicitar Permiso"}
              </DialogTitle>
              <p className="text-sm text-primary-foreground/80 mt-1">
                {user
                  ? `${user.firstName} ${user.lastName}`
                  : "Registrar permiso o licencia médica"}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="modal-body-scroll overflow-y-auto flex-1 px-6 py-4">
          <Form {...form}>
            <form id="permission-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal rounded-full",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            formatDate(field.value)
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

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="rounded-full w-full">
                        <SelectValue placeholder="Selecciona una opción" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="permission">Permiso</SelectItem>
                      <SelectItem value="sick_leave">Licencia Médica</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Motivo (opcional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe el motivo del permiso..."
                      className="resize-none rounded-xl"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            </form>
          </Form>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4 border-t px-6 pb-6 bg-muted/30 mt-auto shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="permission-form"
            disabled={isLoading}
            className="min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {attendance ? "Actualizar" : "Registrar"}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

