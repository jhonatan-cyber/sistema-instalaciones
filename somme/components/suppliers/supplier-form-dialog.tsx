"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SupplierSchema, type SupplierInput } from "@/modules/suppliers/application/validations/supplier";
import { apiFetchJson } from "@/lib/api-config";
import { Supplier } from "@/lib/types";
import { ModalLayout } from "@/components/ui/modal-layout";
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
import { Loader2, CheckCircle2, AlertCircle, Building2 } from "lucide-react";

interface SupplierFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: Supplier | null;
  onSuccess: () => void;
}

export function SupplierFormDialog({
  open,
  onOpenChange,
  supplier,
  onSuccess,
}: SupplierFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<SupplierInput>({
    resolver: zodResolver(SupplierSchema),
    defaultValues: {
      name: "",
      company: "",
      phone: "",
      email: "",
      address: "",
    },
  });

  useEffect(() => {
    if (supplier && open) {
      form.reset({
        name: supplier.name,
        company: supplier.company ?? "",
        phone: supplier.phone,
        email: supplier.email ?? "",
        address: supplier.address ?? "",
      });
    } else if (!supplier && open) {
      form.reset({
        name: "",
        company: "",
        phone: "",
        email: "",
        address: "",
      });
    }
  }, [supplier, form, open]);

  async function onSubmit(data: SupplierInput) {
    try {
      setIsSubmitting(true);
      const url = supplier ? `/api/suppliers/${supplier.id}` : "/api/suppliers";
      const method = supplier ? "PUT" : "POST";

      await apiFetchJson(url, {
        method,
        body: JSON.stringify(data),
      });

      toast.success(
        supplier
          ? "Proveedor actualizado correctamente"
          : "Proveedor creado correctamente",
        {
          description: data.name,
          icon: <CheckCircle2 className="h-5 w-5" />,
        },
      );

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast.error("Error al guardar proveedor", {
        description:
          error instanceof Error ? error.message : "Error desconocido",
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEditMode = Boolean(supplier);
  const formId = "supplier-form";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar Proveedor" : "Nuevo Proveedor"}
      description={
        isEditMode
          ? "Modifica la información del proveedor"
          : "Completa el formulario para agregar un nuevo proveedor"
      }
      icon={<Building2 className="h-5 w-5" />}
      formId={formId}
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      isSubmitting={isSubmitting}
      submitLabel={isEditMode ? "Actualizar" : "Registrar"}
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
                  <FormLabel>Nombre *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Nombre del proveedor"
                      className="rounded-full"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="company"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Empresa</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Nombre de la empresa"
                      className="rounded-full"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="+57 300 123 4567"
                      className="rounded-full"
                      {...field}
                    />
                  </FormControl>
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
                      placeholder="proveedor@ejemplo.com"
                      className="rounded-full"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Dirección</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Cra 10 # 20-30"
                      className="rounded-full"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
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
