"use client";

import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { PurchaseItemsSection } from "@/components/purchases/purchase-items-section";
import { PurchaseGeneralSection } from "@/components/purchases/purchase-general-section";
import { PurchaseSummarySection } from "@/components/purchases/purchase-summary-section";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  PurchaseSchema,
  type PurchaseInput,
} from "@/modules/purchases/application/validations/purchase";
import { apiFetchJson } from "@/lib/api-config";
import { Purchase, Supplier, Branch, Product } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
import { useProductSearch } from "@/hooks/use-product-search";
import { usePurchaseSubmit } from "@/components/purchases/use-purchase-submit";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Form } from "@/components/ui/form";
import { ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";

interface PurchaseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchase?: Purchase | null;
  onSuccess: () => void;
}

export function PurchaseFormDialog({
  open,
  onOpenChange,
  purchase,
  onSuccess,
}: PurchaseFormDialogProps) {
  const { isSubmitting, onSubmit } = usePurchaseSubmit({
    purchase,
    onSuccess,
    onOpenChange,
  });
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
      branch.name.toLowerCase().includes("principal"),
    );
    if (byName) return byName;

    const byType = branchList.find((branch) => {
      const normalizedType = (branch.type || "").toLowerCase();
      return (
        normalizedType.includes("almacen") ||
        normalizedType.includes("warehouse")
      );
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

  const calculatedValues = useMemo(() => {
    const subtotal = watchedItems.reduce(
      (sum, item) => sum + (item.subtotal || 0),
      0,
    );
    const total = subtotal;

    return { subtotal, total };
  }, [watchedItems]);

  useEffect(() => {
    form.setValue("subtotal", calculatedValues.subtotal);
    form.setValue("tax", 0);
    form.setValue("total", calculatedValues.total);
  }, [calculatedValues, form]);

  useEffect(() => {
    if (open) {
      Promise.all([
        apiFetchJson<Supplier[]>("/api/suppliers"),
        apiFetchJson<Branch[]>("/api/branches"),
      ])
        .then(([suppliersData, branchesData]) => {
          const nextSuppliers = Array.isArray(suppliersData)
            ? suppliersData
            : [];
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
        .catch(() => {
          toast.error("Error al cargar datos necesarios");
        });
    }
  }, [open, form]);

  useEffect(() => {
    if (open && purchase) {
      form.reset({
        date: new Date(),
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
        paymentMethod: purchase.paymentMethod as
          "efectivo" | "transferencia" | "qr",
        notes: purchase.notes || "",
        status: "finalizado",
      });
      const supplier = suppliers.find((s) => s.id === purchase.supplierId);
      if (supplier) setSupplierPhone(supplier.phone || "");
    } else if (open && !purchase) {
      const mainBranch = resolveMainBranch(branches);
      form.reset({
        date: new Date(),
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
        ],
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

  const handleProductSelect = (index: number, ficha: Product) => {
    const branchId = form.getValues("branchId");

    const branchProduct = ficha.branchProducts?.find(
      (bp) => bp.branchId === branchId,
    );

    if (!branchProduct) {
      toast.error(
        `Aviso: "${ficha.name}" no está registrado en esta sucursal.`,
        {
          description:
            "Deberás registrarlo primero en Inventario o elegir otro.",
        },
      );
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

  const handleSupplierSelect = (supplier: Supplier) => {
    form.setValue("supplierId", supplier.id);
    setSupplierPhone(supplier.phone || "");
    setSupplierSearchOpen(false);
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
      submitLabel={
        isSubmitting ? "Guardando..." : isEditMode ? "Actualizar" : "Registrar"
      }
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
          label: isSubmitting
            ? "Guardando..."
            : isEditMode
              ? "Actualizar"
              : "Registrar",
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
              <PurchaseGeneralSection
                form={form}
                suppliers={suppliers}
                branches={branches}
                watchedBranchId={watchedBranchId}
                supplierPhone={supplierPhone}
                supplierSearchOpen={supplierSearchOpen}
                onSupplierSearchOpenChange={setSupplierSearchOpen}
                onSupplierSelect={handleSupplierSelect}
              />

              <PurchaseItemsSection
                form={form}
                fields={fields}
                watchedItems={watchedItems}
                watchedBranchId={watchedBranchId}
                watchedSupplierId={watchedSupplierId}
                availableFichas={availableFichas}
                productsLoading={productsLoading}
                productSearchQuery={productSearchQuery}
                setProductSearchQuery={setProductSearchQuery}
                productSearchOpen={productSearchOpen}
                onProductSearchOpenChange={(index, isOpen) =>
                  setProductSearchOpen((prev) => ({ ...prev, [index]: isOpen }))
                }
                onProductSelect={handleProductSelect}
                onQuantityChange={handleQuantityChange}
                onPriceChange={handlePriceChange}
                onAddItem={addNewItem}
                onRemoveItem={removeItem}
              />

              <PurchaseSummarySection
                form={form}
                subtotal={calculatedValues.subtotal}
                total={calculatedValues.total}
              />
            </fieldset>
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
