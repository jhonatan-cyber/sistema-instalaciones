import {
  Check,
  ChevronsUpDown,
  ClipboardList,
  Package,
  Plus,
  Trash2,
} from "lucide-react";
import type { FieldArrayWithId, UseFormReturn } from "react-hook-form";
import { formatCurrency } from "@/lib/format-utils";
import type { Product } from "@/lib/types";
import type { PurchaseInput } from "@/modules/purchases/application/validations/purchase";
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
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface PurchaseItemsSectionProps {
  form: UseFormReturn<PurchaseInput>;
  fields: FieldArrayWithId<PurchaseInput, "items">[];
  watchedItems: PurchaseInput["items"];
  watchedBranchId: string;
  watchedSupplierId: string;
  availableFichas: Product[];
  productsLoading: boolean;
  productSearchQuery: string;
  setProductSearchQuery: (query: string) => void;
  productSearchOpen: Record<number, boolean>;
  onProductSearchOpenChange: (index: number, open: boolean) => void;
  onProductSelect: (index: number, product: Product) => void;
  onQuantityChange: (index: number, quantity: number) => void;
  onPriceChange: (index: number, price: number) => void;
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
}

export function PurchaseItemsSection({
  form,
  fields,
  watchedItems,
  watchedBranchId,
  watchedSupplierId,
  availableFichas,
  productsLoading,
  productSearchQuery,
  setProductSearchQuery,
  productSearchOpen,
  onProductSearchOpenChange,
  onProductSelect,
  onQuantityChange,
  onPriceChange,
  onAddItem,
  onRemoveItem,
}: PurchaseItemsSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Productos
          </h3>
        </div>
      </div>

      <div className="space-y-3">
        {fields.map((field, index) => (
          <div key={field.id} className="border rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <FormField
                control={form.control}
                name={`items.${index}.productId`}
                render={({ field }) => (
                  <FormItem className="sm:col-span-2 lg:col-span-2">
                    <FormLabel className="text-xs">Producto *</FormLabel>
                    <Popover
                      open={productSearchOpen[index]}
                      onOpenChange={(open) =>
                        onProductSearchOpenChange(index, open)
                      }
                    >
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            disabled={!watchedBranchId || !watchedSupplierId}
                            className={cn(
                              "w-full justify-between rounded-full h-9 px-4",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            <span className="truncate">
                              {field.value
                                ? watchedItems[index]?.productName ||
                                  "Producto seleccionado"
                                : !watchedSupplierId
                                  ? "Selecciona proveedor..."
                                  : watchedBranchId
                                    ? "Seleccionar ficha..."
                                    : "Cargando sucursal..."}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[min(500px,calc(100vw-40px))] max-h-[70vh] overflow-hidden p-0 z-10000">
                        <Command shouldFilter={false} className="max-h-[70vh]">
                          <CommandInput
                            placeholder="Buscar por nombre, código, marca..."
                            onValueChange={setProductSearchQuery}
                            value={productSearchQuery}
                          />
                          <CommandList
                            className="max-h-[60vh] overflow-y-auto overscroll-contain"
                            onWheelCapture={(event) => event.stopPropagation()}
                          >
                            {productsLoading && (
                              <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                                <Plus className="h-4 w-4 animate-spin text-primary" />
                                Buscando...
                              </div>
                            )}

                            {!productsLoading &&
                              availableFichas.length === 0 && (
                                <CommandEmpty>
                                  No se encontraron fichas comerciales.
                                </CommandEmpty>
                              )}

                            <CommandGroup>
                              {availableFichas.map((ficha) => {
                                const branchProduct =
                                  ficha.branchProducts?.find(
                                    (product) =>
                                      product.branchId === watchedBranchId,
                                  );
                                const selectedProductIds = watchedItems
                                  .map((item, itemIndex) =>
                                    itemIndex === index
                                      ? null
                                      : item?.productId,
                                  )
                                  .filter(Boolean);

                                if (
                                  branchProduct?.id &&
                                  selectedProductIds.includes(branchProduct.id)
                                ) {
                                  return null;
                                }

                                return (
                                  <CommandItem
                                    key={ficha.id}
                                    value={ficha.id}
                                    onSelect={() =>
                                      onProductSelect(index, ficha)
                                    }
                                    className="py-3 px-4"
                                  >
                                    <div className="flex items-center w-full gap-3">
                                      <div
                                        className={cn(
                                          "flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary shrink-0",
                                          field.value === branchProduct?.id &&
                                            "bg-primary text-primary-foreground",
                                        )}
                                      >
                                        {field.value === branchProduct?.id ? (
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
                                            branchProduct
                                              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                                          )}
                                        >
                                          {branchProduct
                                            ? `Stock: ${branchProduct.stock}`
                                            : "No reg. en sucursal"}
                                        </span>
                                        <span className="text-[10px] font-medium text-primary">
                                          P. Compra:{" "}
                                          {formatCurrency(
                                            branchProduct?.purchasePrice || 0,
                                          )}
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
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`items.${index}.quantity`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Cantidad *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        {...field}
                        onChange={(event) => {
                          const value = parseInt(event.target.value) || 0;
                          field.onChange(value);
                          onQuantityChange(index, value);
                        }}
                        className="rounded-full h-9"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`items.${index}.price`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Precio *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        {...field}
                        onChange={(event) => {
                          const value = parseFloat(event.target.value) || 0;
                          field.onChange(value);
                          onPriceChange(index, value);
                        }}
                        className="rounded-full h-9"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <FormLabel className="text-xs">Subtotal</FormLabel>
                  <div className="h-9 px-3 rounded-full border bg-muted/50 flex items-center text-sm font-medium">
                    {formatCurrency(
                      form.getValues(`items.${index}.subtotal`) || 0,
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={() => onRemoveItem(index)}
                  variant="outline"
                  size="sm"
                  aria-label="Eliminar producto"
                  className="rounded-full h-9 w-9 p-0 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}

        {fields.length === 0 && (
          <div className="text-center py-8 border-2 border-dashed rounded-lg">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">No hay productos agregados</p>
            <p className="text-sm text-muted-foreground mt-1">
              Haz clic en "Agregar Producto" para comenzar
            </p>
          </div>
        )}

        <div className="flex justify-center pt-4">
          <Button
            type="button"
            onClick={onAddItem}
            variant="outline"
            size="sm"
            className="rounded-full text-xs sm:text-sm"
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
