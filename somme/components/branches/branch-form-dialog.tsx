"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BranchSchema, type BranchInput } from "@/modules/branches/application/validations/branch";
import { apiFetchJson } from "@/lib/api-config";
import { Branch } from "@/lib/types";
import { ModalLayout } from "@/components/ui/modal-layout";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckCircle2, AlertCircle, Building2 } from "lucide-react";
import { capitalizeWords, capitalizeFirst } from "@/lib/format-utils";

interface BranchFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch: Branch | null;
  onSuccess: () => void;
}

export function BranchFormDialog({
  open,
  onOpenChange,
  branch,
  onSuccess,
}: BranchFormDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const formId = "branch-form-dialog-form";

  const form = useForm<BranchInput>({
    resolver: zodResolver(BranchSchema),
    defaultValues: {
      name: "",
      address: "",
      phone: "",
      email: "",
      type: "branch",
    },
  });

  useEffect(() => {
    if (branch && open) {
      form.reset({
        name: branch.name,
        address: branch.address ?? "",
        phone: branch.phone ?? "",
        email: branch.email ?? "",
        type: (branch.type as "branch" | "warehouse") ?? "branch",
      });
    } else if (!branch && open) {
      form.reset({
        name: "",
        address: "",
        phone: "",
        email: "",
        type: "branch",
      });
    }
  }, [branch, form, open]);

  const onSubmit = async (values: BranchInput) => {
    setIsLoading(true);
    try {
      const url = branch ? `/api/branches/${branch.id}` : "/api/branches";
      const method = branch ? "PUT" : "POST";

      const payload = {
        name: values.name,
        address: values.address || null,
        phone: values.phone || null,
        email: values.email || null,
        type: values.type,
      };

      const response = await apiFetchJson(url, {
        method,
        body: JSON.stringify(payload),
      });

      toast.success(
        branch ? "Sucursal actualizada correctamente" : "Sucursal creada correctamente",
        {
          description: values.name,
          icon: <CheckCircle2 className="h-5 w-5" />,
        }
      );

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast.error("Error al guardar sucursal", {
        description: (error as Error).message,
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const isEditMode = Boolean(branch);

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar Sucursal" : "Nueva Sucursal"}
      description={
        isEditMode
          ? "Modifica la información de la sucursal"
          : "Completa el formulario para agregar una nueva sucursal"
      }
      icon={<Building2 className="h-5 w-5" />}
      formId={formId}
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={false}
      isSubmitting={isLoading}
      submitLabel={isEditMode ? "Actualizar" : "Crear"}
      cancelLabel="Cancelar"
      onCancel={() => onOpenChange(false)}
    >
      <Form {...form}>
        <form
          id={formId}
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la sucursal</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej: Sucursal Principal, Sucursal Norte, etc."
                      className="h-10 rounded-full"
                      {...field}
                      onChange={(e) => {
                        const value = e.target.value;
                        const capitalized = value
                          .split(" ")
                          .map((word) => (word ? capitalizeWords(word) : ""))
                          .join(" ");
                        field.onChange(capitalized);
                      }}
                    />
                  </FormControl>
                  <FormDescription>El nombre debe ser único</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="+57 300 123 4567"
                      className="h-10 rounded-full"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormDescription>
                    Número de teléfono de contacto
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="sucursal@ejemplo.com"
                      className="h-10 rounded-full"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormDescription>
                    Correo electrónico de contacto
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dirección</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Cra 10 # 20-30"
                      className="h-10 rounded-full"
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        const capitalized = capitalizeFirst(value);
                        field.onChange(capitalized);
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Dirección física de la sucursal
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Ubicación</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="h-10 rounded-full">
                        <SelectValue placeholder="Selecciona tipo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="branch">Sucursal</SelectItem>
                      <SelectItem value="warehouse">Depósito / Almacén</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Define si es un punto de venta o un depósito maestro
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </form>
      </Form>
    </ModalLayout>
  );
}
