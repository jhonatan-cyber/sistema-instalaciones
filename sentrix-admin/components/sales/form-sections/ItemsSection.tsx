"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Check,
  ChevronsUpDown,
  Package,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format-utils";
import type { Product } from "@/lib/types";
import { useSaleFormContext } from "../use-sale-form-context";
import { toast } from "sonner";
import { getProductForBranch } from "../sale-product-utils";
import { ProductPriceChoices } from "@/components/inventory/product-price-choices";

export function parseSerialNumbers(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(/[\n,]+/).map((serial) => serial.trim().toUpperCase());
}

export function serializeSerialNumbers(serials: string[]): string {
  return serials.map((serial) => serial.trim().toUpperCase()).join(", ");
}

export function ItemsSection() {
  const {
    form,
    fields,
    handleAddItem,
    handleRemoveItem,
    handleProductSelect,
    productOpen,
    setProductOpen,
    productSearchQuery,
    setProductSearchQuery,
    productsLoading,
    productsError,
    filteredProducts,
    availableProducts,
    openCashBranchIds,
    isAdmin,
  } = useSaleFormContext();

  const selectedBranchId = form.watch("branchId");
  const activeBranchId = selectedBranchId;
  const hasOpenCash =
    !!activeBranchId && openCashBranchIds.includes(activeBranchId);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b">
        <Package className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Productos
        </h3>
      </div>

      <div className="divide-y">
        {fields.length === 0 && (
          <div className="px-6 py-10 text-center text-muted-foreground">
            <Package
              className="mx-auto mb-3 h-8 w-8 opacity-40"
              aria-hidden="true"
            />
            <p className="font-medium">Sin productos agregados</p>
            <p className="mt-1 text-sm">
              Busca un producto para comenzar la venta
            </p>
          </div>
        )}

        {fields.map((field, index) => {
          const productId = form.watch(`items.${index}.productId`);

          // Buscar la información del producto seleccionado
          let selectedBranchProduct: Product | null = null;
          const branchToFilter = selectedBranchId;

          if (productId) {
            for (const ficha of availableProducts) {
              const branchProduct = getProductForBranch(ficha, branchToFilter);
              if (branchProduct?.id === productId) {
                selectedBranchProduct = branchProduct;
                break;
              }
            }
          }

          return (
            <div key={field.id} className="space-y-4 py-5 first:pt-0">
              {/* Fila de Inputs */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(3,minmax(0,1fr))_44px]">
                <div className="space-y-2 sm:col-span-4">
                  <FormLabel className="text-sm font-medium">
                    Producto
                  </FormLabel>
                  <Popover
                    open={productOpen[index] || false}
                    onOpenChange={(open) =>
                      setProductOpen((prev) => ({ ...prev, [index]: open }))
                    }
                  >
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          disabled={!selectedBranchId && isAdmin}
                          className={cn(
                            "w-full justify-between rounded-lg h-11 px-3",
                            !form.watch(`items.${index}.productName`) &&
                              "text-muted-foreground",
                          )}
                        >
                          <span className="truncate">
                            {form.watch(`items.${index}.productName`) ||
                              (selectedBranchId || !isAdmin
                                ? "Buscar en catálogo..."
                                : "Seleccione sucursal")}
                          </span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[min(500px,calc(100vw-40px))] p-0 overflow-hidden"
                      align="start"
                    >
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Nombre, código, marca, modelo..."
                          onValueChange={setProductSearchQuery}
                          value={productSearchQuery}
                        />
                        <CommandList>
                          {productsLoading && (
                            <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin text-primary" />
                              Buscando productos...
                            </div>
                          )}
                          {!productsLoading && productsError && (
                            <div className="flex items-start gap-2 p-4 text-sm text-destructive">
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{productsError}</span>
                            </div>
                          )}
                          {!productsLoading &&
                            !productsError &&
                            filteredProducts.length === 0 && (
                              <CommandEmpty>
                                {activeBranchId && !hasOpenCash
                                  ? "La sucursal asignada no tiene una caja abierta."
                                  : "No se encontraron productos disponibles en la sucursal asignada."}
                              </CommandEmpty>
                            )}
                          <CommandGroup>
                            {filteredProducts.map((ficha: Product) => {
                              const bp = getProductForBranch(
                                ficha,
                                activeBranchId,
                              );
                              return (
                                <CommandItem
                                  key={ficha.id}
                                  value={ficha.id}
                                  onSelect={() =>
                                    handleProductSelect(index, ficha)
                                  }
                                  className="py-3"
                                >
                                  <div className="flex items-center w-full gap-3">
                                    <div
                                      className={cn(
                                        "flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary shrink-0",
                                        productId === bp?.id &&
                                          "bg-primary text-primary-foreground",
                                      )}
                                    >
                                      {productId === bp?.id ? (
                                        <Check className="h-4 w-4" />
                                      ) : (
                                        <Package className="h-4 w-4" />
                                      )}
                                    </div>
                                    <div className="flex flex-col flex-1 overflow-hidden">
                                      <span className="font-semibold truncate leading-tight">
                                        {ficha.name}
                                      </span>
                                      <span className="text-xs text-muted-foreground truncate">
                                        {ficha.code} · {ficha.brand}{" "}
                                        {ficha.model}
                                      </span>
                                    </div>
                                    <div className="flex flex-col items-end shrink-0 gap-1">
                                      <span
                                        className={cn(
                                          "text-[10px] font-bold px-2 py-0.5 rounded-full",
                                          bp && bp.stock > 0
                                            ? "bg-green-500/10 text-green-600 dark:text-green-400"
                                            : "bg-red-500/10 text-red-600 dark:text-red-400",
                                        )}
                                      >
                                        {bp
                                          ? `${bp.stock} en sucursal`
                                          : "Sin stock"}
                                      </span>
                                      <span className="text-[10px] font-medium text-primary">
                                        {formatCurrency(bp?.salePrice || 0)}
                                      </span>
                                    </div>
                                  </div>
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {selectedBranchProduct && (
                    <div className="flex items-center justify-between px-2 text-[10px]">
                      <p
                        className={cn(
                          "font-medium",
                          selectedBranchProduct.stock <
                            form.watch(`items.${index}.quantity`)
                            ? "text-red-600 dark:text-red-400"
                            : "text-green-600 dark:text-green-400",
                        )}
                      >
                        Stock: {selectedBranchProduct.stock}{" "}
                        {selectedBranchProduct.unit}
                      </p>
                      <p className="text-muted-foreground italic">
                        {selectedBranchProduct.code}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <FormLabel className="text-sm font-medium">
                    Cantidad
                  </FormLabel>
                  <FormField
                    control={form.control}
                    name={`items.${index}.quantity`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            max={selectedBranchProduct?.stock || 999999}
                            className="rounded-lg text-center h-11 tabular-nums"
                            {...field}
                            onChange={(e) => {
                              const value = parseInt(e.target.value) || 1;
                              const maxStock =
                                selectedBranchProduct?.stock || 999999;
                              const finalValue = Math.min(value, maxStock);
                              field.onChange(finalValue);
                              const currentSerials = parseSerialNumbers(
                                form.getValues(`items.${index}.serialNumbers`),
                              );
                              if (currentSerials.length > finalValue) {
                                form.setValue(
                                  `items.${index}.serialNumbers`,
                                  serializeSerialNumbers(
                                    currentSerials.slice(0, finalValue),
                                  ),
                                  { shouldDirty: true, shouldValidate: true },
                                );
                              }
                              if (value > maxStock) {
                                toast.warning(`Stock máximo: ${maxStock}`);
                              }
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <FormLabel className="text-sm font-medium">Precio</FormLabel>
                  <FormField
                    control={form.control}
                    name={`items.${index}.price`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            className="rounded-lg text-center h-11 tabular-nums"
                            {...field}
                            onChange={(e) => {
                              const value = parseFloat(e.target.value) || 0;
                              field.onChange(value);
                              form.setValue(
                                `items.${index}.priceType`,
                                selectedBranchProduct?.customerPrice !==
                                  undefined
                                  ? "custom"
                                  : null,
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

                <div className="space-y-2">
                  <FormLabel className="text-sm font-medium">
                    Subtotal
                  </FormLabel>
                  <Input
                    type="text"
                    value={formatCurrency(
                      form.watch(`items.${index}.subtotal`) || 0,
                    )}
                    className="rounded-lg text-center h-11 bg-muted font-medium tabular-nums"
                    disabled
                  />
                </div>

                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Quitar producto ${index + 1}`}
                    onClick={() => handleRemoveItem(index)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 h-11 w-11 rounded-lg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {selectedBranchProduct?.customerPrice !== undefined && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    Aplicar precio:
                  </span>
                  <ProductPriceChoices
                    product={selectedBranchProduct}
                    selectedPrice={form.watch(`items.${index}.price`)}
                    onSelect={(price, priceType) => {
                      form.setValue(`items.${index}.price`, price, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      form.setValue(`items.${index}.priceType`, priceType, {
                        shouldDirty: true,
                      });
                      form.setValue(
                        `items.${index}.subtotal`,
                        price * form.getValues(`items.${index}.quantity`),
                        { shouldDirty: true },
                      );
                    }}
                  />
                </div>
              )}

              {productId && (
                <div className="space-y-2">
                  <FormField
                    control={form.control}
                    name={`items.${index}.serialNumbers`}
                    render={({ field }) => {
                      const quantity = Math.max(
                        1,
                        form.watch(`items.${index}.quantity`) || 1,
                      );
                      const serialValues = parseSerialNumbers(field.value);
                      const inputCount = Math.min(
                        quantity,
                        Math.max(1, serialValues.length),
                      );

                      return (
                        <FormItem className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <FormLabel className="text-sm font-medium">
                                Códigos SN{" "}
                                <span className="text-xs font-normal text-muted-foreground">
                                  (opcional)
                                </span>
                              </FormLabel>
                              <p className="text-xs text-muted-foreground">
                                Agrega únicamente los códigos que necesites
                                registrar.
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs tabular-nums text-muted-foreground">
                                {serialValues.filter(Boolean).length}/{quantity}{" "}
                                registrados
                              </span>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-full px-3 text-xs"
                                disabled={inputCount >= quantity}
                                onClick={() => {
                                  const nextSerials = Array.from(
                                    { length: inputCount + 1 },
                                    (_, position) =>
                                      serialValues[position] ?? "",
                                  );
                                  field.onChange(
                                    serializeSerialNumbers(nextSerials),
                                  );
                                }}
                              >
                                <Plus
                                  className="mr-1 h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Agregar SN
                              </Button>
                            </div>
                          </div>
                          <FormControl>
                            <div
                              className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
                              data-serial-group-container
                            >
                              {Array.from(
                                { length: inputCount },
                                (_, serialIndex) => (
                                  <div key={serialIndex} className="relative">
                                    <label
                                      htmlFor={`sale-item-${index}-serial-${serialIndex}`}
                                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold tabular-nums text-muted-foreground"
                                    >
                                      SN {serialIndex + 1}
                                    </label>
                                    <Input
                                      id={`sale-item-${index}-serial-${serialIndex}`}
                                      value={serialValues[serialIndex] ?? ""}
                                      placeholder="Escanear o escribir"
                                      autoComplete="off"
                                      spellCheck={false}
                                      data-barcode-target="serial-numbers"
                                      data-serial-index={serialIndex}
                                      className="h-10 rounded-xl pl-14 font-mono uppercase"
                                      aria-label={`Código SN ${serialIndex + 1} de ${quantity}`}
                                      onChange={(event) => {
                                        const nextSerials = Array.from(
                                          { length: inputCount },
                                          (_, position) =>
                                            serialValues[position] ?? "",
                                        );
                                        nextSerials[serialIndex] =
                                          event.target.value.toUpperCase();
                                        field.onChange(
                                          serializeSerialNumbers(nextSerials),
                                        );
                                      }}
                                      onKeyDown={(event) => {
                                        if (event.key !== "Enter") return;
                                        event.preventDefault();
                                        const container =
                                          event.currentTarget.closest(
                                            "[data-serial-group-container]",
                                          );
                                        const nextInput =
                                          container?.querySelector<HTMLInputElement>(
                                            `[data-serial-index="${serialIndex + 1}"]`,
                                          );
                                        nextInput?.focus();
                                        nextInput?.select();
                                      }}
                                      onBlur={field.onBlur}
                                    />
                                  </div>
                                ),
                              )}
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}

        <div className="pt-2">
          <Button
            type="button"
            onClick={handleAddItem}
            variant="outline"
            size="sm"
            className="h-11 w-full rounded-xl border-dashed text-sm"
          >
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Agregar Producto</span>
            <span className="sm:hidden">Agregar</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
