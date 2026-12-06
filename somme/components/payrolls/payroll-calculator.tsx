"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Calculator, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import type { User } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { formatCurrency } from "@/lib/format-utils";

interface PayrollCalculatorProps {
  onCreated: () => void;
}

interface CalculationResult {
  userId: string;
  userName: string;
  periodStart: string;
  periodEnd: string;
  attendanceSummary: {
    totalDays: number;
    daysPresent: number;
    daysAbsent: number;
    daysLate: number;
    daysPermission: number;
    daysSickLeave: number;
    totalHoursWorked: number;
    regularHours: number;
    overtimeHours: number;
  };
  calculation: {
    salaryType: string;
    monthlySalaryConfig?: number;
    baseSalary: number;
    hourlyRate: number;
    regularHours: number;
    hoursPay: number;
    overtimeHours: number;
    overtimeRate: number;
    overtimePay: number;
    salesCommissions: number;
    installCommissions: number;
    bonuses: number;
    grossPay: number;
    deductions: {
      tax: number;
      socialSecurity: number;
      total: number;
    };
    netPay: number;
  };
  settings: {
    standardHoursPerDay: number;
    standardDaysPerWeek: number;
    overtimeEnabled: boolean;
    overtimeMultiplier: number;
  };
}

export function PayrollCalculator({ onCreated }: PayrollCalculatorProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [periodStart, setPeriodStart] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [periodEnd, setPeriodEnd] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [isCalculating, setIsCalculating] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      try {
        const data = await apiFetchJson<User[]>("/api/users");
        setUsers(data);
      } catch (error) {
        }
    }
    fetchUsers();
  }, []);

  const handleCalculate = async () => {
    if (!userId) {
      toast.error("Selecciona un empleado");
      return;
    }
    setIsCalculating(true);
    try {
      const response = await apiFetchJson<CalculationResult>("/api/payrolls/calculate-from-attendance", {
        method: "POST",
        body: JSON.stringify({
          userId,
          periodStart,
          periodEnd,
        }),
      });
      setResult(response);
      toast.success("Cálculo generado desde asistencias", {
        description: `${response.attendanceSummary.daysPresent} días trabajados, ${response.attendanceSummary.totalHoursWorked.toFixed(1)} horas`,
      });
    } catch (error) {
      toast.error("Error al calcular planilla", {
        description: (error as Error).message || "Intenta nuevamente",
      });
    } finally {
      setIsCalculating(false);
    }
  };

  const handleCreate = async () => {
    if (!result) return;
    setIsCreating(true);
    try {
      await apiFetchJson("/api/payrolls", {
        method: "POST",
        body: JSON.stringify({
          userId: result.userId,
          periodStart: result.periodStart,
          periodEnd: result.periodEnd,
          baseSalary: result.calculation.baseSalary,
          hoursWorked: result.calculation.regularHours,
          hourlyRate: result.calculation.hourlyRate,
          overtimeHours: result.calculation.overtimeHours,
          overtimeRate: result.calculation.overtimeRate,
          salesCommissions: result.calculation.salesCommissions,
          installCommissions: result.calculation.installCommissions,
          bonuses: result.calculation.bonuses,
          deductions: result.calculation.deductions.total,
          grossPay: result.calculation.grossPay,
          netPay: result.calculation.netPay,
          type: result.calculation.salaryType === "monthly" ? "monthly" : "extra",
          status: "pending",
          description: `Generado desde asistencias: ${result.attendanceSummary.daysPresent} días trabajados, ${result.attendanceSummary.daysAbsent} faltas, ${result.attendanceSummary.daysLate} atrasos`,
        }),
      });
      toast.success("Planilla creada desde asistencias");
      setResult(null);
      onCreated();
    } catch (error) {
      toast.error("No se pudo crear la planilla", {
        description: (error as Error).message || "Intenta nuevamente",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader 
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between py-3 cursor-pointer hover:bg-primary/10 transition-colors gap-3"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Calculator className="h-4 w-4 text-primary flex-shrink-0" />
          <div className="min-w-0">
            <CardTitle className="text-sm sm:text-base font-semibold">
              Calculadora rápida
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Cálculo automático desde asistencias
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {isExpanded && (
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1 sm:flex-none rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                handleCalculate();
              }} 
              disabled={isCalculating}
            >
              {isCalculating ? (
                <>
                  <Loader2 className="mr-1 sm:mr-2 h-4 w-4 animate-spin" />
                  <span className="hidden xs:inline">Calculando...</span>
                  <span className="xs:hidden">...</span>
                </>
              ) : (
                <>
                  <Calculator className="mr-1 sm:mr-2 h-4 w-4" />
                  <span className="hidden xs:inline">Calcular</span>
                  <span className="xs:hidden">Calcular</span>
                </>
              )}
            </Button>
          )}
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          )}
        </div>
      </CardHeader>
      {isExpanded && (
        <CardContent className="space-y-3 pt-3">
        <div className="space-y-3">
          {/* Employee selector - full width */}
          <div>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger className="rounded-full">
                <SelectValue placeholder="Seleccionar empleado" />
              </SelectTrigger>
              <SelectContent>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.firstName} {user.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Date inputs - 2 columns on mobile */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Input
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="rounded-full"
                placeholder="Fecha inicio"
              />
            </div>
            <div>
              <Input
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="rounded-full"
                placeholder="Fecha fin"
              />
            </div>
          </div>
        </div>

        {result && (
          <div className="rounded-xl border p-4 space-y-3 bg-background">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">{result.userName}</span>
              <span className="text-xs text-muted-foreground capitalize">{result.calculation.salaryType}</span>
            </div>
            
            <div className="flex items-center justify-between pb-3 border-b">
              <span className="text-sm text-muted-foreground">Pago neto</span>
              <span className="text-2xl font-bold text-green-600">
                {formatCurrency(result.calculation.netPay)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-xs sm:text-sm text-muted-foreground">Ingreso bruto</p>
                <p className="text-base sm:text-lg font-semibold">{formatCurrency(result.calculation.grossPay)}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-xs sm:text-sm text-muted-foreground">Deducciones</p>
                <p className="text-base sm:text-lg font-semibold text-destructive">
                  {formatCurrency(result.calculation.deductions.total)}
                </p>
              </div>
            </div>

            {/* Desglose de Cálculo */}
            {result.calculation.salaryType === "monthly" && result.calculation.baseSalary > 0 && result.calculation.monthlySalaryConfig && (
              <div className="rounded-lg bg-green-50 dark:bg-green-950/30 p-3 space-y-2 text-sm border border-green-200 dark:border-green-800">
                <p className="font-semibold text-green-900 dark:text-green-100">Cálculo de Salario Base</p>
                <div className="space-y-1 text-xs">
                  <div className="flex flex-col xs:flex-row xs:justify-between gap-1">
                    <span className="text-muted-foreground">Salario mensual configurado:</span>
                    <span className="font-medium">{formatCurrency(result.calculation.monthlySalaryConfig)}</span>
                  </div>
                  <div className="flex flex-col xs:flex-row xs:justify-between gap-1">
                    <span className="text-muted-foreground">Tarifa por día (÷ 30):</span>
                    <span className="font-medium">{formatCurrency(result.calculation.monthlySalaryConfig / 30)}</span>
                  </div>
                  <div className="flex flex-col xs:flex-row xs:justify-between gap-1 border-t border-green-200 dark:border-green-800 pt-1 mt-1">
                    <span className="text-muted-foreground font-medium">Días trabajados × Tarifa:</span>
                    <span className="font-semibold text-green-700 break-all">{result.attendanceSummary.daysPresent} días × {formatCurrency(result.calculation.monthlySalaryConfig / 30)} = {formatCurrency(result.calculation.baseSalary)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-lg bg-blue-50 dark:bg-blue-950/30 p-3 space-y-2 text-sm">
              <p className="font-semibold text-blue-900 dark:text-blue-100">Resumen de Asistencia</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <p className="text-xs text-muted-foreground">Días trabajados</p>
                  <p className="font-semibold">{result.attendanceSummary.daysPresent}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Horas totales</p>
                  <p className="font-semibold">{result.attendanceSummary.totalHoursWorked.toFixed(1)}h</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-muted-foreground">Horas extra</p>
                  <p className="font-semibold text-orange-600">{result.attendanceSummary.overtimeHours.toFixed(1)}h</p>
                </div>
              </div>
              {(result.attendanceSummary.daysAbsent > 0 || result.attendanceSummary.daysLate > 0) && (
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 pt-2 border-t border-blue-200 dark:border-blue-800">
                  {result.attendanceSummary.daysAbsent > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground">Faltas</p>
                      <p className="font-semibold text-red-600">{result.attendanceSummary.daysAbsent}</p>
                    </div>
                  )}
                  {result.attendanceSummary.daysLate > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground">Atrasos</p>
                      <p className="font-semibold text-yellow-600">{result.attendanceSummary.daysLate}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Desglose de Ingresos */}
            {(result.calculation.overtimePay > 0 || result.calculation.salesCommissions > 0 || result.calculation.installCommissions > 0 || result.calculation.bonuses > 0) && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2 text-sm">
                <p className="font-semibold text-amber-900 dark:text-amber-100">Ingresos Adicionales</p>
                <div className="space-y-1 text-xs">
                  {result.calculation.overtimePay > 0 && (
                    <div className="flex flex-col xs:flex-row xs:justify-between gap-1">
                      <span className="text-muted-foreground">Horas extra ({result.attendanceSummary.overtimeHours.toFixed(1)}h × {formatCurrency(result.calculation.overtimeRate)}):</span>
                      <span className="font-medium">+{formatCurrency(result.calculation.overtimePay)}</span>
                    </div>
                  )}
                  {result.calculation.salesCommissions > 0 && (
                    <div className="flex flex-col xs:flex-row xs:justify-between gap-1">
                      <span className="text-muted-foreground">Comisiones de ventas:</span>
                      <span className="font-medium">+{formatCurrency(result.calculation.salesCommissions)}</span>
                    </div>
                  )}
                  {result.calculation.installCommissions > 0 && (
                    <div className="flex flex-col xs:flex-row xs:justify-between gap-1">
                      <span className="text-muted-foreground">Comisiones de instalación:</span>
                      <span className="font-medium">+{formatCurrency(result.calculation.installCommissions)}</span>
                    </div>
                  )}
                  {result.calculation.bonuses > 0 && (
                    <div className="flex flex-col xs:flex-row xs:justify-between gap-1">
                      <span className="text-muted-foreground">Bonos y asignaciones:</span>
                      <span className="font-medium">+{formatCurrency(result.calculation.bonuses)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <Button
              className="w-full rounded-full"
              onClick={handleCreate}
              disabled={isCreating}
            >
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creando planilla...
                </>
              ) : (
                "Crear planilla con este cálculo"
              )}
            </Button>
          </div>
        )}
      </CardContent>
      )}
    </Card>
  );
}

