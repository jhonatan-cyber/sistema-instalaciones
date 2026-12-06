"use client";

import { useEffect, useState, useMemo } from "react";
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
import { Loader2, CheckCircle2, AlertCircle, Tag } from "lucide-react";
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

  // Determinar si es nueva subcategoría
  const isNewSubcategory = Boolean(category?.parentId && !category.id);
  const parentCategory = isNewSubcategory 
    ? categories.find(c => c.id === category?.parentId) 
    : null;

  // Filter categories that can be parents (exclude current category and its descendants)
  const parentOptions = useMemo(() => {
    const excludeIds = new Set<string>();
    if (category) {
      excludeIds.add(category.id);
      // Also exclude children of the current category to prevent cycles
      const addChildren = (cat: Category) => {
        cat.children?.forEach((child) => {
          excludeIds.add(child.id);
          addChildren(child);
        });
      };
      addChildren(category);
    }
    return categories.filter(
      (c) => c.active && !excludeIds.has(c.id)
    );
  }, [categories, category, isNewSubcategory]);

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
      // Determinar si es edición de subcategoría existente (tiene id Y parentId)
      const isEditingExistingSubcategory = Boolean(category.id && category.parentId);
      
      form.reset({
        name: category.name || "",
        description: category.description || "",
        // Para subcategorías nuevas: forzar el parentId
        // Para edición de subcategoría existente: mantener el parentId
        // Para categorías nuevas o edición de categoría raíz: undefined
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

      // Determinar tipo de operación
      const isRealEdit = Boolean(category?.id);
      const isEditingSubcategory = isRealEdit && Boolean(category?.parentId);
      
      // Preparar datos según el tipo
      let submitData: Record<string, unknown>;
      
      if (isEditingSubcategory) {
        // Editando subcategoría existente: mantener parentId
        submitData = {
          name: data.name,
          description: data.description || null,
          parentId: category?.parentId, // Mantener valor actual (no enviar null!)
        };
      } else if (isRealEdit) {
        // Editando categoría raíz
        const currentParentId = category?.parentId ?? null;
        submitData = {
          name: data.name,
          description: data.description || null,
          parentId: currentParentId, // Mantener el mismo (no enviar null!)
        };
      } else {
        // Creando nueva (categoría o subcategoría)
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
