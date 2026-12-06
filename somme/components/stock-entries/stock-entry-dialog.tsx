"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { StockEntrySchema, StockEntryFormData } from "@/modules/stock-entries/application/validations/stock-entry";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ModalLayout } from "@/components/ui/modal-layout";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowDownToLine,
  Package,
  User as UserIcon,
  Building2,
  Loader2,
  Search,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/format-utils";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";

interface StockEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  preselectedProduct?: Product | null;
  preselectedBranchId?: string;
}

function normalizeGroup(product: Product) {
  if (product.branchProducts && product.branchProducts.length > 0) {
    return product;
  }

  return {
    ...product,
    branchProducts: [product],
    totalStock: product.totalStock ?? product.stock,
    branchCount: product.branchCount ?? 1,
    activeBranchCount: product.activeBranchCount ?? (product.active ? 1 : 0),
    lowStockBranchCount:
      product.lowStockBranchCount ?? (product.stock <= product.minimumStock ? 1 : 0),
  };
}

export function StockEntryDialog({
  open,
  onOpenChange,
  onSuccess,
  preselectedProduct,
  preselectedBranchId,
}: StockEntryDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [groupedProducts, setGroupedProducts] = useState<Product[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [productSearch, setProductSearch] = useState("");
  const { user } = useAuth();

  const form = useForm<StockEntryFormData>({
    resolver: zodResolver(StockEntrySchema),
    defaultValues: {
      productId: "",
      quantity: 0,
      purchasePrice: undefined,
      salePrice: undefined,
      paymentMethod: "efectivo",
      reason: "",
      notes: "",
      userId: "",
      branchId: null,
    },
  });

  const selectedGroup = useMemo(
    () => groupedProducts.find((product) => product.id === selectedGroupId) ?? null,
    [groupedProducts, selectedGroupId],
  );

  const availableBranches = useMemo(
    () => (selectedGroup?.branchProducts ?? []).slice().sort((a, b) =>
      (a.branchName ?? "").localeCompare(b.branchName ?? "", "es"),
    ),
    [selectedGroup],
  );

  const selectedBranchId = form.watch("branchId");
  const selectedReason = form.watch("reason");
  const selectedBranchProduct = useMemo(
    () =>
      availableBranches.find((product) => product.branchId === selectedBranchId) ?? null,
    [availableBranches, selectedBranchId],
  );

  const filteredProducts = useMemo(() => {
    const normalizedQuery = productSearch.trim().toLowerCase();
    if (!normalizedQuery) return groupedProducts;

    return groupedProducts.filter((product) => {
      const haystack = [
        product.name,
        product.code,
        product.brand,
        product.model,
        product.category?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [groupedProducts, productSearch]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      if (!open) return;

      try {
        setIsLoadingProducts(true);
        const response = await apiFetchJson<{
          data: Product[];
          pagination: { totalPages: number; total: number };
        }>("/api/products?grouped=true&limit=500");

        if (cancelled) return;
        const products = (response?.data ?? []).map(normalizeGroup);
        setGroupedProducts(products);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error ? error.message : "Error al cargar productos",
          );
        }
      } finally {
        if (!cancelled) setIsLoadingProducts(false);
      }
    }

    void loadProducts();
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || groupedProducts.length === 0 || !preselectedProduct) return;

    const preselectedId =
      groupedProducts.find((product) => {
        const branchProducts = product.branchProducts ?? [];
        return (
          product.id === preselectedProduct.id ||
          branchProducts.some((branchProduct) => branchProduct.id === preselectedProduct.id) ||
          (preselectedProduct.catalogProductId &&
            product.catalogProductId === preselectedProduct.catalogProductId)
        );
      })?.id ?? "";

    if (preselectedId) {
      setSelectedGroupId(preselectedId);
    }
  }, [open, groupedProducts, preselectedProduct]);

  useEffect(() => {
    if (!open || groupedProducts.length === 0 || preselectedProduct) return;
    setSelectedGroupId((current) => current || groupedProducts[0].id);
  }, [open, groupedProducts, preselectedProduct]);

  useEffect(() => {
    if (!open) return;

    form.setValue("userId", user?.id || "");
  }, [open, form, user]);

  useEffect(() => {
    if (!selectedGroup) {
      form.setValue("productId", "");
      form.setValue("branchId", null);
      return;
    }

    const preferredBranch =
      availableBranches.find((product) => product.branchId === preselectedBranchId) ??
      availableBranches.find((product) => product.id === preselectedProduct?.id) ??
      availableBranches.find((product) => product.branchId === preselectedProduct?.branchId) ??
      availableBranches.find((product) => product.active) ??
      availableBranches[0] ??
      null;

    form.setValue("branchId", preferredBranch?.branchId ?? null);
    form.setValue("productId", preferredBranch?.id ?? "");
  }, [selectedGroup, availableBranches, form, preselectedProduct, preselectedBranchId]);

  useEffect(() => {
    if (!selectedBranchProduct) return;
    form.setValue("productId", selectedBranchProduct.id);
  }, [selectedBranchProduct, form]);

  useEffect(() => {
    if (!selectedBranchProduct || selectedReason !== "compra") {
      return;
    }

    form.setValue("purchasePrice", selectedBranchProduct.purchasePrice ?? 0);
    form.setValue("salePrice", selectedBranchProduct.salePrice ?? 0);
  }, [selectedBranchProduct, selectedReason, form]);

  useEffect(() => {
    if (!open) {
      setProductSearch("");
      form.reset({
        productId: "",
        quantity: 0,
        purchasePrice: undefined,
        salePrice: undefined,
        paymentMethod: "efectivo",
        reason: "",
        notes: "",
        userId: user?.id || "",
        branchId: null,
      });
    }
  }, [open, form, user]);

  async function onSubmit(data: StockEntryFormData) {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/stock-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Error al registrar entrada de stock");
      }

      toast.success("Entrada de stock registrada correctamente");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al registrar entrada de stock",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const projectedStock =
    (selectedBranchProduct?.stock ?? 0) + (form.watch("quantity") || 0);

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Entrada de Stock"
      description="Selecciona una ficha comercial y luego la sucursal donde ingresara el stock."
      icon={<ArrowDownToLine className="h-5 w-5" />}
      maxWidth="3xl"
      isSubmitting={isSubmitting}
      submitLabel="Registrar Entrada"
      onCancel={() => onOpenChange(false)}
      formId="stock-entry-form"
    >
      <Form {...form}>
        <form
          id="stock-entry-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
        >
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <div className="space-y-2">
                <FormLabel className="flex items-center gap-2 text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  <Package className="h-3.5 w-3.5" />
                  Ficha comercial
                </FormLabel>
                <Select
                  value={selectedGroupId}
                  onValueChange={(value) => setSelectedGroupId(value)}
                  disabled={isLoadingProducts || !!preselectedProduct}
                >
                  <SelectTrigger className="w-full rounded-full h-11 border-dashed bg-transparent focus:ring-0">
                    <SelectValue placeholder="Selecciona un producto" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredProducts.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <FormField
                control={form.control}
                name="branchId"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="flex items-center gap-2 text-sm font-medium text-muted-foreground uppercase tracking-wider">
                      <Building2 className="h-3.5 w-3.5" />
                      Sucursal destino
                    </FormLabel>
                    <Select
                      value={field.value ?? ""}
                      onValueChange={(value) => field.onChange(value)}
                      disabled={!selectedGroup || availableBranches.length === 0 || !!preselectedProduct}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full rounded-full h-11 border-dashed bg-transparent focus:ring-0">
                          <SelectValue placeholder="Selecciona la sucursal" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableBranches.map((branchProduct) => (
                          <SelectItem
                            key={branchProduct.id}
                            value={branchProduct.branchId ?? branchProduct.id}
                          >
                            {branchProduct.branchName ?? "Sin sucursal"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />


            </div>

            <div className="flex flex-col justify-center space-y-6 border-l pl-8 dark:border-white/10">
              <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Stock Empresa</p>
                  <p className="text-3xl font-black text-foreground">
                    {selectedGroup?.totalStock ?? selectedGroup?.stock ?? 0}
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground lowercase">{selectedGroup?.unit ?? ""}</span>
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">P. Venta</p>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {selectedGroup ? formatCurrency(selectedGroup.salePrice) : "-"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Stock en {selectedBranchProduct?.branchName ?? "Sede"}</p>
                  <p className="text-2xl font-bold text-foreground">
                    {selectedBranchProduct?.stock ?? 0}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Proyección</p>
                  <p className="text-2xl font-bold text-primary">
                    {projectedStock}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <input type="hidden" {...form.register("productId")} />
          <input type="hidden" {...form.register("userId")} value={user?.id || ""} />

          <div className={`grid gap-4 ${selectedReason === "transferencia" ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"}`}>
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">Cantidad</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={-999999}
                      className="w-full rounded-full h-12 text-center text-xl font-bold"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      onFocus={(e) => e.target.select()}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">Motivo</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full h-12 rounded-full">
                        <SelectValue placeholder="Motivo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="compra">Compra / Adquisicion</SelectItem>
                      <SelectItem value="devolucion">Devolucion</SelectItem>
                      <SelectItem value="descuento">Descuento de stock</SelectItem>
                      <SelectItem value="ajuste">Ajuste de inventario</SelectItem>
                      <SelectItem value="transferencia">Transferencia</SelectItem>
                      <SelectItem value="otro">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedReason === "transferencia" && (
              <FormField
                control={form.control}
                name="originBranchId"
                render={({ field }) => (
                  <FormItem className="animate-in fade-in slide-in-from-right-2">
                    <FormLabel className="text-base font-semibold text-amber-600">Origen</FormLabel>
                    <Select
                      value={field.value ?? ""}
                      onValueChange={(value) => field.onChange(value)}
                      disabled={!selectedGroup || availableBranches.length === 0}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full h-12 rounded-full border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
                          <SelectValue placeholder="¿De dónde?" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableBranches
                          .filter(b => (b.branchId ?? b.id) !== form.getValues("branchId"))
                          .map((branchProduct) => (
                            <SelectItem
                              key={branchProduct.id}
                              value={branchProduct.branchId ?? branchProduct.id}
                            >
                              {branchProduct.branchName ?? "Sin sucursal"} ({branchProduct.stock})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>

          {selectedReason === "compra" && (
            <div className="grid gap-4 md:grid-cols-3">
              <FormField
                control={form.control}
                name="purchasePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-semibold">Precio de compra</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="w-full rounded-full h-12"
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="salePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-semibold">Precio de venta</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="w-full rounded-full h-12"
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-semibold">Método de pago</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value ?? "efectivo"}>
                      <FormControl>
                        <SelectTrigger className="w-full h-12 rounded-full">
                          <SelectValue placeholder="Método de pago" />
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
          )}

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-semibold">Notas</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Observaciones adicionales..."
                    className="min-h-[80px] rounded-xl"
                    {...field}
                    value={field.value || ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
            <div className="shrink-0 rounded-full bg-primary/10 p-1.5">
              <UserIcon className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Responsable</p>
              <p className="truncate font-medium">
                {user?.firstName} {user?.lastName}
              </p>
            </div>
          </div>
        </form>
      </Form>
    </ModalLayout>
  );
}
