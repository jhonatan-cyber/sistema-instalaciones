"use client";

import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/format-utils";

export interface SalePaymentValue {
  method: string;
  amount: number;
}

interface PaymentMethodsFieldProps {
  value: SalePaymentValue[];
  onChange: (payments: SalePaymentValue[]) => void;
  total: number;
}

const PAYMENT_METHODS: Array<{ value: string; label: string }> = [
  { value: "efectivo", label: "Efectivo" },
  { value: "transferencia", label: "Transferencia" },
  { value: "tarjeta", label: "Tarjeta" },
  { value: "qr", label: "QR" },
];

const SUM_TOLERANCE = 0.01;

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

export function PaymentMethodsField({
  value,
  onChange,
  total,
}: PaymentMethodsFieldProps) {
  const [cashTendered, setCashTendered] = useState(0);
  const payments = Array.isArray(value) ? value : [];
  const assigned = round2(
    payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0),
  );
  const remaining = round2(total - assigned);
  const activePayments = payments.filter(
    (payment) => Number(payment.amount) > 0,
  );
  const isCashOnly =
    activePayments.length === 1 && activePayments[0].method === "efectivo";
  const changeDue = isCashOnly ? round2(Math.max(0, cashTendered - total)) : 0;

  useEffect(() => {
    if (isCashOnly)
      setCashTendered((current) => Math.max(current, round2(total)));
  }, [isCashOnly, total]);

  // Si no hay ningún método asignado (p. ej. al abrir el formulario o al
  // cambiar el total), dejar efectivo con el total por defecto.
  useEffect(() => {
    const active = payments.filter((payment) => Number(payment.amount) > 0);

    if (total <= 0) {
      if (active.length > 0) {
        onChange(payments.map((payment) => ({ ...payment, amount: 0 })));
      }
      return;
    }

    if (active.length === 0) {
      onChange([{ method: "efectivo", amount: round2(total) }]);
      return;
    }

    if (active.length === 1) {
      const current = Number(active[0].amount) || 0;
      if (Math.abs(current - total) > SUM_TOLERANCE) {
        onChange(
          payments.map((payment) =>
            payment.method === active[0].method
              ? { ...payment, amount: round2(total) }
              : payment,
          ),
        );
      }
      return;
    }

    const assignedTotal = active.reduce(
      (sum, payment) => sum + (Number(payment.amount) || 0),
      0,
    );
    if (Math.abs(assignedTotal - total) > SUM_TOLERANCE && assignedTotal > 0) {
      let assigned = 0;
      const lastMethod = active[active.length - 1].method;
      const next = payments.map((payment) => {
        if (Number(payment.amount) <= 0) return payment;
        const isLast = payment.method === lastMethod;
        const amount = isLast
          ? round2(total - assigned)
          : round2((Number(payment.amount) / assignedTotal) * total);
        assigned += amount;
        return { ...payment, amount: Math.max(0, amount) };
      });
      onChange(next);
    }
  }, [total]);

  const toggleMethod = (method: string, checked: boolean) => {
    const active = payments.filter((p) => Number(p.amount) > 0);
    const isActive = active.some((p) => p.method === method);

    if (checked && !isActive) {
      if (
        active.length === 1 &&
        Math.abs(Number(active[0].amount) - total) <= SUM_TOLERANCE
      ) {
        onChange([{ method, amount: round2(total) }]);
        return;
      }

      const otherSum = active
        .filter((p) => p.method !== method)
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const available = round2(total - otherSum);
      if (available <= 0) {
        return;
      }
      onChange([...active, { method, amount: available }]);
    } else if (!checked && isActive) {
      // No permitir quedar sin métodos: si es el único activo, se mantiene
      if (active.length <= 1) {
        return;
      }
      onChange(active.filter((p) => p.method !== method));
    }
  };

  const changeAmount = (method: string, rawValue: string) => {
    const parsed = parseFloat(rawValue);
    const amount = Number.isNaN(parsed) ? 0 : parsed;
    const otherSum = payments
      .filter((p) => p.method !== method && Number(p.amount) > 0)
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const maxAllowed = round2(Math.max(0, total - otherSum));
    const clamped = round2(Math.min(amount, maxAllowed));
    const next = payments.map((p) =>
      p.method === method ? { ...p, amount: clamped } : p,
    );
    onChange(next);
  };

  const methodsMatch = total === 0 || Math.abs(remaining) <= SUM_TOLERANCE;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {PAYMENT_METHODS.map(({ value: method, label }) => {
          const payment = payments.find((p) => p.method === method);
          const checked = !!payment && Number(payment.amount) > 0;
          return (
            <div
              key={method}
              className="flex min-w-0 items-center gap-2 border-b py-2"
              data-testid={`payment-method-${method}`}
            >
              <Checkbox
                id={`payment-${method}`}
                checked={checked}
                onCheckedChange={(next) => toggleMethod(method, next === true)}
                disabled={total <= 0}
              />
              <label
                htmlFor={`payment-${method}`}
                className="min-w-0 flex-1 cursor-pointer select-none truncate text-sm font-medium"
              >
                {label}
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                disabled={!checked}
                value={checked ? String(payment?.amount ?? "") : ""}
                placeholder="0.00"
                data-testid={`payment-amount-${method}`}
                className="h-9 w-24 rounded-full text-right sm:w-28"
                onChange={(e) => changeAmount(method, e.target.value)}
              />
            </div>
          );
        })}
      </div>

      {isCashOnly && (
        <div className="grid grid-cols-2 gap-3 border-t pt-3">
          <label htmlFor="cash-tendered" className="text-sm font-medium">
            Efectivo recibido
          </label>
          <Input
            id="cash-tendered"
            aria-label="Efectivo recibido"
            type="number"
            min={total}
            step="0.01"
            value={cashTendered || ""}
            onChange={(event) =>
              setCashTendered(Math.max(0, Number(event.target.value) || 0))
            }
            className="h-9 rounded-full text-right"
          />
          <span className="text-sm text-muted-foreground">Cambio</span>
          <output
            aria-live="polite"
            aria-label={`Cambio: ${formatCurrency(changeDue)}`}
            className="text-right text-sm font-semibold text-emerald-700 dark:text-emerald-400"
          >
            {formatCurrency(changeDue)}
          </output>
        </div>
      )}

      <div className="flex items-center justify-between text-xs px-1 pt-1">
        <span className="text-muted-foreground">
          Asignado:{" "}
          <span className="font-medium text-foreground">
            {formatCurrency(assigned)}
          </span>{" "}
          de {formatCurrency(total)}
        </span>
        {methodsMatch ? (
          <span className="text-emerald-600 font-medium">Completo</span>
        ) : (
          <span className="text-amber-600 font-medium">
            {remaining > 0
              ? `Faltan ${formatCurrency(remaining)}`
              : `Sobran ${formatCurrency(Math.abs(remaining))}`}
          </span>
        )}
      </div>
    </div>
  );
}
