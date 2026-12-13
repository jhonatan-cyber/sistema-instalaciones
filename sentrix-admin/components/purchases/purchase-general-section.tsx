import { Check, ChevronsUpDown, Package } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";
import type { Branch, Supplier } from "@/lib/types";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface PurchaseGeneralSectionProps {
  form: UseFormReturn<PurchaseInput>;
  suppliers: Supplier[];
  branches: Branch[];
  watchedBranchId: string;
  supplierPhone: string;
  supplierSearchOpen: boolean;
  onSupplierSearchOpenChange: (open: boolean) => void;
  onSupplierSelect: (supplier: Supplier) => void;
}

export function PurchaseGeneralSection({
  form,
  suppliers,
  branches,
  watchedBranchId,
  supplierPhone,
  supplierSearchOpen,
  onSupplierSearchOpenChange,
  onSupplierSelect,
}: PurchaseGeneralSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b">
        <Package className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Información General
        </h3>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="supplierId"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Proveedor *</FormLabel>
                <Popover
                  open={supplierSearchOpen}
                  onOpenChange={onSupplierSearchOpenChange}
                >
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        role="combobox"
                        className={cn(
                          "w-full justify-between rounded-full h-10",
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        {field.value
                          ? suppliers.find((s) => s.id === field.value)?.name ||
                            field.value
                          : "Seleccionar proveedor"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0 z-10000">
                    <Command>
                      <CommandInput placeholder="Buscar proveedor..." />
                      <CommandList className="max-h-64 overflow-y-auto">
                        <CommandEmpty>
                          No se encontraron proveedores.
                        </CommandEmpty>
                        <CommandGroup>
                          {suppliers.map((supplier) => (
                            <CommandItem
                              key={supplier.id}
                              value={supplier.id}
                              onSelect={() => onSupplierSelect(supplier)}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  field.value === supplier.id
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {supplier.name}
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

          <FormItem>
            <FormLabel>Teléfono</FormLabel>
            <FormControl>
              <Input
                value={supplierPhone}
                readOnly
                placeholder="Teléfono del proveedor"
                className="rounded-full"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormItem>
            <FormLabel>Sucursal *</FormLabel>
            <FormControl>
              <Input
                value={
                  branches.find((branch) => branch.id === watchedBranchId)
                    ?.name || "Almacén Principal"
                }
                readOnly
                className="rounded-full"
              />
            </FormControl>
          </FormItem>

          <FormField
            control={form.control}
            name="paymentMethod"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Método de Pago *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger className="rounded-full w-full">
                      <SelectValue placeholder="Seleccionar método" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="efectivo">Efectivo</SelectItem>
                    <SelectItem value="transferencia">Transferencia</SelectItem>
                    <SelectItem value="qr">QR</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  );
}
