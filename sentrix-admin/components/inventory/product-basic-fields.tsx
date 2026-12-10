"use client"

import type { Category, Brand } from "@/lib/types";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    ModalSafePopover,
    ModalSafePopoverContent,
    ModalSafePopoverTrigger,
} from "@/components/ui/modal-safe-popover";
import { Button } from "@/components/ui/button";
import { ChevronsUpDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import type { ProductFormHandle } from "./product-form-types";

export interface ProductBasicFieldsProps {
  form: ProductFormHandle;
  categories: Category[];
  subcategories: Category[];
  brands: Brand[];
  selectedCategoryId: string;
  brandOpen: boolean;
  setBrandOpen: (v: boolean) => void;
  brandSearch: string;
  setBrandSearch: (v: string) => void;
  updateSubcategories: (id: string) => void;
}

export function ProductBasicFields({
  form,
  categories,
  subcategories,
  brands,
  selectedCategoryId,
  brandOpen,
  setBrandOpen,
  brandSearch,
  setBrandSearch,
  updateSubcategories,
}: ProductBasicFieldsProps) {
  return (
<>
    {/* Fila 1: Código + Nombre */}
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <FormField
      control={form.control}
      name="code"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Código *</FormLabel>
          <FormControl>
            <Input placeholder="PROD-001" className="h-10 rounded-full" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />

    <FormField
      control={form.control}
      name="sn"
      render={({ field }) => {
        const { value, onChange, ...rest } = field
        return (
          <FormItem>
            <FormLabel>SN / Código único</FormLabel>
            <FormControl>
              <Input
                                            placeholder="Número de serie (opcional)"
                                            className="h-10 rounded-full uppercase"
                                            {...rest}
                                            value={value ?? ""}
                                            onChange={(e) => onChange(e.target.value.toUpperCase())}
                                        />
            </FormControl>
            <FormMessage />
          </FormItem>
        );
      }}
    />

    <FormField
      control={form.control}
      name="name"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Nombre *</FormLabel>
          <FormControl>
            <Input placeholder="Nombre del producto" className="h-10 rounded-full" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  </div>

  {/* Categoría */}
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <FormField
      control={form.control}
      name="categoryId"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Categoría *</FormLabel>
          <Select
                            onValueChange={(value) => {
                                field.onChange(value)
                                updateSubcategories(value)
                            }}
                            value={selectedCategoryId || field.value?.toString() || ""}
                        >
            <FormControl>
              <SelectTrigger className="h-10 rounded-full w-full">
                <SelectValue placeholder="Seleccionar categoría" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {categories
                .filter((c) => !c.parentId)
                .map((category) => (
                  <SelectItem key={category.id} value={category.id.toString()}>
                    {category.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />

    {/* Subcategorías - opcionales */}
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <FormLabel>Subcategoría</FormLabel>
        {selectedCategoryId && subcategories.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {
              categories.find((c) => c.id === selectedCategoryId)
                ?.name
            }
          </p>
        )}
      </div>
      <Select
        disabled={!selectedCategoryId || subcategories.length === 0}
        onValueChange={(value) => {
          if (value === "none") {
            form.setValue("categoryId", selectedCategoryId, {
              shouldDirty: true,
              shouldValidate: true,
            });
            form.setValue("parentId", null, {
              shouldDirty: true,
              shouldValidate: true,
            });
            return
          }

          form.setValue("categoryId", value, {
            shouldDirty: true,
            shouldValidate: true,
          });
          form.setValue("parentId", selectedCategoryId, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }}
        value={
          form.watch("parentId")
            ? form.watch("categoryId")?.toString() || "none"
            : "none"
        }
      >
        <SelectTrigger className="h-10 rounded-full w-full">
          <SelectValue
                                    placeholder={
                                        !selectedCategoryId
                                            ? "Selecciona una categoría primero"
                                            : subcategories.length === 0
                                                ? "Sin subcategorías disponibles"
                                                : "Seleccionar subcategoría"
                                    }
                                />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sin subcategoría</SelectItem>
          {subcategories.map((sub) => (
            <SelectItem key={sub.id} value={sub.id.toString()}>
              {sub.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  </div>

  {/* Fila 3: Marca + Modelo */}
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <FormField
      control={form.control}
      name="brandId"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Marca</FormLabel>
          <ModalSafePopover open={brandOpen} onOpenChange={setBrandOpen}>
            <ModalSafePopoverTrigger asChild>
              <FormControl>
                <Button
                                            variant="outline"
                                            role="combobox"
                                            className={cn(
                                                "h-10 rounded-full w-full justify-between font-normal",
                                                !field.value && "text-muted-foreground"
                                            )}
                                        >
                  {field.value
                    ? brands.find(
                        (b) =>
                          b.id.toString() ===
                          field.value?.toString(),
                      )?.name
                    : "Seleccionar marca"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </FormControl>
            </ModalSafePopoverTrigger>
            <ModalSafePopoverContent className="w-[280px] p-0">
              <Command>
                <CommandInput
                                            placeholder="Buscar marca..."
                                            value={brandSearch}
                                            onValueChange={setBrandSearch}
                                        />
                <CommandList>
                  <CommandEmpty>
                    No se encontró ninguna marca.
                  </CommandEmpty>
                  <CommandGroup>
                    {brands
                                                    .filter((b) =>
                        b.name
                          .toLowerCase()
                          .includes(brandSearch.toLowerCase()),
                      )
                      .map((brand) => (
                        <CommandItem
                                                            key={brand.id}
                                                            value={brand.name}
                                                            onSelect={() => {
                                                                field.onChange(brand.id.toString())
                                                                setBrandOpen(false)
                                                                setBrandSearch("")
                                                            }}
                                                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              field.value?.toString() ===
                                brand.id.toString()
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                          {brand.name}
                        </CommandItem>
                      ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </ModalSafePopoverContent>
          </ModalSafePopover>
          <FormMessage />
        </FormItem>
      )}
    />

    <FormField
      control={form.control}
      name="model"
      render={({ field }) => {
        const { value, onChange, ...rest } = field
        return (
          <FormItem>
            <FormLabel>Modelo</FormLabel>
            <FormControl>
              <Input
                                        placeholder="Modelo"
                                        className="rounded-full uppercase"
                                        {...rest}
                                        value={value ?? ""}
                                        onChange={(e) => onChange(e.target.value.toUpperCase())}
                                    />
            </FormControl>
            <FormMessage />
          </FormItem>
        );
      }}
    />

    <FormField
      control={form.control}
      name="nextArrivalDate"
      render={({ field }) => {
        const currentValue =
                            typeof field.value === "string"
                                ? field.value.slice(0, 10)
                                : ""

        return (
          <FormItem>
            <FormLabel>Próxima llegada</FormLabel>
            <FormControl>
              <Input
                                        type="date"
                                        className="rounded-full"
                                        value={currentValue}
                                        onChange={(e) => field.onChange(e.target.value || null)}
                                    />
            </FormControl>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  </div>
    </>
  )
}
