"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CategorySchema, type CategoryInput } from "@/modules/categories/application/validations/category";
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
import {  CheckCircle2, AlertCircle, Tag } from "lucide-react";
import { toast } from "sonner";
import type { Category } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
  categories?: Category[];
  onSuccess: (category: Category) => void;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  categories = [],
  onSuccess,
}: CategoryFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);


  const isNewSubcategory = Boolean(category?.parentId && !category.id);
  const parentCategory = isNewSubcategory
    ? categories.find(c => c.id === category?.parentId)
    : null;




  const form = useForm<CategoryInput>({
    resolver: zodResolver(CategorySchema),
    defaultValues: {
      name: "",
      description: "",
      parentId: undefined,
    },
  });

  useEffect(() => {
    if (category) {

      const isEditingExistingSubcategory = Boolean(category.id && category.parentId);

      form.reset({
        name: category.name || "",
        description: category.description || "",



        parentId: isNewSubcategory || isEditingExistingSubcategory
          ? category.parentId
          : undefined,
      });
    } else {
      form.reset({
        name: "",
        description: "",
        parentId: undefined,
      });
    }
  }, [category, form, isNewSubcategory]);

  async function onSubmit(data: CategoryInput) {
    try {
      setIsSubmitting(true);


      const isRealEdit = Boolean(category?.id);
      const isEditingSubcategory = isRealEdit && Boolean(category?.parentId);


      let submitData: Record<string, unknown>;

      if (isEditingSubcategory) {

        submitData = {
          name: data.name,
          description: data.description || null,
          parentId: category?.parentId,
        };
      } else if (isRealEdit) {

        const currentParentId = category?.parentId ?? null;
        submitData = {
          name: data.name,
          description: data.description || null,
          parentId: currentParentId,
        };
      } else {

        submitData = {
          name: data.name,
          description: data.description || null,
          parentId: isNewSubcategory ? category?.parentId : null,
        };
      }

      const url = isRealEdit
        ? `/api/categories/${category?.id}`
        : "/api/categories";
      const method = isRealEdit ? "PUT" : "POST";

      const savedCategory = await apiFetchJson<Category>(url, {
        method,
        body: JSON.stringify(submitData),
      });

      toast.success(
        isRealEdit
          ? "Categoría actualizada exitosamente"
          : "Categoría creada exitosamente",
        {
          description: data.name,
          icon: <CheckCircle2 className="h-5 w-5" />,
        }
      );

      onSuccess(savedCategory);
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error("Error al guardar categoría", {
        description: (error as Error).message || "Error desconocido",
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEditMode = Boolean(category?.id);
  const formId = "category-form";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isNewSubcategory ? "Nueva Subcategoría" : isEditMode ? "Editar Categoría" : "Nueva Categoría"}
      description={
        isNewSubcategory
          ? `Agregar subcategoría a: ${parentCategory?.name || ''}`
          : isEditMode
          ? "Modifica la información de la categoría"
          : "Completa el formulario para agregar una nueva categoría"
      }
      icon={<Tag className="h-5 w-5" />}
      formId={formId}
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
        <form
          id={formId}
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Nombre de la categoría"
                    className="h-10 rounded-full"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {isNewSubcategory && parentCategory && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                Subcategoría de: <span className="font-semibold">{parentCategory.name}</span>
              </p>
            </div>
          )}

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Descripción</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Describe brevemente la categoría"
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
