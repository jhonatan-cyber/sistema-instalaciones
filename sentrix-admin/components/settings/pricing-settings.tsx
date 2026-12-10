"use client";

import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { apiFetchJson } from "@/lib/api-config";
import { calculateCustomerPrice } from "@/lib/product-pricing";
import { usePermissions } from "@/hooks/use-permissions";

export function PricingSettings() {
  const { canEdit } = usePermissions();
  const mayEdit = canEdit("settings");
  const [multiplier, setMultiplier] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const queryClient = useQueryClient();
  useEffect(() => {
    let cancelled = false;
    apiFetchJson<{ data: { customerPriceMultiplier: number } }>(
      "/api/settings/pricing",
    )
      .then((result) => {
        if (!cancelled)
          setMultiplier(String(result.data.customerPriceMultiplier));
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
          toast.error("No se pudo cargar la configuración de precios");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const numericMultiplier = Number(multiplier.replace(",", "."));
  const valid =
    Number.isFinite(numericMultiplier) &&
    numericMultiplier > 0 &&
    numericMultiplier <= 9999.9999;
  const save = useCallback(async () => {
    if (loading || saving || loadFailed || !mayEdit) return;
    if (!valid) {
      toast.error("Ingresa un multiplicador positivo");
      return;
    }
    setSaving(true);
    try {
      await apiFetchJson("/api/settings/pricing", {
        method: "PATCH",
        body: JSON.stringify({ customerPriceMultiplier: numericMultiplier }),
      });
      await queryClient.invalidateQueries();
      toast.success(
        "Multiplicador guardado. Los precios de cliente se actualizaron.",
      );
    } catch {
      toast.error(
        "No se pudo guardar. Verifica tus permisos y usa hasta cuatro decimales.",
      );
    } finally {
      setSaving(false);
    }
  }, [
    loading,
    saving,
    loadFailed,
    valid,
    numericMultiplier,
    queryClient,
    mayEdit,
  ]);
  useEffect(() => {
    const listener = () => {
      void save();
    };
    window.addEventListener("settings-save-all", listener);
    return () => window.removeEventListener("settings-save-all", listener);
  }, [save]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Precios de productos</CardTitle>
        <CardDescription>
          Precio de cliente = precio de instalador × multiplicador. El precio de
          venta existente es el precio de instalador.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 max-w-sm">
          <Label htmlFor="customer-price-multiplier">
            Multiplicador del precio de cliente
          </Label>
          <Input
            id="customer-price-multiplier"
            inputMode="decimal"
            value={multiplier}
            onChange={(event) => setMultiplier(event.target.value)}
            disabled={loading || saving || loadFailed || !mayEdit}
            placeholder="1.2"
          />
          <p className="text-sm text-muted-foreground">
            Ejemplo: instalador Bs 100.00 → cliente Bs{" "}
            {valid
              ? calculateCustomerPrice(100, numericMultiplier).toFixed(2)
              : "—"}
            .
          </p>
        </div>
        <Button
          onClick={() => void save()}
          disabled={loading || saving || loadFailed || !valid || !mayEdit}
        >
          {saving ? "Guardando..." : "Guardar precios"}
        </Button>
      </CardContent>
    </Card>
  );
}
