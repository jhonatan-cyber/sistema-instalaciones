"use client";

import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiFetchJson } from "@/lib/api-config";
import type { Quotation, Client, Branch, Product } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
import { parseLocalDate } from "@/lib/format-utils";
import { QuotationFormSchema, type QuotationFormData, type QuotationDraftData } from "./quotation-form-types";

export interface UseQuotationFormOptions {
  open: boolean;
  quotation: Quotation | null;
  initialData?: QuotationDraftData | null;
}

export function useQuotationForm({ open, quotation, initialData }: UseQuotationFormOptions) {
  const [clients, setClients] = useState<Client[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clientOpen, setClientOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const { user: currentUser } = useAuth();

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

  const { fields, append, remove } = useFieldArray({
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

  return {
    form,
    fields,
    append,
    remove,
    clients,
    branches,
    products,
    clientOpen,
    setClientOpen,
    selectedClient,
    setSelectedClient,
    currentUser,
    isAdmin,
    filteredProducts,
  };
}
