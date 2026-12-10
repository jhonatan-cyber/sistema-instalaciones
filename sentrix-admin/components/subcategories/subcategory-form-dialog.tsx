"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CategorySchema, type CategoryInput } from "@/modules/categories/application/validations/category";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, AlertCircle, Layers } from "lucide-react";
import { toast } from "sonner";
import type { Category } from "@/lib/types";
import type { SubcategoryResponse } from "@/modules/subcategories/application/ports/subcategory-repository";
import { apiFetchJson } from "@/lib/api-config";

interface SubcategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subcategory?: SubcategoryResponse | null;
  categories: Category[]; // categorías padre disponibles
  onSuccess: () => void;
}

export function SubcategoryFormDialog({
  open,
  onOpenChange,
  subcategory,
  categories,
  onSuccess,
}: SubcategoryFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditMode = Boolean(subcategory?.id);

  const form = useForm<CategoryInput>({
    resolver: zodResolver(CategorySchema),
    defaultValues: { name: "", description: "", parentId: undefined },
  });

  useEffect(() => {
    if (subcategory) {
      form.reset({
        name: subcategory.name || "",
        description: subcategory.description || "",
        parentId: subcategory.parentId ?? undefined,
      });
    } else {
      form.reset({ name: "", description: "", parentId: undefined });
    }
  }, [subcategory, form, open]);

  async function onSubmit(data: CategoryInput) {
    if (!data.parentId) {
      toast.error("Debes seleccionar una categoría padre");
      return;
    }
    try {
      setIsSubmitting(true);
      const url = isEditMode ? `/api/subcategories/${subcategory!.id}` : "/api/subcategories";
      const method = isEditMode ? "PUT" : "POST";

      await apiFetchJson(url, {
        method,
        body: JSON.stringify({ name: data.name, description: data.description || null, parentId: data.parentId }),
      });

      toast.success(isEditMode ? "Subcategoría actualizada" : "Subcategoría creada", {
        description: data.name,
        icon: <CheckCircle2 className="h-5 w-5" />,
      });

      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error("Error al guardar subcategoría", {
        description: (error as Error).message || "Error desconocido",
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar Subcategoría" : "Nueva Subcategoría"}
      description={isEditMode ? "Modifica la información de la subcategoría" : "Crea una nueva subcategoría"}
      icon={<Layers className="h-5 w-5" />}
      formId="subcategory-form"
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      isSubmitting={isSubmitting}
      submitLabel={isEditMode ? "Actualizar" : "Crear"}
      cancelLabel="Cancelar"
      onCancel={() => onOpenChange(false)}
    >
      <Form {...form}>
        <form id="subcategory-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Categoría padre */}
          <FormField
            control={form.control}
            name="parentId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Categoría padre *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value ?? ""}>
                  <FormControl>
                    <SelectTrigger className="h-10 rounded-full">
                      <SelectValue placeholder="Seleccionar categoría" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Nombre */}
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre *</FormLabel>
                <FormControl>
                  <Input placeholder="Nombre de la subcategoría" className="h-10 rounded-full" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Descripción */}
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Descripción</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Describe brevemente la subcategoría"
                    className="min-h-[80px]"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </ModalLayout>
  );
}
