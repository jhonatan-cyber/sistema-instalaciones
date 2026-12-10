"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  Building,
  Check,
  ChevronsUpDown,
  Package,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalLayout } from "@/components/ui/modal-layout";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetchJson } from "@/lib/api-config";
import type { Branch, Product } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CreateTransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface TransferItem {
  productId: string;
  catalogProductId: string;
  name: string;
  code: string;
  quantity: number;
  maxStock: number;
}

export function CreateTransferDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateTransferDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [fromBranchId, setFromBranchId] = useState("");
  const [toBranchId, setToBranchId] = useState("");
  const [items, setItems] = useState<TransferItem[]>([]);
  const [foundProducts, setFoundProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [productSearchInput, setProductSearchInput] = useState("");
  const [productDropdownBoundary, setProductDropdownBoundary] = useState<HTMLElement | null>(null);
  const productTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) {
      setFromBranchId("");
      setToBranchId("");
      setItems([]);
      setFoundProducts([]);
      setSelectedProductId("");
      setProductSearchOpen(false);
      setProductSearchInput("");
      setProductsError(null);
      setNotes("");
      return;
    }

    const fetchBranches = async () => {
      try {
        const data = await apiFetchJson<Branch[]>("/api/branches");
        const availableBranches = Array.isArray(data) ? data : [];
        setBranches(availableBranches);

        const warehouse = availableBranches.find((branch) => branch.type === "warehouse");
        if (warehouse) {
          setFromBranchId(warehouse.id);
        }
      } catch {
        toast.error("Error al cargar ubicaciones");
      }
    };

    fetchBranches();
  }, [open]);

  const fromBranch = useMemo(
    () => branches.find((branch) => branch.id === fromBranchId) ?? null,
    [branches, fromBranchId],
  );
  const toBranch = useMemo(
    () => branches.find((branch) => branch.id === toBranchId) ?? null,
    [branches, toBranchId],
  );
  const totalUnits = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const loadProductsByOrigin = useCallback(async () => {
    if (!fromBranchId) {
      setFoundProducts([]);
      setSelectedProductId("");
      setProductsError(null);
      return;
    }

    try {
      setIsLoadingProducts(true);
      setProductsError(null);
      const data = await apiFetchJson<{ data: Product[] }>(
        `/api/products?branchId=${fromBranchId}&limit=300`,
      );
      const productsWithStock = (data?.data || []).filter(
        (product) => Number(product.stock || 0) > 0,
      );
      setFoundProducts(productsWithStock);
      setSelectedProductId("");
      setProductSearchInput("");
    } catch (error) {
      setFoundProducts([]);
      setProductsError(error instanceof Error ? error.message : "No se pudo cargar productos");
    } finally {
      setIsLoadingProducts(false);
    }
  }, [fromBranchId]);

  useEffect(() => {
    void loadProductsByOrigin();
  }, [loadProductsByOrigin]);

  useEffect(() => {
    const trigger = productTriggerRef.current;
    if (!trigger) return;
    const modalRoot = trigger.closest('[data-slot="dialog-content"], [role="dialog"]') as HTMLElement | null;
    setProductDropdownBoundary(modalRoot);
  }, [open]);

  const addItem = (product: Product) => {
    if (items.some((item) => item.productId === product.id)) {
      toast.warning("El producto ya esta agregado");
      return;
    }

    const catalogProductId = product.catalogProductId;

    if (!catalogProductId) {
      toast.error("Este producto no tiene referencia de catalogo y no se puede transferir");
      return;
    }

    if (product.stock <= 0) {
      toast.error("No hay stock disponible para transferir");
      return;
    }

    setItems((current) => [
      ...current,
      {
        productId: product.id,
        catalogProductId,
        name: product.name,
        code: product.code,
        quantity: 1,
        maxStock: product.stock,
      },
    ]);
    setSelectedProductId("");
  };

  const removeItem = (productId: string) => {
    setItems((current) => current.filter((item) => item.productId !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setItems((current) =>
      current.map((item) => {
        if (item.productId !== productId) {
          return item;
        }

        const nextQuantity = Number.isFinite(quantity)
          ? Math.max(1, Math.min(quantity, item.maxStock))
          : 1;

        return { ...item, quantity: nextQuantity };
      }),
    );
  };

  const swapBranches = () => {
    setFromBranchId(toBranchId);
    setToBranchId(fromBranchId);
    setItems([]);
    setFoundProducts([]);
    setSelectedProductId("");
    setProductSearchOpen(false);
    setProductSearchInput("");
    setProductsError(null);
  };

  const handleSubmit = async () => {
    if (!fromBranchId || !toBranchId || items.length === 0) {
      toast.error("Completa origen, destino y al menos un producto");
      return;
    }

    if (fromBranchId === toBranchId) {
      toast.error("El origen y el destino no pueden ser iguales");
      return;
    }

    try {
      setIsLoading(true);
      await apiFetchJson("/api/stock-transfers", {
        method: "POST",
        body: JSON.stringify({
          fromBranchId,
          toBranchId,
          notes,
          items: items.map((item) => ({
            productId: item.productId,
            catalogProductId: item.catalogProductId,
            quantity: item.quantity,
          })),
        }),
      });

      toast.success("Transferencia realizada con exito");
      onSuccess();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al realizar la transferencia");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Nueva transferencia de stock"
      description="Prepara el traslado entre ubicaciones y valida cantidades antes de confirmar."
      icon={<Package className="h-5 w-5" />}
      maxWidth="4xl"
      isSubmitting={isLoading}
      submitLabel="Confirmar transferencia"
      onSubmit={handleSubmit}
    >
      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-2xl border border-border/60 bg-muted/25 p-4">
            <Label className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Building className="h-4 w-4" />
              Origen
            </Label>
            <Select
              value={fromBranchId}
              onValueChange={(value) => {
                setFromBranchId(value);
                setItems([]);
                setFoundProducts([]);
                setSelectedProductId("");
                setProductSearchOpen(false);
                setProductSearchInput("");
                setProductsError(null);
              }}
            >
              <SelectTrigger className="rounded-xl bg-background">
                <SelectValue placeholder="Selecciona origen" />
              </SelectTrigger>
              <SelectContent>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.name} {branch.type === "warehouse" ? "(Deposito)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-3 text-xs text-muted-foreground">
              {fromBranch ? `Se buscara stock disponible en ${fromBranch.name}.` : "Elige desde donde saldra el inventario."}
            </p>
          </div>

          <div className="flex items-center justify-center">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Intercambiar sucursales"
              className="h-11 w-11 rounded-full"
              onClick={swapBranches}
              disabled={!fromBranchId && !toBranchId}
              title="Intercambiar origen y destino"
            >
              <ArrowRightLeft className="h-4 w-4" />
            </Button>
          </div>

          <div className="rounded-2xl border border-border/60 bg-muted/25 p-4">
            <Label className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Building className="h-4 w-4" />
              Destino
            </Label>
            <Select value={toBranchId} onValueChange={setToBranchId}>
              <SelectTrigger className="rounded-xl bg-background">
                <SelectValue placeholder="Selecciona destino" />
              </SelectTrigger>
              <SelectContent>
                {branches
                  .filter((branch) => branch.id !== fromBranchId)
                  .map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name} {branch.type === "warehouse" ? "(Deposito)" : ""}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <p className="mt-3 text-xs text-muted-foreground">
              {toBranch ? `El stock se acreditara en ${toBranch.name}.` : "Elige hacia donde se movera el inventario."}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border/60 bg-background p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Productos</p>
            <p className="mt-2 text-2xl font-semibold">{items.length}</p>
            <p className="text-sm text-muted-foreground">Referencias incluidas en la transferencia</p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-background p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Unidades</p>
            <p className="mt-2 text-2xl font-semibold">{totalUnits}</p>
            <p className="text-sm text-muted-foreground">Cantidad total preparada para mover</p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-background p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Ruta</p>
            <p className="mt-2 text-sm font-medium">
              {fromBranch?.name ?? "Origen"} <span className="text-muted-foreground">{"->"}</span> {toBranch?.name ?? "Destino"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Resumen operativo del traslado actual</p>
          </div>
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-semibold">Agregar productos</Label>
          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <Popover
              open={productSearchOpen}
              onOpenChange={setProductSearchOpen}
            >
              <PopoverTrigger asChild>
                <Button
                  ref={productTriggerRef}
                  type="button"
                  variant="outline"
                  role="combobox"
                  disabled={!fromBranchId || isLoadingProducts || foundProducts.length === 0}
                  className={cn(
                    "h-11 w-full justify-between rounded-xl border-border/60 bg-background px-3 font-normal",
                    !selectedProductId && "text-muted-foreground",
                  )}
                >
                  <span className="truncate text-left">
                    {selectedProductId
                      ? (() => {
                          const selectedProduct = foundProducts.find((product) => product.id === selectedProductId);
                          return selectedProduct
                            ? `${selectedProduct.code} - ${selectedProduct.name} (Stock: ${selectedProduct.stock})`
                            : "Selecciona un producto";
                        })()
                      : !fromBranchId
                        ? "Selecciona primero un origen"
                        : isLoadingProducts
                          ? "Cargando productos..."
                          : foundProducts.length === 0
                            ? "Sin productos con stock en origen"
                            : "Selecciona un producto"}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-[var(--radix-popover-trigger-width)] max-h-[min(var(--radix-popover-content-available-height),24rem)] overflow-hidden p-0"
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
                    placeholder="Buscar por nombre, codigo o marca..."
                    value={productSearchInput}
                    onValueChange={setProductSearchInput}
                  />
                  <CommandList className="max-h-[calc(min(var(--radix-popover-content-available-height),24rem)-44px)] overflow-y-auto overscroll-contain touch-pan-y">
                    <CommandEmpty>No hay productos con stock disponible.</CommandEmpty>
                    <CommandGroup>
                      {foundProducts
                        .filter((product) => {
                          const term = productSearchInput.trim().toLowerCase();
                          if (!term) return true;
                          return [product.name, product.code, product.brand]
                            .filter(Boolean)
                            .some((value) => String(value).toLowerCase().includes(term));
                        })
                        .map((product) => (
                          <CommandItem
                            key={product.id}
                            value={product.id}
                            onSelect={() => {
                              setSelectedProductId(product.id);
                              setProductSearchOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedProductId === product.id ? "opacity-100" : "opacity-0",
                              )}
                            />
                            <span className="truncate">
                              {product.code} - {product.name} (Stock: {product.stock})
                            </span>
                          </CommandItem>
                        ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <Button
              type="button"
              className="rounded-full"
              disabled={!selectedProductId}
              onClick={() => {
                const product = foundProducts.find((p) => p.id === selectedProductId);
                if (!product) return;
                addItem(product);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Agregar
            </Button>
          </div>
          {productsError ? (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">No se pudieron cargar productos.</p>
                <p className="text-amber-700/80">{productsError}</p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-2xl border border-border/60 bg-background shadow-sm">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead className="w-[140px]">Disponible</TableHead>
                <TableHead className="w-[160px]">Cantidad</TableHead>
                <TableHead className="w-[64px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-28 text-center text-muted-foreground">
                    Agrega productos desde el selector para preparar la transferencia.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.productId}>
                    <TableCell>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.code}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {item.maxStock}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={1}
                        max={item.maxStock}
                        value={item.quantity}
                        onChange={(event) => updateQuantity(item.productId, Number(event.target.value))}
                        className="h-10 rounded-xl"
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Quitar producto"
                        className="h-9 w-9 rounded-full text-red-500 hover:bg-red-50 hover:text-red-600"
                        onClick={() => removeItem(item.productId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-semibold">Notas y observaciones</Label>
          <Input
            placeholder="Motivo del traslado, responsable, referencia interna..."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="rounded-xl border-border/60"
          />
        </div>

        {items.length > 0 && (
          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">Revision previa al envio</p>
              <p>
                Se descontaran {totalUnits} unidades de {fromBranch?.name ?? "origen"} y se sumaran en{" "}
                {toBranch?.name ?? "destino"} inmediatamente despues de confirmar.
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalLayout>
  );
}
