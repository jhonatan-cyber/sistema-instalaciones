"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format-utils";
import { Banknote, DollarSign, CheckCircle, Clock } from "lucide-react";

interface PayrollsStatsProps {
  totalPayrolls: number;
  totalGross: number;
  totalNet: number;
  pendingCount: number;
  approvedCount: number;
  paidCount: number;
}

export function PayrollsStats({
  totalPayrolls,
  totalGross,
  totalNet,
  pendingCount,
  approvedCount,
  paidCount,
}: PayrollsStatsProps) {
  return (
    <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
      <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="pb-2 relative z-10">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
              <DollarSign className="h-5 w-5 text-primary" />
            </div>
            <div className="text-xs text-muted-foreground font-medium">
              Total
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-2xl font-bold text-primary">{formatCurrency(totalNet)}</div>
          <div className="text-sm text-muted-foreground">Neto a pagar</div>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="pb-2 relative z-10">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="text-xs text-muted-foreground font-medium text-emerald-600">
              Pagadas
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-2xl font-bold text-emerald-600">{paidCount}</div>
          <div className="text-sm text-muted-foreground">Completadas</div>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-amber-500/20 bg-gradient-to-br from-card to-amber-500/5 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="pb-2 relative z-10">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-amber-500/10 group-hover:bg-amber-500/20 transition-colors">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <div className="text-xs text-muted-foreground font-medium text-amber-600">
              Pendientes
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-2xl font-bold text-amber-600">{pendingCount + approvedCount}</div>
          <div className="text-sm text-muted-foreground">Por pagar</div>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-slate-500/20 bg-gradient-to-br from-card to-slate-500/5 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="pb-2 relative z-10">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-slate-500/10 group-hover:bg-slate-500/20 transition-colors">
              <Banknote className="h-5 w-5 text-slate-600" />
            </div>
            <div className="text-xs text-muted-foreground font-medium text-slate-600">
              Planillas
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-2xl font-bold text-slate-600">{totalPayrolls}</div>
          <div className="text-sm text-muted-foreground">Registradas</div>
        </CardContent>
      </Card>
    </div>
  );
}
