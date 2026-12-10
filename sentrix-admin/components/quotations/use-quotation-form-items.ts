"use client";

import { createElement, useEffect, useMemo, useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { apiFetchJson } from "@/lib/api-config";
import type { Quotation, Client, Product } from "@/lib/types";

import type { QuotationFormData, QuotationFormHandle } from "./quotation-form-types";

export interface UseQuotationFormItemsOptions {
  form: QuotationFormHandle;
  quotation: Quotation | null;
  itemCount: number;
  append: (value: QuotationFormData["items"][number]) => void;
  remove: (index: number) => void;
  currentUser: { id: string; branchId?: string | null } | null;
  isAdmin: boolean;
  onSuccess: (quotation?: Quotation) => void;
  onOpenChange: (open: boolean) => void;
  setSelectedClient: (client: Client | null) => void;
  setClientOpen: (open: boolean) => void;
}

export function useQuotationFormItems({
  form,
  quotation,
  itemCount,
  append,
  remove,
  currentUser,
  isAdmin,
  onSuccess,
  onOpenChange,
  setSelectedClient,
  setClientOpen,
}: UseQuotationFormItemsOptions) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productOpen, setProductOpen] = useState<Record<number, boolean>>({});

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
  if (itemCount > 1) {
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
        icon: createElement(CheckCircle2, { className: "h-5 w-5" }),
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
      icon: createElement(AlertCircle, { className: "h-5 w-5" }),
    });
  } finally {
    setIsSubmitting(false);
  }
}

  return {
    isSubmitting,
    productOpen,
    setProductOpen,
    watchDiscount,
    watchShippingCost,
    watchInstallationCost,
    watchIva,
    subtotal,
    tax,
    total,
    selectedProductIds,
    handleClientSelect,
    handleClientManualInput,
    handleProductSelect,
    handleProductManualInput,
    handleAddItem,
    handleRemoveItem,
    onSubmit,
  };
}
