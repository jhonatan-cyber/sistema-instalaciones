"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClientSchema, type ClientInput } from "@/modules/clients/application/validations/client";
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
import { useEffect, useState } from "react";
import { Users, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { Client } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

interface ClientFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client?: Client | null;
  onSuccess: () => void;
}

export function ClientFormDialog({
  open,
  onOpenChange,
  client,
  onSuccess,
}: ClientFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ClientInput>({
    resolver: zodResolver(ClientSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      ci: "",
      phone: "",
      address: "",
    },
  });

  useEffect(() => {
    if (client) {
      form.reset({
        firstName: client.firstName,
        lastName: client.lastName,
        ci: client.ci || "",
        phone: client.phone || "",
        address: client.address || "",
      });
    } else {
      form.reset({
        firstName: "",
        lastName: "",
        ci: "",
        phone: "",
        address: "",
      });
    }
  }, [client, form]);

  async function onSubmit(data: ClientInput) {
    try {
      setIsSubmitting(true);

      const url = client ? `/api/clients/${client.id}` : "/api/clients";
      const method = client ? "PUT" : "POST";

      await apiFetchJson(url, {
        method,
        body: JSON.stringify(data),
      });

      toast.success(
        client
          ? "Cliente actualizado exitosamente"
          : "Cliente creado exitosamente",
        {
          description: `${data.firstName} ${data.lastName}`,
          icon: <CheckCircle2 className="h-5 w-5" />,
        },
      );

      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error("Error al guardar cliente", {
        description: (error as Error).message || "Error desconocido",
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEditMode = Boolean(client);
  const formId = "client-dialog-form";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar Cliente" : "Nuevo Cliente"}
      description={
        isEditMode
          ? "Modifica la información del cliente"
          : "Completa el formulario para agregar un nuevo cliente"
      }
      icon={<Users className="h-5 w-5" />}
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
            {/* Nombre */}
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Nombre del cliente"
                      className="rounded-full"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Apellido */}
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Apellido *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Apellido del cliente"
                      className="rounded-full"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* CI */}
            <FormField
              control={form.control}
              name="ci"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CI</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Cédula de identidad"
                      className="rounded-full"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Teléfono */}
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="+57 300 123 4567"
                      className="rounded-full"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Dirección */}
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
