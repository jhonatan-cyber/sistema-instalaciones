"use client";

import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { ModalLayout } from "@/components/ui/modal-layout";
import { DollarSign, MapPin, Phone, Mail, Building2, History, Loader2 } from "lucide-react";
import type { Supplier } from "@/lib/types";
import {
  capitalizeWords,
  formatCurrency,
  formatDate,
} from "@/lib/format-utils";
import { apiFetchJson } from "@/lib/api-config";

type PriceHistoryRow = {
  id: string;
  date: string;
  productName: string;
  productCode: string;
  branchName: string;
  quantity: number;
  price: number;
};

interface SupplierDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: Supplier | null;
  actions?: Array<{
    label: string;
    onClick?: () => void;
    type?: "button" | "submit";
    variant?:
      | "default"
      | "destructive"
      | "outline"
      | "secondary"
      | "ghost"
      | "link";
    disabled?: boolean;
    loading?: boolean;
    className?: string;
    form?: string;
  }>;
}

export function SupplierDetailsDialog({
  open,
  onOpenChange,
  supplier,
  actions,
}: SupplierDetailsDialogProps) {
  const [history, setHistory] = useState<PriceHistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (!open || !supplier) return;
    setHistoryLoading(true);
    apiFetchJson<PriceHistoryRow[]>(`/api/suppliers/${supplier.id}/price-history`)
      .then(setHistory)
      .catch(() => setHistory([]))
      .finally(() => setHistoryLoading(false));
  }, [open, supplier]);

  if (!supplier) return null;

  const isActive = supplier.active;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={capitalizeWords(supplier.name)}
      description="Detalles del proveedor"
      icon={<Building2 className="h-5 w-5" />}
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      actions={
        actions || [
          {
            label: "Cerrar",
            onClick: () => onOpenChange(false),
            variant: "outline",
            className: "min-w-[120px] rounded-full",
          },
        ]
      }
    >
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Estado</span>
          <Badge
            className={
              isActive
                ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                : "bg-slate-100 text-slate-700 border border-slate-200"
            }
          >
            {isActive ? "Activo" : "Inactivo"}
          </Badge>
        </div>

        {supplier.email && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-4 w-4" />
              <span>Email</span>
            </div>
            <span className="text-right">{supplier.email}</span>
          </div>
        )}

        {supplier.phone && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="h-4 w-4" />
              <span>Teléfono</span>
            </div>
            <span>{supplier.phone}</span>
          </div>
        )}

        {supplier.address && (
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>Dirección</span>
            </div>
            <span className="text-right max-w-[230px]">
              {capitalizeWords(supplier.address)}
            </span>
          </div>
        )}

        {supplier.company && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Building2 className="h-4 w-4" />
              <span>Empresa</span>
            </div>
            <span className="text-right max-w-[230px]">
              {capitalizeWords(supplier.company)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <DollarSign className="h-4 w-4" />
            <span>Total Compras</span>
          </div>
          <span className="font-semibold">
            {formatCurrency(supplier.totalPurchases)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground pt-2 border-t mt-2">
          <span>Creado el</span>
          <span>{formatDate(supplier.createdAt)}</span>
        </div>

        <section className="space-y-2 border-t pt-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <History className="h-4 w-4" /> Historial de precios
          </h3>
          {historyLoading ? (
            <div className="flex items-center justify-center py-6 text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Cargando</div>
          ) : history.length === 0 ? (
            <p className="rounded-lg bg-muted/40 p-4 text-center text-xs text-muted-foreground">Sin compras recibidas o pagadas.</p>
          ) : (
            <div className="max-h-64 overflow-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted"><tr><th className="p-2 text-left">Producto</th><th className="p-2 text-right">Cantidad</th><th className="p-2 text-right">Precio</th><th className="p-2 text-right">Fecha</th></tr></thead>
                <tbody className="divide-y">
                  {history.map((row) => (
                    <tr key={row.id}>
                      <td className="p-2"><span className="font-medium">{row.productName}</span><span className="block text-muted-foreground">{row.productCode} · {row.branchName}</span></td>
                      <td className="p-2 text-right">{row.quantity}</td>
                      <td className="p-2 text-right font-medium">{formatCurrency(row.price)}</td>
                      <td className="whitespace-nowrap p-2 text-right text-muted-foreground">{formatDate(row.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </ModalLayout>
  );
}
