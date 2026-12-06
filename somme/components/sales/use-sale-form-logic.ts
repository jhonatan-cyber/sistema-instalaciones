"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetchJson } from "@/lib/api-config";
import { db } from "@/lib/pwa-db";
import { getNetworkManager } from "@/lib/network-manager";
import type {
  Sale,
  Client,
  Branch,
  Product,
  Quotation,
  CashRecord,
  SaleItem,
  QuotationItem,
} from "@/lib/types";
import type { SalePaymentValue } from "./form-sections/PaymentMethodsField";
import { getProductForBranch } from "./sale-product-utils";

// ─── Schema ──────────────────────────────────────────────────────────────────

export const SaleFormSchema = z.object({
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  clientPhone: z.string().optional(),
  clientAddress: z.string().optional(),
  clientCi: z.string().optional(),
  branchId: z.string().optional(),
  phone: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "El producto es requerido"),
        productName: z.string().min(1, "El producto es requerido"),
        quantity: z.number().int().positive("La cantidad debe ser positiva"),
        price: z.number().min(0, "El precio debe ser positivo"),
        priceType: z
          .enum(["installer", "customer", "custom"])
          .nullable()
          .optional(),
        subtotal: z.number(),
        serialNumbers: z
          .string()
          .optional()
          .transform((value) => (value ? value.trim().toUpperCase() : "")),
      }),
    )
    .min(1, "Debe agregar al menos un producto"),
  discount: z.number().min(0).default(0),
  iva: z.number().min(0).max(100).default(0),
  paymentMethod: z.string().min(1, "El método de pago es requerido"),
  payments: z
    .array(
      z.object({
        method: z.string().min(1),
        amount: z.number().min(0),
      }),
    )
    .optional(),
  saleDetails: z.string().optional(),
  notes: z
          .string()
    .max(2000, "La nota no puede superar los 2000 caracteres")
    .optional(),
  isManualClient: z.boolean().default(false),
});

export type SaleFormData = z.infer<typeof SaleFormSchema>;

export interface SaleItemForm {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  priceType?: "installer" | "customer" | "custom" | null;
  subtotal: number;
  serialNumbers: string;
}

// ─── Default values ──────────────────────────────────────────────────────────

const EMPTY_ITEM: SaleItemForm = {
  productId: "",
  productName: "",
  quantity: 1,
  price: 0,
  priceType: null,
  subtotal: 0,
  serialNumbers: "",
};

function getDefaultValues(overrides?: Partial<SaleFormData>): SaleFormData {
  return {
    clientId: "",
    clientName: "",
    clientPhone: "",
    clientAddress: "",
    clientCi: "",
    branchId: "",
    phone: "",
    items: [EMPTY_ITEM],
    discount: 0,
    iva: 0,
    paymentMethod: "efectivo",
    payments: [{ method: "efectivo", amount: 0 }],
    saleDetails: "",
    notes: "",
    isManualClient: false,
    ...overrides,
  };
}

// ─── Hook ────────────────────────────────────────────────────────────────────

interface UseSaleFormLogicOptions {
  sale: Sale | null;
  isDuplicate?: boolean;
  quotation?: Quotation | null;
  onSuccess: () => void;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    role?: string | null;
    branchId?: string | null;
  } | null;
}

export function useSaleFormLogic({
  sale,
  isDuplicate = false,
  quotation,
  onSuccess,
  user,
}: UseSaleFormLogicOptions) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [openCashBranchIds, setOpenCashBranchIds] = useState<string[]>([]);
  const [clientOpen, setClientOpen] = useState(false);
  const [productOpen, setProductOpen] = useState<Record<number, boolean>>({});
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isManualClient, setIsManualClient] = useState(false);

  const isAdmin =
    user?.role?.toLowerCase() === "admin" ||
    user?.role?.toLowerCase() === "administrador";

  const form = useForm<SaleFormData>({
    resolver: zodResolver(SaleFormSchema),
    defaultValues: getDefaultValues(),
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // ─── Watched values ──────────────────────────────────────────────────────

  const selectedBranchId = form.watch("branchId");
  const watchItems = useWatch({ control: form.control, name: "items" }) || [];
  const watchDiscount =
    useWatch({ control: form.control, name: "discount" }) || 0;
  const watchIva = useWatch({ control: form.control, name: "iva" }) ?? 0;

  // ─── Calculation engine ─────────────────────────────────────────────────

  const subtotal = useMemo(() => {
    return watchItems.reduce((sum, item) => {
      const itemSubtotal = (item.quantity || 0) * (item.price || 0);
      return sum + itemSubtotal;
    }, 0);
  }, [watchItems]);

  const tax = useMemo(() => {
    if (!watchIva || watchIva === 0) return 0;
    return Number((subtotal * (watchIva / 100)).toFixed(2));
  }, [subtotal, watchIva]);

  const total = useMemo(() => {
    return Number((subtotal + tax - (watchDiscount || 0)).toFixed(2));
  }, [subtotal, tax, watchDiscount]);

  // ─── Auto-sync item subtotals ──────────────────────────────────────────

  useEffect(() => {
    watchItems.forEach((item, index) => {
      const itemSubtotal = item.quantity * item.price;
      if (form.getValues(`items.${index}.subtotal`) !== itemSubtotal) {
        form.setValue(`items.${index}.subtotal`, itemSubtotal, {
          shouldValidate: false,
        });
      }
    });
  }, [watchItems, form]);

  // ─── Data fetching ─────────────────────────────────────────────────────

  const fetchClients = useCallback(async () => {
    try {
      const data = await apiFetchJson<Client[]>("/api/clients");
      setClients(Array.isArray(data) ? data : []);
    } catch {
      // keep existing
    }
  }, []);

  const fetchBranches = useCallback(async () => {
    try {
      const data = await apiFetchJson<Branch[]>("/api/branches");
      setBranches(Array.isArray(data) ? data : []);
    } catch {
      // keep existing
    }
  }, []);

  const fetchOpenCashBranches = useCallback(async () => {
    try {
      if (!isAdmin && user?.branchId && user.branchId !== "none") {
        const status = await apiFetchJson<{ isOpen: boolean }>(
          `/api/cash-records/open?checkOnly=true&branchId=${encodeURIComponent(user.branchId)}`,
        );
        setOpenCashBranchIds(status.isOpen ? [user.branchId] : []);
        return;
      }

      const data = await apiFetchJson<CashRecord[]>(
        "/api/cash-records?status=open",
      );
      const ids = data
        .map((r) => r.branchId)
        .filter((id): id is string => typeof id === "string");
      setOpenCashBranchIds(ids);
    } catch {
      // keep existing
    }
  }, [isAdmin, user?.branchId]);

  // Track whether form has been initialized to avoid resetting after user edits
  const [formInitialized, setFormInitialized] = useState(false);

  // ─── Form reset for sale / quotation / new ─────────────────────────────

  useEffect(() => {
    // Skip if clients haven't loaded yet and this is a new sale (no sale/quotation)
    if (!sale && !quotation && clients.length === 0 && !formInitialized) return;

    if (quotation) {
      const quotationClient = clients.find((c) => c.id === quotation.clientId);
      const isManual = !quotation.clientId && !!quotation.clientName;
      setIsManualClient(isManual);

      form.reset(
        getDefaultValues({
          clientId: quotation.clientId || "",
          clientName:
            quotation.clientName ||
            (quotationClient
              ? `${quotationClient.firstName} ${quotationClient.lastName}`
              : ""),
          clientPhone: quotation.clientPhone || quotationClient?.phone || "",
          clientAddress:
            quotation.clientAddress || quotationClient?.address || "",
          clientCi: quotationClient?.ci || "",
          branchId: isAdmin ? "" : user?.branchId || "",
          phone: quotation.clientPhone || quotationClient?.phone || "",
          items: (quotation.items as QuotationItem[])
            .filter((item) => item.productId !== null)
            .map((item) => ({
              productId: item.productId!,
              productName: item.product?.name || item.productName || "",
              quantity: item.quantity,
              price: item.price,
              priceType: null,
              subtotal: item.subtotal || item.quantity * item.price,
              serialNumbers: "",
            })),
          discount: quotation.discount,
          iva: quotation.iva || 0,
          paymentMethod: "efectivo",
          payments: [{ method: "efectivo", amount: 0 }],
          isManualClient: isManual,
        }),
      );

      if (quotationClient) setSelectedClient(quotationClient);
    } else if (sale) {
      const saleClient = clients.find((c) => c.id === sale.clientId);
      const isManual = !sale.clientId && !!sale.clientName;
      setIsManualClient(isManual);

      form.reset(
        getDefaultValues({
          clientId: sale.clientId || "",
          clientName:
            sale.clientName ||
            (saleClient
              ? `${saleClient.firstName} ${saleClient.lastName}`
              : ""),
          clientPhone: sale.clientPhone || saleClient?.phone || "",
          clientAddress: sale.clientAddress || saleClient?.address || "",
          clientCi: sale.clientCi || saleClient?.ci || "",
          branchId: sale.branchId || "",
          phone: sale.clientPhone || saleClient?.phone || "",
          items: (
            sale.items as (SaleItem & { serialNumbers?: string | null })[]
          ).map((item) => ({
            productId: item.productId,
            productName: item.product?.name || "",
            quantity: item.quantity,
            price: item.price,
            priceType: item.priceType ?? null,
            subtotal: item.subtotal,
            serialNumbers: (item.serialNumbers || "").toString().toUpperCase(),
          })),
          discount: sale.discount,
          iva: (sale as Sale & { iva?: number }).iva || 0,
          paymentMethod: sale.paymentMethod,
          payments:
            sale.payments && sale.payments.length > 0
              ? sale.payments.map((p) => ({
                  method: p.method,
                  amount: Number(p.amount),
                }))
              : [
                  {
                    method: sale.paymentMethod || "efectivo",
                    amount: Number(sale.total),
                  },
                ],
          saleDetails:
            (sale as Sale & { saleDetails?: string }).saleDetails || "",
          notes: sale.notes || "",
          isManualClient: isManual,
        }),
      );

      if (saleClient) setSelectedClient(saleClient);
    } else {
      setIsManualClient(false);
      form.reset(getDefaultValues());
      setSelectedClient(null);
    }
    setFormInitialized(true);
  }, [quotation, sale, form, clients, isAdmin, user, formInitialized]);

  // ─── Default branch for non-admins ─────────────────────────────────────
  // Depends on formInitialized because the form reset clears branchId;
  // this effect must re-apply after the reset completes.

  useEffect(() => {
    if (!isAdmin && user?.branchId && user.branchId !== "none") {
      form.setValue("branchId", user.branchId);
    }
  }, [user, isAdmin, form, formInitialized]);

  // ─── Handlers ──────────────────────────────────────────────────────────

  const handleClientSelect = useCallback(
    (client: Client) => {
      form.setValue("clientId", client.id);
      form.setValue("clientName", `${client.firstName} ${client.lastName}`);
      form.setValue("phone", client.phone || "");
      setSelectedClient(client);
      setClientOpen(false);
    },
    [form],
  );

  const handleProductSelect = useCallback(
    (index: number, ficha: Product) => {
      const branchToFilter = isAdmin ? selectedBranchId : user?.branchId;
      const product = getProductForBranch(ficha, branchToFilter) ?? ficha;
      const currentQuantity = form.getValues(`items.${index}.quantity`) || 1;

      if (product.stock < currentQuantity) {
        toast.warning(`Stock insuficiente. Disponible: ${product.stock}`);
        form.setValue(`items.${index}.quantity`, product.stock);
      }

      form.setValue(`items.${index}.productId`, product.id, {
        shouldDirty: true,
      });
      form.setValue(`items.${index}.productName`, product.name, {
        shouldDirty: true,
      });
      form.setValue(`items.${index}.price`, (product as Product).salePrice, {
        shouldDirty: true,
      });
      // El precio por defecto (salePrice) es el precio de instalador
      form.setValue(
        `items.${index}.priceType`,
        "installer",
        { shouldDirty: true },
      );

      const quantity = Math.min(
        form.getValues(`items.${index}.quantity`),
        product.stock,
      );
      form.setValue(
        `items.${index}.subtotal`,
        quantity * (product as Product).salePrice,
        {
        shouldDirty: true,
      },
      );
      setProductOpen((prev) => ({ ...prev, [index]: false }));
    },
    [form, isAdmin, selectedBranchId, user],
  );

  const handleAddItem = useCallback(() => {
    append({ ...EMPTY_ITEM });
  }, [append]);

  const handleRemoveItem = useCallback(
    (index: number) => {
      if (fields.length > 1) {
        remove(index);
      } else {
        toast.error("Debe tener al menos un producto");
      }
    },
    [fields.length, remove],
  );

  const addProductToCart = useCallback(
    (ficha: Product) => {
      const branchToCheck = form.watch("branchId");

      if (!branchToCheck || branchToCheck === "none") {
        toast.error(
          "Selecciona una sucursal primero para agregar productos al carrito",
        );
        return;
      }

      if (!openCashBranchIds.includes(branchToCheck)) {
        toast.error("La sucursal seleccionada no tiene caja abierta");
        return;
      }

      const branchProduct = getProductForBranch(ficha, branchToCheck);

      if (!branchProduct) {
        toast.error(
          `El producto "${ficha.name}" no está registrado en la sucursal seleccionada`,
        );
        return;
      }

      if (branchProduct.stock <= 0) {
        toast.error(
          `El producto "${ficha.name}" no tiene stock disponible en esta sucursal`,
        );
        return;
      }

      const currentItems = form.getValues("items");
      const existingItemIndex = currentItems.findIndex(
        (item) => item.productId === branchProduct.id,
      );

      if (existingItemIndex >= 0) {
        const currentQuantity = currentItems[existingItemIndex].quantity;
        if (currentQuantity < branchProduct.stock) {
          form.setValue(
            `items.${existingItemIndex}.quantity`,
            currentQuantity + 1,
          );
          form.setValue(
            `items.${existingItemIndex}.subtotal`,
            (currentQuantity + 1) * branchProduct.salePrice,
          );
          toast.success(
            `Cantidad incrementada: ${branchProduct.name} (${currentQuantity + 1})`,
          );
        } else {
          toast.warning(
            `Stock máximo alcanzado para "${branchProduct.name}": ${branchProduct.stock}`,
          );
        }
      } else {
        const emptyItemIndex = currentItems.findIndex(
          (item) => !item.productId,
        );

        if (emptyItemIndex >= 0) {
          form.setValue(`items.${emptyItemIndex}.productId`, branchProduct.id);
          form.setValue(
            `items.${emptyItemIndex}.productName`,
            branchProduct.name,
          );
          form.setValue(`items.${emptyItemIndex}.quantity`, 1);
          form.setValue(
            `items.${emptyItemIndex}.price`,
            branchProduct.salePrice,
          );
          form.setValue(
            `items.${emptyItemIndex}.priceType`,
            "installer",
          );
          form.setValue(
            `items.${emptyItemIndex}.subtotal`,
            branchProduct.salePrice,
          );
          form.setValue(`items.${emptyItemIndex}.serialNumbers`, "");
        } else {
          append({
            productId: branchProduct.id,
            productName: branchProduct.name,
            quantity: 1,
            price: branchProduct.salePrice,
            priceType: "installer",
            subtotal: branchProduct.salePrice,
            serialNumbers: "",
          });
        }

        toast.success(`Producto agregado: ${branchProduct.name}`);
      }
    },
    [form, openCashBranchIds, append],
  );

  // ─── Stock validation ──────────────────────────────────────────────────

  const validateStock = useCallback(
    (
      itemsToValidate?: SaleFormData["items"],
      products?: Product[],
    ): boolean => {
      const items = itemsToValidate || watchItems;
      const existingQtyByProduct = new Map<string, number>();
      if (sale?.items) {
        for (const existingItem of sale.items) {
          const productId = existingItem.productId as string;
          existingQtyByProduct.set(
            productId,
            (existingQtyByProduct.get(productId) || 0) +
              Number(existingItem.quantity || 0),
          );
        }
      }

      const requestedQtyByProduct = new Map<string, number>();
      for (const item of items) {
        if (!item.productId) continue;
        requestedQtyByProduct.set(
          item.productId,
          (requestedQtyByProduct.get(item.productId) || 0) +
            Number(item.quantity || 0),
        );
      }

      const branchToFilter = isAdmin
        ? form.getValues("branchId")
        : user?.branchId;

      for (const [productId, requestedQty] of requestedQtyByProduct) {
        const existingQty = existingQtyByProduct.get(productId) || 0;
        const delta = requestedQty - existingQty;
        if (delta <= 0) continue;

        const itemName =
          items.find((item) => item.productId === productId)?.productName ||
          "Producto";

        // Try to find stock info from available products
        let availableStock = Infinity;
        if (products) {
          for (const ficha of products) {
            const branchProduct = getProductForBranch(ficha, branchToFilter);
            if (branchProduct?.id === productId) {
              availableStock = branchProduct.stock;
              break;
            }
          }
        }

        if (availableStock < delta) {
          toast.error(
            `Stock insuficiente para ${itemName}. Disponible: ${availableStock}, Solicitado: ${delta}`,
          );
          return false;
        }
      }

      return true;
    },
    [sale, watchItems, isAdmin, form, user],
  );

  // ─── Submit ────────────────────────────────────────────────────────────

  // Products ref for stock validation in submit
  const [validateProducts, setValidateProducts] = useState<Product[]>([]);

  const onSubmit = useCallback(
    async (data: SaleFormData) => {
      try {
        setIsSubmitting(true);
        if (!user) {
          toast.error("No se encontró el usuario actual.");
          return;
        }

        // Validate branch
        let finalBranchId: string | undefined = data.branchId || undefined;
        if (isAdmin) {
          if (!finalBranchId) {
            toast.error("Debes seleccionar una sucursal");
            return;
          }
        } else {
          finalBranchId = user?.branchId ?? undefined;
          if (!finalBranchId || finalBranchId === "none") {
            toast.error(
              "No tienes una sucursal asignada. Contacta al administrador.",
            );
            return;
          }
        }

        // Validate cash status
        try {
          const cashResponse = await apiFetchJson<{ isOpen: boolean }>(
            `/api/cash-records/open?checkOnly=true&branchId=${finalBranchId}`,
          );
          if (!cashResponse.isOpen) {
            toast.error(
              "No se puede realizar la venta. No hay una caja abierta en la sucursal seleccionada. Abre una caja primero.",
            );
            return;
          }
        } catch {
          toast.error(
            "Error al verificar el estado de la caja. Intenta nuevamente.",
          );
          return;
        }

        const items = data.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          priceType: item.priceType ?? null,
          subtotal: item.subtotal,
          serialNumbers: item.serialNumbers?.trim().toUpperCase() || "",
        }));

        if (!validateStock(data.items, validateProducts)) return;

        // Validate payments
        const activePayments = (data.payments || []).filter(
          (payment) => Number(payment.amount) > 0,
        );
        const paymentsSum = activePayments.reduce(
          (acc, payment) => acc + Number(payment.amount),
          0,
        );
        if (Math.abs(paymentsSum - total) > 0.01) {
          toast.error(
            paymentsSum > total
              ? "Los montos de pago superan el total de la venta"
              : "Los montos de pago no cubren el total de la venta",
          );
          return;
        }
        const paymentMethod =
          activePayments.length === 1 ? activePayments[0].method : "mixto";

        const saleData = {
          clientId: data.clientId || null,
          clientName: data.clientName || "Cliente no registrado",
          clientPhone: data.clientPhone || null,
          clientAddress: data.clientAddress || null,
          clientCi: data.clientCi || null,
          items,
          total,
          subtotal,
          discount: data.discount || 0,
          tax,
          paymentMethod,
          payments: activePayments,
          saleDetails: data.saleDetails || null,
          notes: data.notes?.trim() || null,
          sellerUserId: user.id,
          sellerName: `${user.firstName} ${user.lastName}`,
          sellerPhone: user?.phone || null,
          status: !isDuplicate && sale?.status ? sale.status : "pendiente",
          quotationId: quotation?.id || null,
          branchId: finalBranchId,
          date: new Date().toISOString(),
        };

        const isEditing = !!sale && !isDuplicate;
        const url = isEditing ? `/api/sales/${sale.id}` : "/api/sales";
        const method = isEditing ? "PUT" : "POST";

        try {
          await apiFetchJson(url, { method, body: JSON.stringify(saleData) });
          toast.success(
            isEditing
              ? "Venta actualizada correctamente"
              : "Venta creada correctamente",
          );
          onSuccess();
        } catch (fetchError) {
          // Network failure → queue offline
          const isNetworkError =
            fetchError instanceof Error &&
            (fetchError.message.includes("Failed to fetch") ||
              fetchError.message.includes("NetworkError") ||
              fetchError.message.includes("timeout") ||
              fetchError.message.includes("abort") ||
              fetchError.message.includes("Tiempo de espera"));

          if (isNetworkError && !getNetworkManager().getStatus().isOnline) {
            const offlineId = `sale-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            await db.syncQueue.put({
              id: offlineId,
              type: "sale",
              data: {
                ...saleData,
                _offlineEndpoint: url,
                _offlineMethod: method,
              },
              timestamp: Date.now(),
              retries: 0,
              maxRetries: 3,
            });
            toast.info(
              "Sin conexión — la venta se sincronizará cuando vuelva la red",
              {
                duration: 5000,
              },
            );
            onSuccess();
          } else {
            throw fetchError;
          }
        }
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === "NO_OPEN_CASH_RECORD"
        ) {
          toast.error(
            "No hay una caja abierta para esta sucursal. Abre una caja primero.",
            {
                duration: 5000,
              },
          );
          return;
        }
        toast.error("Error al guardar venta", {
          description:
            error instanceof Error ? error.message : "Intenta nuevamente.",
          duration: 7000,
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      user,
      sale,
      quotation,
      isAdmin,
      total,
      subtotal,
      tax,
      validateStock,
      onSuccess,
    ],
  );

  // ─── Fase 12: avisar antes de salir si hay cambios sin guardar (77)
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (form.formState.isDirty && !isSubmitting) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [form.formState.isDirty, isSubmitting])

  // ─── Fase 12: enfocar primer campo inválido al intentar enviar (78)
  useEffect(() => {
    const errors = form.formState.errors
    if (Object.keys(errors).length === 0) return
    // Buscar primer campo con error y enfocarlo
    const firstErrorKey = Object.keys(errors)[0]
    const el = document.querySelector(`[name="${firstErrorKey}"]`) as HTMLElement | null
    // Para arrays (items.0.productId) buscar por id o name que contenga
    const fallback = document.querySelector(`[id*="${firstErrorKey.split(".")[0]}"]`) as HTMLElement | null
    ;(el ?? fallback)?.focus()
  }, [form.formState.errors])

  // ─── Barcode handler ──────────────────────────────────────────────────

  useEffect(() => {
    const handleBarcodeAddToCart = (
      event: CustomEvent<{ ficha?: Product; code?: string }>,
    ) => {
      const { ficha } = event.detail;
      if (ficha) addProductToCart(ficha);
    };

    window.addEventListener(
      "barcode-add-to-cart",
      handleBarcodeAddToCart as EventListener,
    );
    return () => {
      window.removeEventListener(
        "barcode-add-to-cart",
        handleBarcodeAddToCart as EventListener,
      );
    };
  }, [addProductToCart]);

  return {
    // Form
    form,
    fields,
    // State
    isSubmitting,
    setIsSubmitting,
    clients,
    setClients,
    branches,
    openCashBranchIds,
    clientOpen,
    setClientOpen,
    productOpen,
    setProductOpen,
    selectedClient,
    setSelectedClient,
    isManualClient,
    setIsManualClient,
    isAdmin,
    // Calculation engine
    subtotal,
    tax,
    total,
    // Data fetching
    fetchClients,
    fetchBranches,
    fetchOpenCashBranches,
    // Handlers
    handleClientSelect,
    handleProductSelect,
    handleAddItem,
    handleRemoveItem,
    addProductToCart,
    validateStock,
    onSubmit,
    setValidateProducts,
  };
}
