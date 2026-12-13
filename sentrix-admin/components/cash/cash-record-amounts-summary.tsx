import { formatCurrency } from "@/lib/format-utils";
import {
  Building2,
  Calculator,
  Receipt,
  TrendingDown,
  Wallet,
} from "lucide-react";

interface CashRecordAmountsSummaryProps {
  totalIncome: number;
  totalExpenses: number;
  totalPurchases: number;
  cancelledAmount: number;
  finalBalance: number;
}

export function CashRecordAmountsSummary({
  totalIncome,
  totalExpenses,
  totalPurchases,
  cancelledAmount,
  finalBalance,
}: CashRecordAmountsSummaryProps) {
  return (
    <div className="mb-6">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <Wallet className="h-4 w-4" /> Resumen de Montos
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-blue-50/50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-900">
          <div className="flex items-center text-blue-600 dark:text-blue-400 text-xs uppercase font-semibold mb-2">
            <Calculator className="mr-1 h-3 w-3 shrink-0" />
            <span className="truncate">Ingresos</span>
          </div>
          <p className="font-bold text-lg text-blue-700 dark:text-blue-300">
            {formatCurrency(totalIncome)}
          </p>
        </div>
        <div className="p-4 bg-orange-50/50 dark:bg-orange-950/30 rounded-lg border border-orange-200 dark:border-orange-900">
          <div className="flex items-center text-orange-600 dark:text-orange-400 text-xs uppercase font-semibold mb-2">
            <Receipt className="mr-1 h-3 w-3 shrink-0" />
            <span className="truncate">Gastos</span>
          </div>
          <p className="font-bold text-lg text-orange-700 dark:text-orange-300">
            {formatCurrency(totalExpenses)}
          </p>
        </div>
        <div className="p-4 bg-yellow-50/50 dark:bg-yellow-950/30 rounded-lg border border-yellow-200 dark:border-yellow-900">
          <div className="flex items-center text-yellow-600 dark:text-yellow-400 text-xs uppercase font-semibold mb-2">
            <Building2 className="mr-1 h-3 w-3 shrink-0" />
            <span className="truncate">Compras</span>
          </div>
          <p className="font-bold text-lg text-yellow-700 dark:text-yellow-300">
            {formatCurrency(totalPurchases)}
          </p>
        </div>
        <div className="p-4 bg-red-50/50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900">
          <div className="flex items-center text-red-600 dark:text-red-400 text-xs uppercase font-semibold mb-2">
            <TrendingDown className="mr-1 h-3 w-3 shrink-0" />
            <span className="truncate">Ventas Canceladas</span>
          </div>
          <p className="font-bold text-lg text-red-700 dark:text-red-300">
            {formatCurrency(cancelledAmount)}
          </p>
        </div>
        <div className="p-4 bg-green-50/50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-900 lg:col-span-4 sm:col-span-2">
          <div className="flex items-center text-green-600 dark:text-green-400 text-xs uppercase font-semibold mb-2">
            <Wallet className="mr-1 h-3 w-3 shrink-0" />
            <span className="truncate">Saldo Neto Final</span>
          </div>
          <p className="font-bold text-lg text-green-700 dark:text-green-300">
            {formatCurrency(finalBalance)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            = Efectivo + QR + Tarjeta + Transferencia
          </p>
        </div>
      </div>
    </div>
  );
}
