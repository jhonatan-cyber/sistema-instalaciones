"use client";

import type { Product } from "@/lib/types";
import { ProductPriceChoices } from "@/components/inventory/product-price-choices";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, Package, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { QuotationFormHandle } from "./quotation-form-types";

export interface QuotationProductsSectionProps {
  form: QuotationFormHandle;
  fields: { id: string }[];
  filteredProducts: Product[];
  products: Product[];
  selectedProductIds: string[];
  productOpen: Record<number, boolean>;
  setProductOpen: (value: Record<number, boolean> | ((prev: Record<number, boolean>) => Record<number, boolean>)) => void;
  onProductSelect: (index: number, product: Product | null) => void;
  onProductManualInput: (index: number, value: string) => void;
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
}

export function QuotationProductsSection({
  form,
  fields,
  filteredProducts,
  products,
  selectedProductIds,
  productOpen,
  setProductOpen,
  onProductSelect,
  onProductManualInput,
  onAddItem,
  onRemoveItem,
}: QuotationProductsSectionProps) {
  return (
    <>
{/* Productos a cotizar */}
<div className="space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <Package className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      Productos Cotizados
    </h3>
  </div>

  <div className="space-y-3">
    {fields.length === 0 && (
      <div className="rounded-xl border border-dashed bg-muted/20 p-6 text-center text-muted-foreground">
        <p className="font-medium">Sin productos agregados</p>
        <p className="text-xs">
          Usa "Agregar producto" para comenzar a construir la
          cotización
        </p>
      </div>
    )}

    {fields.map((field, index) => (
      <div
        key={field.id}
        className="rounded-xl border bg-card/80 p-4 shadow-sm"
      >
        {/* Inputs en una sola línea horizontal con labels encima */}
        <div className="flex flex-col md:flex-row gap-3 items-end">
          <div className="w-full md:flex-2">
            <FormLabel className="text-sm font-medium mb-2 block">
              Producto
            </FormLabel>
            <Popover
              open={productOpen[index] || false}
              onOpenChange={(open) =>
                setProductOpen((prev) => ({
                  ...prev,
                  [index]: open,
                }))
              }
            >
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    className={cn(
                      "w-full justify-between rounded-full h-10",
                      !form.watch(`items.${index}.productName`) &&
                        "text-muted-foreground",
                    )}
                  >
                    <span className="truncate">
                      {form.watch(`items.${index}.productName`) ||
                        "Escribe o busca un producto"}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent
                className="w-[min(420px,calc(100vw-40px))] max-h-[min(var(--radix-popover-content-available-height),24rem)] overflow-hidden p-0 z-10000 pointer-events-auto"
                align="start"
                side="bottom"
                sideOffset={6}
                avoidCollisions
                collisionPadding={8}
                sticky="always"
                onWheel={(event) => event.stopPropagation()}
              >
                <Command>
                  <CommandInput
                    placeholder="Buscar producto..."
                    value={
                      form.watch(`items.${index}.productName`) || ""
                    }
                    onValueChange={(value) => {
                      form.setValue(`items.${index}.productName`, value);
                      onProductManualInput(index, value);
                    }}
                  />
                  <CommandList className="max-h-[calc(min(var(--radix-popover-content-available-height),24rem)-44px)] overflow-y-auto overscroll-contain touch-pan-y">
                    <CommandEmpty>
                      <div className="py-2 text-center text-sm">
                        <Button
                          type="button"
                          variant="ghost"
                          className="w-full"
                          onClick={() => {
                            onProductManualInput(
                              index,
                              form.watch(`items.${index}.productName`) || "",
                            );
                            setProductOpen((prev) => ({
                              ...prev,
                              [index]: false,
                            }));
                          }}
                        >
                          Usar "
                          {form.watch(`items.${index}.productName`)}
                          " como producto manual
                        </Button>
                      </div>
                    </CommandEmpty>
                    <CommandGroup>
                      {filteredProducts.map((product) => {
                        const currentProductId = form.watch(
                          `items.${index}.productId`,
                        );
                        const isCurrentRowSelected =
                          currentProductId === product.id;
                        const isSelectedInAnotherRow =
                          !isCurrentRowSelected &&
                          selectedProductIds.includes(product.id);

                        return (
                          <CommandItem
                            key={product.id}
                            value={product.name}
                            disabled={isSelectedInAnotherRow}
                            onSelect={() =>
                              !isSelectedInAnotherRow &&
                              onProductSelect(index, product)
                            }
                            className={cn(
                              isSelectedInAnotherRow &&
                                "cursor-not-allowed opacity-50",
                            )}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                isCurrentRowSelected
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            <span className="flex-1 truncate">
                              {product.name} -{" "}
                              {formatCurrency(product.salePrice)}
                            </span>
                            {isSelectedInAnotherRow && (
                              <span className="text-xs text-green-600 dark:text-green-400">
                                Seleccionado
                              </span>
                            )}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="w-full md:w-[120px]">
            <FormLabel className="text-sm font-medium mb-2 block text-center">
              Cantidad
            </FormLabel>
            <FormField
              control={form.control}
              name={`items.${index}.quantity`}
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormControl>
                    <Input
                      type="number"
                      min="1"
                      className="rounded-full text-center h-10 w-full"
                      placeholder="0"
                      {...field}
                      onChange={(e) => {
                        const value = parseInt(e.target.value) || 1;
                        field.onChange(value);
                        const price = form.getValues(
                          `items.${index}.price`,
                        );
                        form.setValue(
                          `items.${index}.subtotal`,
                          value * price,
                          { shouldDirty: true },
                        );
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="w-full md:w-[130px]">
            <FormLabel className="text-sm font-medium mb-2 block text-right">
              Precio
            </FormLabel>
            <ProductPriceChoices
              selectedPrice={form.watch(`items.${index}.price`)}
              product={products.find(
                (product) =>
                  product.id ===
                  form.watch(
                          `items.${index}.productId`,
                        ),
              )}
              onSelect={(price) => {
                form.setValue(`items.${index}.price`, price, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
                form.setValue(
                  `items.${index}.subtotal`,
                  price * form.getValues(`items.${index}.quantity`),
                  { shouldDirty: true },
                );
              }}
            />
            <FormField
              control={form.control}
              name={`items.${index}.price`}
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      className="rounded-full text-right h-10 w-full"
                      placeholder="0.00"
                      {...field}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const value =
                          parseFloat(e.target.value) || 0;
                        field.onChange(value);
                        const quantity = form.getValues(`items.${index}.quantity`);
                        form.setValue(
                          `items.${index}.subtotal`,
                          quantity * value,
                          { shouldDirty: true },
                        );
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="w-full md:w-[150px]">
            <FormLabel className="text-sm font-medium mb-2 block text-right">
              Subtotal
            </FormLabel>
            <div className="rounded-full bg-muted px-3 py-2 text-right font-semibold h-10 flex items-center justify-end overflow-hidden text-sm">
              {formatCurrency(
                form.watch(`items.${index}.subtotal`) || 0,
              )}
            </div>
          </div>

          <div className="w-full md:w-auto flex justify-end md:justify-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Quitar ítem"
              onClick={() => onRemoveItem(index)}
              className="text-red-600 hover:bg-red-50 rounded-full h-10 w-10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    ))}
  </div>

  <div className="flex justify-center">
    <Button
      type="button"
      variant="outline"
      onClick={onAddItem}
      className="rounded-full"
    >
      <Plus className="mr-2 h-4 w-4" />
      Agregar Producto
    </Button>
  </div>

  {form.formState.errors.items && (
    <p className="text-sm text-red-500">
      {form.formState.errors.items.message}
    </p>
  )}
</div>

    </>
  );
}
