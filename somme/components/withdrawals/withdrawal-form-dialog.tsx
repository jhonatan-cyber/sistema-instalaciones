"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { WithdrawalFormData, WithdrawalUpdateData, WithdrawalSchema } from "@/modules/withdrawals/application/validations/withdrawal";
import { Product, User, Branch, Withdrawal } from "@/lib/types";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import {
  Package,
  User as UserIcon,
  AlertCircle,
  Check,
  ChevronsUpDown,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import { apiFetchJson } from "@/lib/api-config";
import { cn } from "@/lib/utils";
import { useProductSearch } from "@/hooks/use-product-search";
import { logger } from "@/lib/server/logger";

interface WithdrawalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: WithdrawalFormData | WithdrawalUpdateData) => Promise<boolean>;
  isSubmitting: boolean;
  editingWithdrawal?: Withdrawal | null;
}

export function WithdrawalFormDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
  editingWithdrawal,
}: WithdrawalFormDialogProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [productSearchOpen, setProductSearchOpen] = useState<number | null>(null);
  const [productDropdownBoundary, setProductDropdownBoundary] = useState<HTMLElement | null>(null);
  const productTriggerRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const form = useForm<WithdrawalFormData>({
    resolver: zodResolver(WithdrawalSchema),
    defaultValues: {
      products: [{ productId: "", quantity: 1 }],
      userId: "",
      reason: "",
      notes: "",
      status: "completed",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "products",
  });

  const getWithdrawalDisplayNotes = (notes?: string | null) => {
    if (!notes) return "";

    return notes
      .replace(/\s*\([0-9a-f]{8}-[0-9a-f-]{27}\)/gi, "")
      .replace(/\s*\[registered_by_id:[^\]]+\]/gi, "")
      .replace(/\s*\[registered_by_name:[^\]]+\]/gi, "")
      .trim();
  };

  const selectedBranchId = form.watch("branchId");

  const {
    searchQuery: productSearchInput,
    setSearchQuery: setProductSearchInput,
    products: searchedGroupedProducts,
    isLoading: productsLoading,
  } = useProductSearch({
    grouped: true,
    limit: 100,
    enabled: !!open,
    // No filtramos por branchId aquí para permitir buscar cualquier producto del catálogo
  });

  const availableBranchProducts = useMemo(() => {
    if (!selectedBranchId) return [];
    return searchedGroupedProducts
      .map((ficha: Product) => {
        const branchSpecific = ficha.branchProducts?.find((bp) => bp.branchId === selectedBranchId);
        if (!branchSpecific || Number(branchSpecific.stock ?? 0) <= 0) return null;
        return { ficha, branchSpecific };
      })
      .filter(Boolean) as Array<{ ficha: Product; branchSpecific: NonNullable<Product["branchProducts"]>[number] }>;
  }, [searchedGroupedProducts, selectedBranchId]);

  useEffect(() => {
    if (open) {
      fetchData();
      if (editingWithdrawal) {
        // Load editing data
        form.reset({
          products: [{ productId: editingWithdrawal.productId || "", quantity: editingWithdrawal.quantity || 1 }],
          userId: editingWithdrawal.userId || "",
          branchId: editingWithdrawal.branchId || "",
          reason: editingWithdrawal.reason || "",
          notes: getWithdrawalDisplayNotes(editingWithdrawal.notes),
          status: (editingWithdrawal.status as "pending" | "completed" | "cancelled") || "completed",
        });
      } else {
        // Reset for new withdrawal
        form.reset({
          products: [{ productId: "", quantity: 1 }],
          userId: "",
          branchId: "",
          reason: "",
          notes: "",
          status: "completed",
        });
      }
    }
  }, [open, form, editingWithdrawal]);

  useEffect(() => {
    if (selectedBranchId && !editingWithdrawal) {
      // Reset all product selections when branch changes, but only if not editing
      const currentProducts = form.getValues("products");
      const hasSelections = currentProducts.some(p => p.productId);
      if (hasSelections) {
        form.setValue(
          "products",
          currentProducts.map((p) => ({ ...p, productId: "" }))
        );
      }
    }
  }, [selectedBranchId, form, editingWithdrawal]);

  useEffect(() => {
    if (!open) return;
    const trigger = Object.values(productTriggerRefs.current).find(Boolean) ?? null;
    if (!trigger) return;
    const modalRoot = trigger.closest('[data-slot="dialog-content"], [role="dialog"]') as HTMLElement | null;
    setProductDropdownBoundary(modalRoot);
  }, [open, fields.length]);

  async function fetchData() {
    setIsLoadingData(true);
    try {
      const [usersData, branchesData] = await Promise.all([
        apiFetchJson<User[]>("/api/users"),
        apiFetchJson<Branch[]>("/api/branches"),
      ]);

      setUsers(Array.isArray(usersData) ? usersData : []);
      setBranches(
        Array.isArray(branchesData) ? branchesData.filter((b) => b.active) : [],
      );
    } catch (error) {
      logger.error("Error fetching form data:", error);
    } finally {
      setIsLoadingData(false);
    }
  }

  // Encontrar la versión de sucursal de un producto agrupado
  const getSelectedProductInfo = (index: number) => {
    const productId = form.watch(`products.${index}.productId`);
    if (!productId) return null;

    // Buscar en los resultados actuales
    for (const group of searchedGroupedProducts) {
      const found = group.branchProducts?.find((bp) => bp.id === productId);
      if (found) return found;
    }
    
    // Si no está en los resultados actuales (por ej. carga inicial de edición), 
    // en una implementación real necesitaríamos un fetch por ID o mantener un caché de productos seleccionados.
    // Por ahora, si no lo encuentra, devolvemos null pero el UI dirá "Cargando..." o similar.
    return null;
  };

  const addProduct = () => {
    append({ productId: "", quantity: 1 });
  };

  const removeProduct = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    }
  };

  async function handleFormSubmit(data: WithdrawalFormData) {
    const adjustedData = {
      ...data,
      products: data.products.map(product => ({
        ...product,
        quantity: (product.quantity ?? 0) < 1 ? 1 : product.quantity,
      })),
    };
    const success = await onSubmit(adjustedData);
    if (success) {
      onOpenChange(false);
    }
  }

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={editingWithdrawal ? "Editar Retiro de Producto" : "Registrar Retiro de Producto"}
      description={editingWithdrawal ? "Modifique los datos del retiro de material." : "Complete los datos para registrar la salida de material del inventario."}
      icon={<Package className="h-5 w-5" />}
      maxWidth="3xl"
      isSubmitting={isSubmitting}
      submitLabel={editingWithdrawal ? "Actualizar Retiro" : "Confirmar Retiro"}
      onCancel={() => onOpenChange(false)}
      formId="withdrawal-form"
    >
      <Form {...form}>
        <form
          id="withdrawal-form"
          onSubmit={form.handleSubmit(handleFormSubmit)}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="branchId"
              render={({ field }) => (
                <FormItem className="flex flex-col ">
                  <FormLabel>Sucursal de origen</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || ""}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full rounded-full">
                        <SelectValue placeholder="Seleccione sucursal" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {branches.map((branch) => (
                        <SelectItem key={branch.id} value={branch.id}>
                          {branch.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="userId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quién recibe</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full rounded-full">
                        <SelectValue placeholder="Seleccione quién recibe" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {users
                        .filter((u) => u.status === "active")
                        .map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.firstName} {user.lastName}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium text-foreground">Productos a Retirar</h3>
            
            {fields.map((field, index) => {
              const selectedProduct = getSelectedProductInfo(index);
              const productIdValue = form.watch(`products.${index}.productId`);
              
              return (
                <div key={field.id} className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Producto #{index + 1}</span>
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeProduct(index)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-full"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name={`products.${index}.productId`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Producto (Ficha Comercial)</FormLabel>
                          <Popover
                            open={productSearchOpen === index}
                            onOpenChange={(open) => setProductSearchOpen(open ? index : null)}
                          >
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  ref={(node) => {
                                    productTriggerRefs.current[index] = node;
                                  }}
                                  variant="outline"
                                  role="combobox"
                                  disabled={!selectedBranchId}
                                  className={cn(
                                    "w-full justify-between font-normal min-h-10 h-auto py-2 px-3 rounded-full",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  <span className="text-left line-clamp-2 leading-tight">
                                    {field.value
                                      ? (selectedProduct?.name || "Producto seleccionado")
                                      : selectedBranchId
                                        ? "Buscar ficha comercial..."
                                        : "Primero seleccione sucursal"}
                                  </span>
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent
                              className="w-[calc(100vw-2rem)] sm:w-[500px] max-h-[min(var(--radix-popover-content-available-height),24rem)] overflow-hidden p-0"
                              align="start"
                              side="bottom"
                              sideOffset={6}
                              avoidCollisions
                              collisionPadding={8}
                              collisionBoundary={productDropdownBoundary ?? undefined}
                              sticky="always"
                              onWheel={(event) => event.stopPropagation()}
                            >
                              <Command shouldFilter={false}>
                                <CommandInput 
                                  placeholder="Nombre, código, marca de la ficha..." 
                                  value={productSearchInput}
                                  onValueChange={setProductSearchInput}
                                />
                                <CommandList className="max-h-[calc(min(var(--radix-popover-content-available-height),24rem)-44px)] overflow-y-auto overscroll-contain touch-pan-y">
                                  {productsLoading && (
                                    <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                      Buscando en catálogo...
                                    </div>
                                  )}
                                  {!productsLoading && availableBranchProducts.length === 0 && (
                                    <CommandEmpty>No hay productos con stock en la sucursal seleccionada.</CommandEmpty>
                                  )}
                                  <CommandGroup>
                                    {availableBranchProducts.map(({ ficha, branchSpecific }) => {
                                      return (
                                        <CommandItem
                                          key={ficha.id}
                                          value={ficha.id}
                                          onSelect={() => {
                                            form.setValue(`products.${index}.productId`, branchSpecific.id);
                                            setProductSearchOpen(null);
                                          }}
                                          className="flex items-center justify-between py-3"
                                        >
                                          <div className="flex flex-col overflow-hidden max-w-[70%]">
                                            <span className="font-semibold truncate">
                                              {ficha.name}
                                            </span>
                                            <span className="text-xs text-muted-foreground truncate">
                                              {ficha.code} · {ficha.brand} {ficha.model}
                                            </span>
                                            <span className="text-[10px] text-primary">
                                              {ficha.category?.name}
                                            </span>
                                          </div>
                                          <div className="flex flex-col items-end gap-1">
                                            <span
                                              className={cn(
                                                "text-[10px] font-bold px-2 py-0.5 rounded-full",
                                                "bg-green-500/10 text-green-600 dark:text-green-400"
                                              )}
                                            >
                                              {`${branchSpecific.stock} en sucursal`}
                                            </span>
                                            <span className="text-[9px] text-muted-foreground">
                                              Stock Total: {ficha.totalStock}
                                            </span>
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
                      name={`products.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cantidad a retirar</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              className="rounded-full w-full"
                              value={field.value ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? undefined : parseInt(e.target.value);
                                field.onChange(val);
                              }}
                              onFocus={(e) => e.target.select()}
                            />
                          </FormControl>
                          {selectedProduct && (
                            <p className={cn(
                              "text-[10px] flex items-center gap-1 mt-1 font-medium",
                              selectedProduct.stock < form.watch(`products.${index}.quantity`)
                                ? "text-red-600"
                                : "text-green-600"
                            )}>
                              <AlertCircle className="h-3 w-3" /> 
                              {selectedProduct.stock < form.watch(`products.${index}.quantity`)
                                ? `Stock insuficiente en sucursal. Disponible: ${selectedProduct.stock}`
                                : `Stock disponible: ${selectedProduct.stock}`
                              }
                            </p>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              );
            })}
            
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addProduct}
                className="rounded-full border-dashed"
                disabled={!selectedBranchId}
              >
                <Plus className="h-4 w-4 mr-1" />
                Agregar otro ítem
              </Button>
            </div>
          </div>

          <FormField
            control={form.control}
            name="reason"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Motivo / Razón del Retiro</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ej: Instalación programada, Garantía, Devolución a proveedor..."
                    className="rounded-full w-full"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Observaciones adicionales (Opcional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Escriba aquí cualquier detalle relevante sobre este retiro..."
                    className="resize-none min-h-[100px] border-dashed"
                    {...field}
                    value={field.value || ""}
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






