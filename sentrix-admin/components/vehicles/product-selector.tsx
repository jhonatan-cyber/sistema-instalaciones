"use client";

import { useEffect } from "react";
import { Control, UseFieldArrayReturn } from "react-hook-form";
import { Check, ChevronsUpDown, Package2, Plus, Trash2, Warehouse } from "lucide-react";

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";
import { AssignInput } from "@/hooks/use-assign-product";

interface ProductSelectorProps {
  control: Control<AssignInput>;
  fields: UseFieldArrayReturn<AssignInput, "products", "id">["fields"];
  products: Product[];
  isLoadingProducts: boolean;
  productOpen: Record<number, boolean>;
  setProductOpen: (
    value: Record<number, boolean> | ((prev: Record<number, boolean>) => Record<number, boolean>)
  ) => void;
  onAddProduct: () => void;
  onRemoveProduct: (index: number) => void;
  getAvailableProducts: (index: number) => Product[];
}

export function ProductSelector({
  control,
  fields,
  products,
  isLoadingProducts,
  productOpen,
  setProductOpen,
  onAddProduct,
  onRemoveProduct,
  getAvailableProducts,
}: ProductSelectorProps) {
  useEffect(() => {
    const fixPopoverZIndex = () => {
      const popovers = document.querySelectorAll("[data-radix-popper-content-wrapper]");
      popovers.forEach((popover) => {
        if (popover instanceof HTMLElement) {
          popover.style.zIndex = "99999";
        }
      });
    };

    fixPopoverZIndex();
    const interval = setInterval(fixPopoverZIndex, 100);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-5 overflow-visible">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <FormLabel className="text-base font-semibold">Productos a asignar</FormLabel>
          <p className="text-sm text-muted-foreground">
            Elige referencias del depósito y define cuántas unidades pasarán al vehículo.
          </p>
        </div>

        <div className="hidden rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground md:block">
          {fields.length} {fields.length === 1 ? "producto" : "productos"} en preparación
        </div>
      </div>

      {fields.map((field, index) => {
        const availableProducts = getAvailableProducts(index);

        return (
          <div
            key={field.id}
            className="rounded-[24px] border border-border/60 bg-gradient-to-br from-background via-background to-muted/20 p-5 shadow-sm"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl border border-border/60 bg-muted/50 p-2 text-primary">
                  <Package2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Producto #{index + 1}</p>
                  <p className="text-xs text-muted-foreground">
                    Selecciona la referencia y luego define su cantidad asignada.
                  </p>
                </div>
              </div>

              {fields.length > 1 && (
                <Button
                  type="button"
                  onClick={() => onRemoveProduct(index)}
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_0.7fr]">
              <FormField
                control={control}
                name={`products.${index}.productId`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Producto del depósito</FormLabel>
                    <Popover
                      open={productOpen[index] || false}
                      onOpenChange={(open) =>
                        setProductOpen((prev) => ({ ...prev, [index]: open }))
                      }
                    >
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "h-auto w-full justify-between rounded-2xl border-border/60 px-4 py-3 text-left shadow-sm",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            {field.value ? (
                              (() => {
                                const selectedProduct = products.find((product) => product.id === field.value);
                                return selectedProduct ? (
                                  <div className="flex min-w-0 flex-1 items-start gap-3">
                                    <div className="mt-0.5 rounded-xl bg-muted/60 p-2 text-primary">
                                      <Warehouse className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="truncate font-medium text-foreground">{selectedProduct.name}</p>
                                      <p className="truncate text-xs text-muted-foreground">
                                        {selectedProduct.code} • Stock depósito: {selectedProduct.stock} •{" "}
                                        {selectedProduct.salePrice}
                                      </p>
                                    </div>
                                  </div>
                                ) : (
                                  "Producto no encontrado"
                                );
                              })()
                            ) : (
                              "Seleccionar producto..."
                            )}
                            <ChevronsUpDown className="ml-3 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent
                        className="z-99999 w-[var(--radix-popover-trigger-width)] p-0"
                        align="start"
                        side="bottom"
                        sideOffset={8}
                        onOpenAutoFocus={(e) => e.preventDefault()}
                        avoidCollisions={false}
                        sticky="always"
                      >
                        <Command>
                          <CommandInput placeholder="Buscar por nombre o código..." />
                          <CommandList
                            className="modal-body-scroll max-h-[300px] overscroll-contain"
                            onWheel={(e) => e.stopPropagation()}
                          >
                            <CommandEmpty>
                              {isLoadingProducts ? "Cargando productos..." : "No se encontraron productos"}
                            </CommandEmpty>
                            <CommandGroup>
                              {availableProducts.map((product) => (
                                <CommandItem
                                  key={product.id}
                                  value={`${product.name} ${product.code} ${product.model ?? ""}`}
                                  onSelect={() => {
                                    field.onChange(product.id);
                                    setProductOpen((prev) => ({ ...prev, [index]: false }));
                                  }}
                                  className="flex items-start gap-3 p-3"
                                >
                                  <Check
                                    className={cn(
                                      "mt-1 h-4 w-4 shrink-0",
                                      field.value === product.id ? "opacity-100" : "opacity-0",
                                    )}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium text-sm">{product.name}</p>
                                    <p className="truncate text-xs text-muted-foreground">
                                      {product.code} • Stock: {product.stock}
                                      {product.model ? ` • ${product.model}` : ""}
                                    </p>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name={`products.${index}.stock`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cantidad a cargar</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        className="h-12 w-full rounded-2xl"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        );
      })}

      <div className="flex justify-center pt-1">
        <Button
          type="button"
          onClick={onAddProduct}
          variant="outline"
          size="sm"
          className="rounded-full px-5"
        >
          <Plus className="mr-1 h-4 w-4" />
          Agregar otro producto
        </Button>
      </div>
    </div>
  );
}
