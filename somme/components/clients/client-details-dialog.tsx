"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DollarSign,
  MapPin,
  Phone,
  IdCard,
  User,
  ShoppingCart,
  FileText,
  Wrench,
  Calendar,
  TrendingUp,
  Clock,
} from "lucide-react";
import type { Client } from "@/lib/types";
import { capitalizeWords, formatCurrency, formatDate } from "@/lib/format-utils";

interface ClientProfileSale {
  id: string;
  date: string;
  total: number;
  status: string;
  paymentMethod: string;
  branchId: string | null;
  branch: { name: string } | null;
  installationStatus: string;
}

interface ClientProfileQuotation {
  id: string;
  date: string;
  total: number;
  status: string;
  validUntil: string;
  convertedToSaleId: string | null;
}

interface ClientProfileInstallation {
  id: string;
  scheduledAt: string;
  status: string;
  completedAt: string | null;
  serviceType: string;
  sale: { id: string; total: number } | null;
}

interface ClientProfileSummary {
  totalSales: number;
  totalQuotations: number;
  convertedQuotations: number;
  totalInstallationCost: number;
  pendingInstallations: number;
  completedInstallations: number;
}

interface ClientProfileData extends Client {
  sales: ClientProfileSale[];
  quotations: ClientProfileQuotation[];
  installations: ClientProfileInstallation[];
  summary: ClientProfileSummary;
}

interface ClientDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client | null;
  actions?: Array<{
    label: string;
    onClick?: () => void;
    type?: "button" | "submit";
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
    disabled?: boolean;
    loading?: boolean;
    className?: string;
    form?: string;
  }>;
}

function formatDateShort(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completada: "bg-emerald-100 text-emerald-700 border border-emerald-200",
    pagada: "bg-emerald-100 text-emerald-700 border border-emerald-200",
    activa: "bg-blue-100 text-blue-700 border border-blue-200",
    pendiente: "bg-amber-100 text-amber-700 border border-amber-200",
    cancelada: "bg-red-100 text-red-700 border border-red-200",
    vencida: "bg-red-100 text-red-700 border border-red-200",
  };
  return (
    <Badge className={styles[status] ?? "bg-slate-100 text-slate-700 border border-slate-200"}>
      {status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " ")}
    </Badge>
  );
}

export function ClientDetailsDialog({ open, onOpenChange, client, actions }: ClientDetailsDialogProps) {
  const [profile, setProfile] = useState<ClientProfileData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && client?.id) {
      setLoading(true);
      fetch(`/api/clients/${client.id}/profile`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => setProfile(data))
        .catch(() => setProfile(null))
        .finally(() => setLoading(false));
    } else if (!open) {
      setProfile(null);
    }
  }, [open, client?.id]);

  if (!client) return null;

  const isActive = client.active;
  const summary = profile?.summary;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={`${capitalizeWords(client.firstName)} ${capitalizeWords(client.lastName)}`}
      description="Ficha 360° del cliente"
      icon={<User className="h-5 w-5" />}
      maxWidth="lg"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      actions={actions || [
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          className: "min-w-[120px] rounded-full",
        },
      ]}
    >
      <Tabs defaultValue="info" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="info" className="text-xs">
            <User className="h-3.5 w-3.5 mr-1" />
            Info
          </TabsTrigger>
          <TabsTrigger value="sales" className="text-xs">
            <ShoppingCart className="h-3.5 w-3.5 mr-1" />
            Ventas {summary ? `(${summary.totalSales})` : ""}
          </TabsTrigger>
          <TabsTrigger value="quotations" className="text-xs">
            <FileText className="h-3.5 w-3.5 mr-1" />
            Cotizaciones {summary ? `(${summary.totalQuotations})` : ""}
          </TabsTrigger>
          <TabsTrigger value="installations" className="text-xs">
            <Wrench className="h-3.5 w-3.5 mr-1" />
            Instal.
          </TabsTrigger>
        </TabsList>

        {/* Tab: Info General */}
        <TabsContent value="info" className="space-y-3 text-sm mt-3">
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

          {client.ci && (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <IdCard className="h-4 w-4" />
                <span>CI</span>
              </div>
              <span className="font-mono text-sm">{client.ci}</span>
            </div>
          )}

          {client.phone && (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" />
                <span>Teléfono</span>
              </div>
              <span>{client.phone}</span>
            </div>
          )}

          {client.address && (
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>Dirección</span>
              </div>
              <span className="text-right max-w-[230px]">
                {capitalizeWords(client.address)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>Total Compras</span>
            </div>
            <span className="font-semibold">
              {formatCurrency(client.totalPurchases)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>Deuda pendiente</span>
            </div>
            <span className="font-semibold">
              {formatCurrency(client.creditBalance ?? 0)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground pt-2 border-t mt-2">
            <span>Creado el</span>
            <span>{formatDate(client.createdAt)}</span>
          </div>

          {/* Summary Cards */}
          {summary && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t mt-2">
              <Card className="p-2 text-center">
                <p className="text-lg font-bold">{summary.totalSales}</p>
                <p className="text-[10px] text-muted-foreground">Ventas</p>
              </Card>
              <Card className="p-2 text-center">
                <p className="text-lg font-bold">{summary.totalQuotations}</p>
                <p className="text-[10px] text-muted-foreground">Cotizaciones</p>
              </Card>
              <Card className="p-2 text-center">
                <p className="text-lg font-bold">{summary.completedInstallations}</p>
                <p className="text-[10px] text-muted-foreground">Instalaciones</p>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Tab: Ventas */}
        <TabsContent value="sales" className="mt-3">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-4">Cargando...</p>
          ) : profile?.sales?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Sin ventas registradas</p>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {profile?.sales.map((sale) => (
                <Card key={sale.id} className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{formatCurrency(sale.total)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatDateShort(sale.date)}
                          {sale.branch && ` · ${sale.branch.name}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <StatusBadge status={sale.status} />
                      {sale.installationStatus !== "sin_instalacion" && (
                        <Badge variant="outline" className="text-[10px]">
                          <Wrench className="h-2.5 w-2.5 mr-0.5" />
                          {sale.installationStatus.replace(/_/g, " ")}
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab: Cotizaciones */}
        <TabsContent value="quotations" className="mt-3">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-4">Cargando...</p>
          ) : profile?.quotations?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Sin cotizaciones registradas</p>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {profile?.quotations.map((q) => (
                <Card key={q.id} className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{formatCurrency(q.total)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatDateShort(q.date)} · Vence: {formatDateShort(q.validUntil)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <StatusBadge status={q.status} />
                      {q.convertedToSaleId && (
                        <Badge className="bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px]">
                          <TrendingUp className="h-2.5 w-2.5 mr-0.5" />
                          Convertida
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab: Instalaciones */}
        <TabsContent value="installations" className="mt-3">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-4">Cargando...</p>
          ) : profile?.installations?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Sin instalaciones registradas</p>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {profile?.installations.map((inst) => (
                <Card key={inst.id} className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium capitalize">{inst.serviceType.replace(/_/g, " ")}</p>
                        <p className="text-[10px] text-muted-foreground">
                          <Calendar className="h-2.5 w-2.5 inline mr-0.5" />
                          {formatDateShort(inst.scheduledAt)}
                          {inst.completedAt && ` · Completada: ${formatDateShort(inst.completedAt)}`}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={inst.status} />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </ModalLayout>
  );
}
