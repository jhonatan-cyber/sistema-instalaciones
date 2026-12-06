"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";
import type { Product, VehicleProduct } from "@/lib/types";
import { logger } from "@/lib/server/logger";
const ProductAssignmentSchema = z.object({
  productId: z.string().min(1, "Debe seleccionar un producto"),
  stock: z.coerce.number().min(1, "La cantidad debe ser al menos 1"),
});

const AssignSchema = z.object({
  products: z.array(ProductAssignmentSchema).min(1, "Debe agregar al menos un producto"),
  sourceBranchId: z.string().optional(),
  reason: z.string().optional(),
});

export type AssignInput = z.infer<typeof AssignSchema>;

interface UseAssignProductProps {
  vehicleId: string;
  assignment?: VehicleProduct | null;
  onSuccess: (vps: VehicleProduct[]) => void;
  onClose: () => void;
}

export function useAssignProduct({ vehicleId, assignment, onSuccess, onClose }: UseAssignProductProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string; type?: string | null; active?: boolean }>>([]);
  const [sourceStock, setSourceStock] = useState<number | null>(null);
  const [isLoadingSourceStock, setIsLoadingSourceStock] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [productOpen, setProductOpen] = useState<Record<number, boolean>>({});

  const form = useForm<AssignInput>({
    resolver: zodResolver(AssignSchema),
    defaultValues: {
      products: [{ productId: "", stock: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "products",
  });
  const sourceBranchId = useWatch({ control: form.control, name: "sourceBranchId" });

  // Fetch available products from WAREHOUSE only
  async function fetchProducts() {
    try {
      setIsLoadingProducts(true);

      // 1. Obtener el depósito central
      const branches = await apiFetchJson<Array<{ id: string; name: string; type: string | null; active: boolean }>>("/api/branches?type=warehouse");
      const warehouse = Array.isArray(branches) ? branches[0] : null;

      if (!warehouse) {
        toast.error("No se encontró el depósito central. Configure uno primero.");
        setProducts([]);
        return;
      }

      // 2. Traer SOLO los productos del depósito
      const response = await apiFetchJson<{ data: Product[] }>(
        `/api/products?branchId=${warehouse.id}&limit=1000`
      );
      const warehouseProducts = response.data || [];
      // Permitir seleccionar también productos ya asignados:
      // cuando exista en el vehículo, el backend suma stock.
      setProducts(warehouseProducts);

      const allBranches = await apiFetchJson<Array<{ id: string; name: string; type: string | null; active: boolean }>>("/api/branches");
      setBranches(
        Array.isArray(allBranches)
          ? allBranches.filter((b) => b?.active !== false).map((b) => ({
              id: b.id,
              name: b.name,
              type: b.type ?? null,
              active: b.active,
            }))
          : [],
      );

      if (warehouse?.id) {
        form.setValue("sourceBranchId", warehouse?.id || "");
      }
    } catch (error) {
      logger.error("Error fetching products", error);
    } finally {
      setIsLoadingProducts(false);
    }
  }

  // Reset form when assignment changes
  useEffect(() => {
    if (assignment) {
      form.reset({
        products: [{ productId: assignment.productId, stock: 1 }],
        sourceBranchId: "",
        reason: "Abastecimiento manual",
      });
    } else {
      form.reset({
        products: [{ productId: "", stock: 0 }],
        sourceBranchId: "",
        reason: "Asignación manual",
      });
    }
  }, [assignment, form]);

  useEffect(() => {
    async function loadSourceStock() {
      if (!assignment) return;
      if (!sourceBranchId) {
        setSourceStock(null);
        return;
      }

      try {
        setIsLoadingSourceStock(true);
        const response = await apiFetchJson<{ data: Product[] }>(
          `/api/products?branchId=${sourceBranchId}&limit=1000`
        );
        const productsInSource = response.data || [];
        const assignmentCatalogId = assignment.product?.catalogProductId || null;

        const match = productsInSource.find((p) => {
          if (assignmentCatalogId) return p.catalogProductId === assignmentCatalogId;
          return p.id === assignment.productId;
        });

        setSourceStock(match?.stock ?? 0);
      } catch (error) {
        setSourceStock(null);
      } finally {
        setIsLoadingSourceStock(false);
      }
    }

    loadSourceStock();
  }, [assignment, sourceBranchId]);

  // Submit handler
  async function onSubmit(data: AssignInput) {
    try {
      if (assignment && (sourceStock ?? 0) <= 0) {
        toast.error("No hay stock disponible en el origen seleccionado");
        return;
      }

      setIsSubmitting(true);

      const url = "/api/products-vehicles";
      const savedProducts: VehicleProduct[] = [];

      // Process each product
      for (const productData of data.products) {
        const saved = await apiFetchJson<VehicleProduct>(url, {
          method: "POST",
          body: JSON.stringify({
            ...productData,
            vehicleId,
            sourceBranchId: data.sourceBranchId || undefined,
            reason: data.reason || undefined,
          }),
        });
        savedProducts.push(saved);
      }

      const productNames = data.products.map(p => {
        const product = products.find(prod => prod.id === p.productId);
        return `${product?.name || "Producto"} (${p.stock})`;
      }).join(", ");

      toast.success(
        assignment
          ? "Stock actualizado correctamente"
          : `${data.products.length} producto(s) asignado(s) al vehículo`,
        {
          description: productNames,
        }
      );

      onSuccess(savedProducts);
      onClose();
      form.reset();
    } catch (error) {
      toast.error("Error al asignar productos", {
        description: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Add new product
  function handleAddProduct() {
    append({ productId: "", stock: 0 });
  }

  // Remove product
  function handleRemoveProduct(index: number) {
    if (fields.length > 1) {
      remove(index);
    } else {
      toast.error("Debe tener al menos un producto");
    }
  }

  // Get available products for each select (excluding already selected ones)
  function getAvailableProducts(currentIndex: number) {
    const selectedProductIds = form.watch("products").map(p => p.productId).filter(Boolean);
    const currentProductId = form.watch(`products.${currentIndex}.productId`);
    return products.filter(p => 
      !selectedProductIds.includes(p.id) || p.id === currentProductId
    );
  }

  return {
    form,
    fields,
    products,
    branches,
    sourceStock,
    isLoadingSourceStock,
    isQuantityDisabled:
      isLoadingSourceStock || !sourceBranchId || (sourceStock ?? 0) <= 0,
    isSubmitting,
    isLoadingProducts,
    productOpen,
    setProductOpen,
    fetchProducts,
    onSubmit,
    handleAddProduct,
    handleRemoveProduct,
    getAvailableProducts,
    isEditMode: Boolean(assignment),
  };
}

