"use client";
import { ProductPriceChoices } from "@/components/inventory/product-price-choices";

import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetchJson } from "@/lib/api-config";
import { Quotation, Client, Branch, Product, User } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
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
import { Label } from "@/components/ui/label";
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
  FileText,
  Plus,
  Trash2,
  ChevronsUpDown,
  Check,
  UserRound,
  Package,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency, parseLocalDate } from "@/lib/format-utils";
import { Calendar } from "@/components/ui/calendar";

interface QuotationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: Quotation | null;
  initialData?: QuotationDraftData | null;
  onSuccess: (quotation?: Quotation) => void;
}

interface QuotationDraftItem {
  productId?: string | null;
  productCatalogId?: string | null;
  productName: string;
  quantity: number;
  price: number;
  subtotal?: number;
}

interface QuotationDraftData {
  clientName?: string | null;
  clientPhone?: string | null;
  branchId?: string | null;
  items: QuotationDraftItem[];
  shippingCost?: number;
  installationCost?: number;
  installationDetail?: string | null;
  notes?: string | null;
}

interface QuotationItemForm {
  productId: string | null;
  productCatalogId?: string | null;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
  isManual?: boolean;
}

interface QuotationFormData {
  clientId: string | null;
  clientName: string;
  isClientManual: boolean;
  branchId: string;
  phone: string;
  items: QuotationItemForm[];
  discount: number;
  shippingCost: number;
  installationCost: number;
  iva: number;
  installationDetail: string;
  validUntil: Date;
  notes: string;
}

export function QuotationFormDialog({
  open,
  onOpenChange,
  quotation,
  initialData,
  onSuccess,
}: QuotationFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clientOpen, setClientOpen] = useState(false);
  const [productOpen, setProductOpen] = useState<Record<number, boolean>>({});
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const { user: currentUser } = useAuth();

  const QuotationFormSchema = z.object({
    clientId: z.string().optional(),
    clientName: z.string().optional(),
    isClientManual: z.boolean().default(false),
    branchId: z.string().optional(),
    phone: z.string().optional(),
    items: z
      .array(
        z.object({
          productId: z.string().optional(),
          productCatalogId: z.string().optional(),
          productName: z.string().min(1, "El producto es requerido"),
          quantity: z.number().int().positive("La cantidad debe ser positiva"),
          price: z.number().min(0, "El precio debe ser positivo"),
          subtotal: z.number(),
          isManual: z.boolean().optional(),
        }),
      )
      .min(1, "Debe agregar al menos un producto"),
    discount: z.number().min(0).default(0),
    shippingCost: z.number().min(0).default(0),
    installationCost: z.number().min(0).default(0),
    iva: z.number().min(0).max(100).default(0),
    installationDetail: z.string().optional(),
    validUntil: z.date(),
    notes: z.string().optional(),
  });

  const form = useForm<QuotationFormData>({
    resolver: zodResolver(QuotationFormSchema),
    defaultValues: {
      clientId: "",
      clientName: "",
      isClientManual: false,
      branchId: "",
      phone: "",
      items: [
        {
          productId: "",
          productCatalogId: "",
          productName: "",
          quantity: 1,
          price: 0,
          subtotal: 0,
          isManual: false,
        },
      ],
      discount: 0,
      shippingCost: 0,
      installationCost: 0,
      iva: 0,
      installationDetail: "",
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      notes: "",
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "items",
  });

  useEffect(() => {
    if (open) {
      fetchClients();
      fetchBranches();
    }
  }, [open]);

  const isAdmin =
    currentUser?.role?.toLowerCase() === "admin" ||
    currentUser?.role?.toLowerCase() === "administrador";

  useEffect(() => {
    if (!isAdmin && currentUser?.branchId && currentUser.branchId !== "none") {
      form.setValue("branchId", currentUser.branchId);
    }
  }, [currentUser, isAdmin, form]);

  useEffect(() => {
    if (quotation && open) {
      form.reset({
        clientId: quotation.clientId || "",
        clientName: quotation.clientName || "",
        isClientManual: !quotation.clientId,
        branchId:
          quotation.branchId || currentUser?.branchId || "",
        phone: quotation.clientPhone || "",
        items: quotation.items.map((item) => ({
          productId: item.productId || "",
          productName: item.productName || item.product?.name || "",
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal || item.quantity * item.price,
          isManual: !item.productId,
        })),
        discount: quotation.discount,
        shippingCost: quotation.shippingCost || 0,
        installationCost: quotation.installationCost || 0,
        iva: quotation.iva || 0,
        installationDetail: quotation.installationDetail || "",
        validUntil: parseLocalDate(quotation.validUntil),
        notes: quotation.notes || "",
      });
    } else if (!quotation && initialData && open) {
      form.reset({
        clientId: "",
        clientName: initialData.clientName || "",
        isClientManual: Boolean(initialData.clientName),
        branchId: initialData.branchId || "",
        phone: initialData.clientPhone || "",
        items:
          initialData.items.length > 0
            ? initialData.items.map((item) => ({
                productId: item.productId || "",
                productCatalogId: item.productCatalogId || "",
                productName: item.productName,
                quantity: item.quantity,
                price: item.price,
                subtotal: item.subtotal || item.quantity * item.price,
                isManual: !item.productId,
              }))
            : [
                {
                  productId: "",
                  productCatalogId: "",
                  productName: "",
                  quantity: 1,
                  price: 0,
                  subtotal: 0,
                  isManual: false,
                },
              ],
        discount: 0,
        shippingCost: initialData.shippingCost || 0,
        installationCost: initialData.installationCost || 0,
        iva: 0,
        installationDetail: initialData.installationDetail || "",
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        notes: initialData.notes || "",
      });
    } else if (!quotation && open) {
      form.reset({
        clientId: "",
        clientName: "",
        isClientManual: false,
        branchId: "",
        phone: "",
        items: [
          {
            productId: "",
            productCatalogId: "",
            productName: "",
            quantity: 1,
            price: 0,
            subtotal: 0,
            isManual: false,
          },
        ],
        discount: 0,
        shippingCost: 0,
        installationCost: 0,
        iva: 0,
        installationDetail: "",
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        notes: "",
      });
    }
  }, [currentUser, form, initialData, open, quotation]);

  async function fetchClients() {
    const data = await apiFetchJson<Client[]>("/api/clients");
    setClients(Array.isArray(data) ? data : []);
  }

  async function fetchBranches() {
    const data = await apiFetchJson<Branch[]>("/api/branches");
    setBranches(Array.isArray(data) ? data : []);
  }

  async function fetchProducts(branchId?: string) {
    try {
      const query = new URLSearchParams({
        limit: "1000",
        grouped: "false",
      });

      if (branchId && branchId !== "none" && branchId !== "all") {
        query.set("branchId", branchId);
      }

      const response = await apiFetchJson<{
        data: Product[];
        pagination: { total: number };
      }>(`/api/products?${query.toString()}`);
      const data = Array.isArray(response) ? response : response.data || [];
      setProducts(Array.isArray(data) ? data : []);
    } catch {
      setProducts([]);
    }
  }

  const selectedBranchId = form.watch("branchId");
  const filteredProducts = useMemo(() => {
    if (isAdmin) {
      if (!selectedBranchId || selectedBranchId === "none") {
        return [];
      }

      return products.filter((product) => product.branchId === selectedBranchId);
    }

    const userBranchId = currentUser?.branchId;

    if (!userBranchId || userBranchId === "none") {
      return [];
    }

    return products.filter((product) => product.branchId === userBranchId);
  }, [products, selectedBranchId, isAdmin, currentUser]);

  useEffect(() => {
    if (!open) return;

    if (isAdmin) {
      if (selectedBranchId && selectedBranchId !== "none") {
        fetchProducts(selectedBranchId);
      } else {
      setProducts([]);
    }

      return;
    }

    const userBranchId = currentUser?.branchId;

    if (userBranchId && userBranchId !== "none") {
      fetchProducts(userBranchId);
    } else {
      setProducts([]);
    }
  }, [open, isAdmin, selectedBranchId, currentUser]);

  useEffect(() => {
    if (!open || filteredProducts.length === 0) return;

    const currentItems = form.getValues("items");

    currentItems.forEach((item, index) => {
      if (item.productId || !item.productCatalogId) return;

      const matchedProduct = filteredProducts.find(
        (product) => product.catalogProductId === item.productCatalogId,
      );

      if (!matchedProduct) return;

      form.setValue(`items.${index}.productId`, matchedProduct.id, {
        shouldDirty: false,
      });
      form.setValue(`items.${index}.productName`, matchedProduct.name, {
        shouldDirty: false,
      });
      form.setValue(`items.${index}.price`, matchedProduct.salePrice, {
        shouldDirty: false,
      });
      form.setValue(
        `items.${index}.subtotal`,
        (currentItems[index]?.quantity || 1) * matchedProduct.salePrice,
        { shouldDirty: false },
      );
      form.setValue(`items.${index}.isManual`, false, {
        shouldDirty: false,
      });
    });
  }, [filteredProducts, form, open]);

  const watchItems = useWatch({ control: form.control, name: "items" }) || [];
  const selectedProductIds = useMemo(
    () =>
      watchItems
        .map((item) => item.productId)
        .filter((productId): productId is string => Boolean(productId)),
    [watchItems],
  );
  const watchDiscount =
    useWatch({ control: form.control, name: "discount" }) || 0;
  const watchShippingCost =
    useWatch({ control: form.control, name: "shippingCost" }) || 0;
  const watchInstallationCost =
    useWatch({ control: form.control, name: "installationCost" }) || 0;
  const watchIva = useWatch({ control: form.control, name: "iva" }) ?? 0;

  useEffect(() => {
    watchItems.forEach((item, index) => {
      const subtotal = item.quantity * item.price;
      if (form.getValues(`items.${index}.subtotal`) !== subtotal) {
        form.setValue(`items.${index}.subtotal`, subtotal, {
          shouldValidate: false,
        });
      }
    });
  }, [watchItems, form]);

  const subtotal = useMemo(() => {
    const total = watchItems.reduce((sum, item) => {
      const itemSubtotal = (item.quantity || 0) * (item.price || 0);
      return sum + itemSubtotal;
    }, 0);
    return total;
  }, [watchItems]);

  const tax = useMemo(() => {
    const base = subtotal + (watchShippingCost || 0) + (watchInstallationCost || 0);
    return base * ((watchIva ?? 0) / 100);
  }, [subtotal, watchInstallationCost, watchShippingCost, watchIva]);

  const total = useMemo(() => {
    const base = subtotal + (watchShippingCost || 0) + (watchInstallationCost || 0);
    return base + tax - (watchDiscount || 0);
  }, [subtotal, watchInstallationCost, watchShippingCost, tax, watchDiscount]);

  function handleClientSelect(client: Client | null) {
    if (client) {
      form.setValue("clientId", client.id);
      form.setValue("clientName", `${client.firstName} ${client.lastName}`);
      form.setValue("isClientManual", false);
      form.setValue("phone", client.phone || "");
      setSelectedClient(client);
    } else {
      form.setValue("clientId", "");
      form.setValue("isClientManual", true);
      setSelectedClient(null);
    }
    setClientOpen(false);
  }

  function handleClientManualInput(value: string) {
    form.setValue("clientName", value);
    form.setValue("isClientManual", true);
    form.setValue("clientId", "");
    setSelectedClient(null);
  }

  function handleProductSelect(index: number, product: Product | null) {
    if (product) {
      form.setValue(`items.${index}.productId`, product.id, {
        shouldDirty: true,
      });
      form.setValue(`items.${index}.productCatalogId`, product.catalogProductId || "", {
        shouldDirty: true,
      });
      form.setValue(`items.${index}.productName`, product.name, {
        shouldDirty: true,
      });
      form.setValue(`items.${index}.price`, product.salePrice, {
        shouldDirty: true,
      });
      form.setValue(`items.${index}.isManual`, false);
      const quantity = form.getValues(`items.${index}.quantity`);
      form.setValue(`items.${index}.subtotal`, quantity * product.salePrice, {
        shouldDirty: true,
      });
    } else {
      form.setValue(`items.${index}.productId`, "");
      form.setValue(`items.${index}.productCatalogId`, "");
      form.setValue(`items.${index}.isManual`, true);
    }
    setProductOpen((prev) => ({ ...prev, [index]: false }));
  }

  function handleProductManualInput(index: number, value: string) {
    form.setValue(`items.${index}.productName`, value);
    form.setValue(`items.${index}.isManual`, true);
    form.setValue(`items.${index}.productId`, "");
    form.setValue(`items.${index}.productCatalogId`, "");
  }

  function handleAddItem() {
    append({
          productId: "",
          productCatalogId: "",
          productName: "",
          quantity: 1,
          price: 0,
          subtotal: 0,
          isManual: false,
        });
  }

  function handleRemoveItem(index: number) {
    if (fields.length > 1) {
      remove(index);
    } else {
      toast.error("Debe tener al menos un producto");
    }
  }

  async function onSubmit(data: QuotationFormData) {
    try {
      setIsSubmitting(true);

      if (!currentUser) {
        toast.error(
          "No se encontró el usuario actual. Por favor, inicia sesión nuevamente.",
        );
        return;
      }

      if (
        !currentUser.id ||
        typeof currentUser.id !== "string" ||
        currentUser.id.trim() === ""
      ) {
        toast.error(
          "Error: El usuario actual no tiene un ID válido. Por favor, cierra sesión e inicia sesión nuevamente.",
        );
        return;
      }

      let finalBranchId = data.branchId;

      if (isAdmin) {
        if (!finalBranchId) {
          toast.error("Debes seleccionar una sucursal");
          return;
        }
      } else {
        finalBranchId = currentUser?.branchId ?? "";
        if (!finalBranchId || finalBranchId === "none") {
          toast.error(
            "No tienes una sucursal asignada. Contacta al administrador.",
          );
          return;
        }
      }

      const items = data.items.map((item) => {
        if (item.isManual && !item.productId) {
          return {
            productId: null,
            productName: item.productName,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          };
        }

        return {
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal,
        };
      });

      let clientId = data.clientId;
      let clientName = undefined;
      let clientPhone = undefined;

      if (!clientId && !data.isClientManual) {
        clientId = null;
        clientName = "Cliente no registrado";
        clientPhone = data.phone || undefined;
      } else if (data.isClientManual && !clientId) {
        clientId = null;
        clientName = data.clientName || "Cliente no registrado";
        clientPhone = data.phone;
      }

      const quotationData = {
        date: quotation
          ? quotation.date instanceof Date
            ? quotation.date.toISOString()
            : quotation.date
          : new Date().toISOString(),
        clientId: clientId || null,
        clientName: clientName,
        clientPhone: clientPhone,
        sellerUserId: quotation ? quotation.sellerUserId : currentUser.id,
        items: items,
        subtotal: subtotal,
        tax: tax,
        discount: data.discount,
        shippingCost: data.shippingCost || 0,
        installationCost: data.installationCost || 0,
        iva: data.iva ?? 0,
        installationDetail: data.installationDetail || null,
        notes: data.notes || null,
        total: total,
        validUntil: (() => {
          // Serialize the date as Bolivia midnight (UTC-4) to avoid UTC shift
          const d = data.validUntil
          const yyyy = d.getFullYear()
          const mm = String(d.getMonth() + 1).padStart(2, "0")
          const dd = String(d.getDate()).padStart(2, "0")
          return new Date(`${yyyy}-${mm}-${dd}T12:00:00-04:00`).toISOString()
        })(),
        status: quotation ? quotation.status : "activa",
        branchId: finalBranchId,
      };

      const url = quotation
        ? `/api/quotations/${quotation.id}`
        : "/api/quotations";
      const method = quotation ? "PUT" : "POST";

      const savedQuotation = await apiFetchJson<Quotation>(url, {
        method,
        body: JSON.stringify(quotationData),
      });

      toast.success(
        quotation
          ? "Cotización actualizada correctamente"
          : "Cotización creada correctamente",
        {
          description: `Cliente: ${data.clientName}`,
          icon: <CheckCircle2 className="h-5 w-5" />,
        },
      );

      onSuccess(savedQuotation);
      onOpenChange(false);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";
      if (
        errorMessage.includes("Seller user with ID") &&
        errorMessage.includes("not found")
      ) {
        toast.error(
          "Tu sesión ha expirado o el usuario no es válido. Redirigiendo al login...",
          {
            duration: 4000,
          },
        );
        setTimeout(() => {
          if (typeof window !== "undefined") {
            localStorage.removeItem("currentUser");
            window.location.reload();
          }
        }, 2000);
        return;
      }

      toast.error("Error al guardar cotización", {
        description: errorMessage,
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={quotation ? "Editar Cotización" : "Nueva Cotización"}
      description={
        quotation
          ? "Modifica la información de la cotización"
          : "Completa los datos para crear una nueva cotización"
      }
      icon={<FileText className="h-5 w-5" />}
      maxWidth="6xl"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          disabled: isSubmitting,
          className: "min-w-[120px] rounded-full w-full sm:w-auto",
          variant: "outline",
        },
        {
          label: isSubmitting
            ? "Guardando..."
            : quotation
              ? "Actualizar"
              : "Agregar",
          onClick: () => {
            const form_element = document.getElementById("quotation-form");
            if (form_element instanceof HTMLFormElement) {
              form_element.dispatchEvent(
                new Event("submit", { cancelable: true, bubbles: true }),
              );
            }
          },
          disabled: isSubmitting,
          className:
            "min-w-[120px] bg-green-600 hover:bg-green-700 text-white rounded-full w-full sm:w-auto",
        },
      ]}
    >
      <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 sm:space-y-5">
        <Form {...form}>
          <form
            id="quotation-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 sm:space-y-5"
          >
            {/* Información del Cliente */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b">
                <UserRound className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Información del Cliente
                </h3>
              </div>

              <FormField
                control={form.control}
                name="clientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Cliente{" "}
                      <span className="text-muted-foreground text-xs font-normal">
                        (Opcional - Se usará "Cliente no registrado" si no se
                        especifica)
                      </span>
                    </FormLabel>
                    <Popover open={clientOpen} onOpenChange={setClientOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between rounded-full",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            {field.value ||
                              "Selecciona o escribe el nombre del cliente..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-[min(420px,calc(100vw-40px))] p-0 z-10000 pointer-events-auto"
                        align="start"
                      >
                        <Command>
                          <CommandInput
                            placeholder="Buscar cliente..."
                            value={field.value}
                            onValueChange={(value) => {
                              field.onChange(value);
                              handleClientManualInput(value);
                            }}
                          />
                          <CommandList>
                            <CommandEmpty>
                              <div className="py-2 text-center text-sm">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  className="w-full"
                                  onClick={() => {
                                    handleClientManualInput(field.value);
                                    setClientOpen(false);
                                  }}
                                >
                                  Usar "{field.value}" como cliente manual
                                </Button>
                              </div>
                            </CommandEmpty>
                            <CommandGroup>
                              {clients.map((client) => (
                                <CommandItem
                                  key={client.id}
                                  value={`${client.firstName} ${client.lastName}`}
                                  onSelect={() => handleClientSelect(client)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedClient?.id === client.id
                                        ? "opacity-100"
                                        : "opacity-0",
                                    )}
                                  />
                                  {client.firstName} {client.lastName}
                                  {client.phone && (
                                    <span className="ml-2 text-xs text-muted-foreground">
                                      - {client.phone}
                                    </span>
                                  )}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Campo de sucursal - Solo para administradores */}
                {isAdmin ? (
                  <FormField
                    control={form.control}
                    name="branchId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Sucursal <span className="text-red-500">*</span>
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="rounded-full w-full">
                              <SelectValue placeholder="Selecciona una sucursal" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {branches
                              .filter((b) => b.active)
                              .map((branch) => (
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
                ) : (
                  /* Información de sucursal para usuarios no administradores */
                  currentUser?.branchId &&
                  currentUser.branchId !== "none" && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">
                        Sucursal Asignada
                      </Label>
                      <div className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm text-foreground">
                        {(() => {
                          const userBranch = branches.find(
                            (b) => b.id === currentUser.branchId,
                          );
                          return userBranch
                            ? userBranch.name
                            : "Cargando sucursal...";
                        })()}
                      </div>
                    </div>
                  )
                )}

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teléfono</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Número de contacto"
                          className="rounded-full"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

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
                                  handleProductManualInput(index, value);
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
                                        handleProductManualInput(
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
                                          handleProductSelect(index, product)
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
                          onClick={() => handleRemoveItem(index)}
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
                  onClick={handleAddItem}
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

            {/* Resumen y Vigencia */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b">
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Resumen y Vigencia
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border bg-muted/30 p-4 space-y-3 text-sm font-medium">
                  <div className="flex items-center justify-between">
                    <span>Subtotal Productos</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  {watchShippingCost > 0 && (
                    <div className="flex items-center justify-between">
                      <span>Costo de Envío</span>
                      <span>{formatCurrency(watchShippingCost || 0)}</span>
                    </div>
                  )}
                  {watchInstallationCost > 0 && (
                    <div className="flex items-center justify-between">
                      <span>Costo de Instalación</span>
                      <span>{formatCurrency(watchInstallationCost || 0)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span>Subtotal</span>
                    <span>
                      {formatCurrency(
                        subtotal +
                          (watchShippingCost || 0) +
                          (watchInstallationCost || 0),
                      )}
                    </span>
                  </div>
                  {watchIva > 0 && (
                    <div className="flex items-center justify-between">
                      <span>IVA ({watchIva}%)</span>
                      <span>{formatCurrency(tax)}</span>
                    </div>
                  )}
                  {watchDiscount > 0 && (
                    <div className="flex items-center justify-between">
                      <span>Descuento</span>
                      <span className="text-red-600">
                        -{formatCurrency(watchDiscount || 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-primary font-semibold text-base border-t pt-2">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="discount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Descuento</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            className="rounded-full"
                            {...field}
                            value={field.value || 0}
                            onFocus={(e) => {
                              if (field.value === 0) {
                                e.target.select();
                              }
                            }}
                            onChange={(e) => {
                              const value =
                                      parseFloat(e.target.value) || 0;
                              field.onChange(value);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="shippingCost"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Costo de Envío</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            className="rounded-full"
                            {...field}
                            value={field.value || 0}
                            onFocus={(e) => {
                              if (field.value === 0) {
                                e.target.select();
                              }
                            }}
                            onChange={(e) => {
                              const value =
                                      parseFloat(e.target.value) || 0;
                              field.onChange(value);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="installationCost"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Costo de Instalación</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            className="rounded-full"
                            {...field}
                            value={field.value || 0}
                            onFocus={(e) => {
                              if (field.value === 0) {
                                e.target.select();
                              }
                            }}
                            onChange={(e) => {
                              const value =
                                      parseFloat(e.target.value) || 0;
                              field.onChange(value);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="iva"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>IVA (%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="rounded-full"
                            {...field}
                            value={field.value ?? 0}
                            onChange={(e) => {
                              const value =
                                      parseFloat(e.target.value) || 0;
                              field.onChange(value);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="validUntil"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Válida hasta <span className="text-red-500">*</span>
                        </FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full rounded-full justify-start text-left font-normal",
                                  !field.value && "text-muted-foreground",
                                )}
                              >
                                {field.value ? (
                                  field.value.toLocaleDateString("es-ES", {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                  })
                                ) : (
                                  <span>dd/mm/aaaa</span>
                                )}
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent
                            className="w-auto p-0 z-10000 pointer-events-auto"
                            align="start"
                          >
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="installationDetail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Detalle de Instalación</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Descripción detallada de la instalación..."
                        className="rounded-lg min-h-20"
                        {...field}
                        value={field.value || ""}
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
                    <FormLabel>Detalle de Cotización</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Condiciones adicionales, entregas, términos y condiciones, etc."
                        className="rounded-lg min-h-[90px]"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
