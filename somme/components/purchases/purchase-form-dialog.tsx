"use client";

import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PurchaseSchema, type PurchaseInput } from "@/modules/purchases/application/validations/purchase";
import { apiFetchJson } from "@/lib/api-config";
import { Purchase, Supplier, Branch, Product, User } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
import { useProductSearch } from "@/hooks/use-product-search";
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
  CheckCircle2,
  AlertCircle,
  ShoppingCart,
  Plus,
  Trash2,
  ChevronsUpDown,
  Check,
  UserRound,
  Package,
  ClipboardList,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format-utils";
import { format } from "date-fns";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";

interface PurchaseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchase?: Purchase | null;
  onSuccess: () => void;
}

interface PurchaseItemForm {
  productId: string | null;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
  isManual?: boolean;
}

interface PurchaseFormData {
  supplierId: string | null;
  supplierName: string;
  isSupplierManual: boolean;
  branchId: string;
  phone: string;
  items: PurchaseItemForm[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  notes: string;
  date: Date;
}

export function PurchaseFormDialog({
  open,
  onOpenChange,
  purchase,
  onSuccess,
}: PurchaseFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [supplierSearchOpen, setSupplierSearchOpen] = useState(false);
  const [supplierPhone, setSupplierPhone] = useState("");
  const [productSearchOpen, setProductSearchOpen] = useState<{
    [key: number]: boolean;
  }>({});

  const resolveMainBranch = (branchList: Branch[]) => {
    if (!Array.isArray(branchList) || branchList.length === 0) return null;

    const byName = branchList.find((branch) =>
      branch.name.toLowerCase().includes("principal")
    );
    if (byName) return byName;

    const byType = branchList.find((branch) => {
      const normalizedType = (branch.type || "").toLowerCase();
      return normalizedType.includes("almacen") || normalizedType.includes("warehouse");
    });
    if (byType) return byType;

    return branchList[0];
  };

  const form = useForm<PurchaseInput>({
    resolver: zodResolver(PurchaseSchema),
    defaultValues: {
      date: new Date(),
      supplierId: "",
      buyerUserId: user?.id || "",
      branchId: "",
      items: [],
      subtotal: 0,
      tax: 0,
      total: 0,
      paymentMethod: "efectivo",
      notes: "",
      status: "borrador",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // Watch para cálculos automáticos
  const watchedItems = useWatch({
    control: form.control,
    name: "items",
  });

  const watchedBranchId = useWatch({
    control: form.control,
    name: "branchId",
  });

  const watchedSupplierId = useWatch({
    control: form.control,
    name: "supplierId",
  });

  // Hook de búsqueda de productos con modo agrupado
  const {
    searchQuery: productSearchQuery,
    setSearchQuery: setProductSearchQuery,
    products: availableFichas,
    isLoading: productsLoading,
  } = useProductSearch({
    supplierId: watchedSupplierId || undefined,
    grouped: true,
    limit: 50,
    enabled: open && !!watchedBranchId && !!watchedSupplierId,
  });

  // Calcular totales automáticamente (sin IVA)
  const calculatedValues = useMemo(() => {
    const subtotal = watchedItems.reduce(
      (sum, item) => sum + (item.subtotal || 0),
      0
    );
    const total = subtotal; // Sin IVA, el total es igual al subtotal

    return { subtotal, total };
  }, [watchedItems]);

  // Actualizar totales en el formulario
  useEffect(() => {
    form.setValue("subtotal", calculatedValues.subtotal);
    form.setValue("tax", 0); // Siempre 0 sin IVA
    form.setValue("total", calculatedValues.total);
  }, [calculatedValues, form]);

  // Cargar datos iniciales (solo proveedores y sucursales)
  useEffect(() => {
    if (open) {
      Promise.all([
        apiFetchJson<Supplier[]>("/api/suppliers"),
        apiFetchJson<Branch[]>("/api/branches"),
      ])
        .then(([suppliersData, branchesData]) => {
          const nextSuppliers = Array.isArray(suppliersData) ? suppliersData : [];
          const nextBranches = Array.isArray(branchesData) ? branchesData : [];

          setSuppliers(nextSuppliers);
          setBranches(nextBranches);

          const mainBranch = resolveMainBranch(nextBranches);
          if (mainBranch) {
            form.setValue("branchId", mainBranch.id, {
              shouldValidate: true,
              shouldDirty: false,
            });
          }
        })
        .catch((error) => {
          toast.error("Error al cargar datos necesarios");
        });
    }
  }, [open, form]);



  // Resetear formulario al abrir/cerrar o cambiar compra
  useEffect(() => {
    if (open && purchase) {
      form.reset({
        date: new Date(), // Siempre fecha actual
        supplierId: purchase.supplierId,
        buyerUserId: purchase.buyerUserId,
        branchId: purchase.branchId,
        items: purchase.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal || item.quantity * item.price,
        })),
        subtotal: purchase.subtotal,
        tax: purchase.tax,
        total: purchase.total,
        paymentMethod: purchase.paymentMethod as "efectivo" | "transferencia" | "qr",
        notes: purchase.notes || "",
        status: "finalizado",
      });
      const supplier = suppliers.find((s) => s.id === purchase.supplierId);
      if (supplier) setSupplierPhone(supplier.phone || "");
    } else if (open && !purchase) {
      const mainBranch = resolveMainBranch(branches);
      form.reset({
        date: new Date(), // Siempre fecha actual
        supplierId: "",
        buyerUserId: user?.id || "",
        branchId: mainBranch?.id || "",
        items: [
          {
            productId: "",
            quantity: 1,
            price: 0,
            subtotal: 0,
          },
        ], // Un producto vacío por defecto
        subtotal: 0,
        tax: 0,
        total: 0,
        paymentMethod: "efectivo",
        notes: "",
        status: "finalizado",
      });
      setSupplierPhone("");
    }
  }, [purchase?.id, open, user?.id, suppliers.length, branches]);

  const onSubmit = async (data: PurchaseInput) => {
    try {
      setIsSubmitting(true);

      // Validar que haya al menos un item
      if (!data.items || data.items.length === 0) {
        toast.error("Debes agregar al menos un producto a la compra");
        return;
      }

      // Validar que todos los items tengan productos válidos
      const invalidItems = data.items.filter((item) => !item.productId);
      if (invalidItems.length > 0) {
        toast.error(
          "Todos los productos deben ser seleccionados de la base de datos"
        );
        return;
      }

      // Preparar datos de los items
      const items = data.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
      }));

      const purchaseData: PurchaseInput = {
        date:
          typeof data.date === "string"
            ? data.date
            : format(data.date, "yyyy-MM-dd'T'HH:mm:ss"),
        supplierId: data.supplierId,
        buyerUserId: data.buyerUserId,
        branchId: data.branchId,
        items: items,
        subtotal: data.subtotal,
        tax: 0, // Siempre 0 sin IVA
        total: data.total,
        paymentMethod: data.paymentMethod,
        notes: data.notes || null,
        status: (purchase?.status || data.status || "borrador") as PurchaseInput["status"],
      };

      // Sending purchase data

      const url = purchase ? `/api/purchases/${purchase.id}` : "/api/purchases";
      const method = purchase ? "PUT" : "POST";

      await apiFetchJson<Purchase>(url, {
        method,
        body: JSON.stringify(purchaseData),
      });

      toast.success(
        purchase
          ? "Compra actualizada correctamente"
          : "Compra registrada correctamente",
        {
          description: `Total: ${formatCurrency(purchaseData.total)}`,
          icon: <CheckCircle2 className="h-5 w-5" />,
        }
      );

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";

      toast.error("Error al guardar compra", {
        description: errorMessage,
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

const handleProductSelect = (index: number, ficha: Product) => {
    const branchId = form.getValues("branchId");
    
    // Buscar la versión de este producto en la sucursal seleccionada
    const branchProduct = ficha.branchProducts?.find((bp) => bp.branchId === branchId);

    if (!branchProduct) {
      toast.error(`Aviso: "${ficha.name}" no está registrado en esta sucursal.`, {
        description: "Deberás registrarlo primero en Inventario o elegir otro."
      });
      return;
    }

    form.setValue(`items.${index}.productId`, branchProduct.id);
    form.setValue(`items.${index}.productName`, branchProduct.name);
    form.setValue(`items.${index}.price`, branchProduct.purchasePrice || 0);
    form.setValue(`items.${index}.quantity`, 1);
    form.setValue(`items.${index}.subtotal`, branchProduct.purchasePrice || 0);
    setProductSearchOpen((prev) => ({ ...prev, [index]: false }));
  };

  const handleQuantityChange = (index: number, quantity: number) => {
    const price = form.getValues(`items.${index}.price`);
    form.setValue(`items.${index}.quantity`, quantity);
    form.setValue(`items.${index}.subtotal`, quantity * price);
  };

  const handlePriceChange = (index: number, price: number) => {
    const quantity = form.getValues(`items.${index}.quantity`);
    form.setValue(`items.${index}.price`, price);
    form.setValue(`items.${index}.subtotal`, quantity * price);
  };

  const addNewItem = () => {
    append({
      productId: "",
      quantity: 1,
      price: 0,
      subtotal: 0,
    });
  };

  const removeItem = (index: number) => {
    remove(index);
  };

  const isEditMode = Boolean(purchase);

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      dataModal="purchase-form"
      closeOnClickOutside={false}
      closeOnEscape={false}
      title={isEditMode ? "Editar Compra" : "Nueva Compra"}
      description={
        isEditMode
          ? "Modifica la información de la compra"
          : "Registra una nueva adquisición de productos"
      }
      icon={<ShoppingCart className="h-5 w-5" />}
      maxWidth="5xl"
      headerColor="primary"
      formId="purchase-form"
      onSubmit={form.handleSubmit(onSubmit)}
      onCancel={() => onOpenChange(false)}
      submitLabel={isSubmitting ? "Guardando..." : isEditMode ? "Actualizar" : "Registrar"}
      cancelLabel="Cancelar"
      isSubmitting={isSubmitting}
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          disabled: isSubmitting,
          className:
            "min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first",
        },
        {
          label: isSubmitting ? "Guardando..." : isEditMode ? "Actualizar" : "Registrar",
          onClick: form.handleSubmit(onSubmit),
          disabled: isSubmitting || fields.length === 0,
          loading: isSubmitting,
          type: "submit",
          form: "purchase-form",
          className:
            "min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto gap-2",
        },
      ]}
    >
      <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 sm:space-y-5">
        <Form {...form}>
          <form
            id="purchase-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 sm:space-y-5"
          >
            <fieldset
              disabled={isSubmitting}
              className={cn(
                "space-y-4 sm:space-y-5",
                isSubmitting && "pointer-events-none opacity-60",
              )}
            >
            {/* Información General */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b">
                <Package className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Información General
                </h3>
              </div>
              <div className="space-y-4">
                {/* Primera fila: Proveedor | Teléfono */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Proveedor */}
                  <FormField
                    control={form.control}
                    name="supplierId"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Proveedor *</FormLabel>
                        <Popover
                          open={supplierSearchOpen}
                          onOpenChange={setSupplierSearchOpen}
                        >
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                  "w-full justify-between rounded-full h-10",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value
                                  ? suppliers.find(
                                    (s) => s.id === field.value
                                  )?.name || field.value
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
                                      onSelect={(currentValue) => {
                                        form.setValue(
                                          "supplierId",
                                          currentValue
                                        );
                                        setSupplierPhone(
                                          supplier.phone || ""
                                        );
                                        setSupplierSearchOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          field.value === supplier.id
                                            ? "opacity-100"
                                            : "opacity-0"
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

                  {/* Teléfono del proveedor (solo lectura) */}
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

                {/* Segunda fila: Sucursal | Método de pago */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Sucursal fija (almacén principal) */}
                  <FormItem>
                    <FormLabel>Sucursal *</FormLabel>
                    <FormControl>
                      <Input
                        value={
                          branches.find((branch) => branch.id === watchedBranchId)?.name ||
                          "Almacén Principal"
                        }
                        readOnly
                        className="rounded-full"
                      />
                    </FormControl>
                  </FormItem>

                  {/* Método de pago */}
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
                            <SelectItem value="transferencia">
                              Transferencia
                            </SelectItem>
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

            {/* Productos */}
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
                  <div
                    key={field.id}
                    className="border rounded-lg p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {/* Producto */}
                      <FormField
                        control={form.control}
                        name={`items.${index}.productId`}
                        render={({ field }) => (
                          <FormItem className="sm:col-span-2 lg:col-span-2">
                            <FormLabel className="text-xs">
                              Producto *
                            </FormLabel>
                            <Popover
                              open={productSearchOpen[index]}
                              onOpenChange={(open) =>
                                setProductSearchOpen((prev) => ({
                                  ...prev,
                                  [index]: open,
                                }))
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
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    <span className="truncate">
                                      {field.value
                                        ? watchedItems[index]?.productName || "Producto seleccionado"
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
                                    
                                    {!productsLoading && availableFichas.length === 0 && (
                                      <CommandEmpty>
                                        No se encontraron fichas comerciales.
                                      </CommandEmpty>
                                    )}
                                    
                                    <CommandGroup>
{availableFichas.map((ficha: Product) => {
                                        const bp = ficha.branchProducts?.find((bp) => bp.branchId === watchedBranchId);
                                        const selectedProductIds = watchedItems
                                          .map((item, itemIndex) => (itemIndex === index ? null : item?.productId))
                                          .filter(Boolean);

                                        if (bp?.id && selectedProductIds.includes(bp.id)) {
                                          return null;
                                        }
                                        
                                        return (
                                          <CommandItem
                                            key={ficha.id}
                                            value={ficha.id}
                                            onSelect={() => handleProductSelect(index, ficha)}
                                            className="py-3 px-4"
                                          >
                                            <div className="flex items-center w-full gap-3">
                                              <div className={cn(
                                                "flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary shrink-0",
                                                field.value === bp?.id && "bg-primary text-primary-foreground"
                                              )}>
                                                {field.value === bp?.id ? <Check className="h-4 w-4" /> : <Package className="h-4 w-4" />}
                                              </div>
                                              
                                              <div className="flex flex-col flex-1 overflow-hidden">
                                                <span className="font-semibold truncate leading-tight">
                                                  {ficha.name}
                                                </span>
                                                <span className="text-xs text-muted-foreground truncate">
                                                  {ficha.code} · {ficha.brand} {ficha.model}
                                                </span>
                                              </div>

                                              <div className="flex flex-col items-end shrink-0 gap-1">
                                                <span className={cn(
                                                  "text-[10px] font-bold px-2 py-0.5 rounded-full",
                                                  bp 
                                                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                                )}>
                                                  {bp ? `Stock: ${bp.stock}` : "No reg. en sucursal"}
                                                </span>
                                                <span className="text-[10px] font-medium text-primary">
                                                  P. Compra: {formatCurrency(bp?.purchasePrice || 0)}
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

                      {/* Cantidad */}
                      <FormField
                        control={form.control}
                        name={`items.${index}.quantity`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">
                              Cantidad *
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                {...field}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value) || 0;
                                  field.onChange(value);
                                  handleQuantityChange(index, value);
                                }}
                                className="rounded-full h-9"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Precio */}
                      <FormField
                        control={form.control}
                        name={`items.${index}.price`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">
                              Precio *
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                {...field}
                                onChange={(e) => {
                                  const value =
                                    parseFloat(e.target.value) || 0;
                                  field.onChange(value);
                                  handlePriceChange(index, value);
                                }}
                                className="rounded-full h-9"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Subtotal y Eliminar */}
                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <FormLabel className="text-xs">Subtotal</FormLabel>
                          <div className="h-9 px-3 rounded-full border bg-muted/50 flex items-center text-sm font-medium">
                            {formatCurrency(
                              form.getValues(`items.${index}.subtotal`) || 0
                            )}
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => removeItem(index)}
                          variant="outline"
                          size="sm"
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
                    <p className="text-muted-foreground">
                      No hay productos agregados
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Haz clic en "Agregar Producto" para comenzar
                    </p>
                  </div>
                )}

                {/* Botón Agregar Producto - Centrado debajo de los productos */}
                <div className="flex justify-center pt-4">
                  <Button
                    type="button"
                    onClick={addNewItem}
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

            {/* Resumen y Notas */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Resumen */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <ClipboardList className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Resumen
                  </h3>
                </div>
                <div className="space-y-3 bg-muted/30 rounded-lg p-4">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span className="font-medium">
                      {formatCurrency(calculatedValues.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                    <span>Total:</span>
                    <span className="text-primary">
                      {formatCurrency(calculatedValues.total)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notas */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <ClipboardList className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Notas
                  </h3>
                </div>
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          placeholder="Notas adicionales sobre la compra..."
                          className="resize-none rounded-lg"
                          rows={4}
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
            </fieldset>
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
