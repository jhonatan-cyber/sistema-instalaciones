"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Calendar,
  TrendingUp,
} from "lucide-react";
import { formatNumber } from "@/lib/format-utils";

interface AttendanceStatsProps {
  total: number;
  present: number;
  absent: number;
  late: number;
  permissions: number;
  totalHours: number;
}

export function AttendanceStats({
  total,
  present,
  absent,
  late,
  permissions,
  totalHours,
}: AttendanceStatsProps) {
  return (
    <div className="hidden md:grid grid-cols-3 lg:grid-cols-6 gap-2 lg:gap-3">
      {/* Total Registros */}
      <Card className="group relative overflow-hidden border border-primary/50 shadow-sm bg-gradient-to-br from-card to-primary/5 sm:border-2 sm:border-primary/20 h-full">
        <CardContent className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-0.5 sm:mb-1">
            <span className="text-[8px] sm:text-xs font-bold text-muted-foreground uppercase tracking-tighter leading-none">
              Total
            </span>
            <div className="bg-primary/10 p-0.5 rounded sm:p-1">
              <Calendar className="h-2.5 w-2.5 text-primary sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <div className="text-xs sm:text-lg font-bold tracking-tight leading-none">
            {formatNumber(total)}
          </div>
        </CardContent>
      </Card>

      {/* Asistencias */}
      <Card className="group relative overflow-hidden border border-emerald-500/50 shadow-sm bg-gradient-to-br from-card to-emerald-500/5 sm:border-2 sm:border-emerald-500/20 h-full">
        <CardContent className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-0.5 sm:mb-1">
            <span className="text-[8px] sm:text-xs font-bold text-muted-foreground uppercase tracking-tighter leading-none">
              Presente
            </span>
            <div className="bg-emerald-500/10 p-0.5 rounded sm:p-1">
              <UserCheck className="h-2.5 w-2.5 text-emerald-600 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <div className="text-xs sm:text-lg font-bold text-emerald-600 tracking-tight leading-none">
            {formatNumber(present)}
          </div>
        </CardContent>
      </Card>

      {/* Ausentes */}
      <Card className="group relative overflow-hidden border border-red-500/50 shadow-sm bg-gradient-to-br from-card to-red-500/5 sm:border-2 sm:border-red-500/20 h-full">
        <CardContent className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-0.5 sm:mb-1">
            <span className="text-[8px] sm:text-xs font-bold text-muted-foreground uppercase tracking-tighter leading-none">
              Ausente
            </span>
            <div className="bg-red-500/10 p-0.5 rounded sm:p-1">
              <UserX className="h-2.5 w-2.5 text-red-600 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <div className="text-xs sm:text-lg font-bold text-red-600 tracking-tight leading-none">
            {formatNumber(absent)}
          </div>
        </CardContent>
      </Card>

      {/* Tardanzas */}
      <Card className="group relative overflow-hidden border border-amber-500/50 shadow-sm bg-gradient-to-br from-card to-amber-500/5 sm:border-2 sm:border-amber-500/20 h-full">
        <CardContent className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-0.5 sm:mb-1">
            <span className="text-[8px] sm:text-xs font-bold text-muted-foreground uppercase tracking-tighter leading-none">
              Tarde
            </span>
            <div className="bg-amber-500/10 p-0.5 rounded sm:p-1">
              <Clock className="h-2.5 w-2.5 text-amber-600 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <div className="text-xs sm:text-lg font-bold text-amber-600 tracking-tight leading-none">
            {formatNumber(late)}
          </div>
        </CardContent>
      </Card>

      {/* Permisos */}
      <Card className="group relative overflow-hidden border border-blue-500/50 shadow-sm bg-gradient-to-br from-card to-blue-500/5 sm:border-2 sm:border-blue-500/20 h-full">
        <CardContent className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-0.5 sm:mb-1">
            <span className="text-[8px] sm:text-xs font-bold text-muted-foreground uppercase tracking-tighter leading-none">
              Permiso
            </span>
            <div className="bg-blue-500/10 p-0.5 rounded sm:p-1">
              <Users className="h-2.5 w-2.5 text-blue-600 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <div className="text-xs sm:text-lg font-bold text-blue-600 tracking-tight leading-none">
            {formatNumber(permissions)}
          </div>
        </CardContent>
      </Card>

      {/* Horas Totales */}
      <Card className="group relative overflow-hidden border border-purple-500/50 shadow-sm bg-gradient-to-br from-card to-purple-500/5 sm:border-2 sm:border-purple-500/20 h-full">
        <CardContent className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-0.5 sm:mb-1">
            <span className="text-[8px] sm:text-xs font-bold text-muted-foreground uppercase tracking-tighter leading-none">
              Horas
            </span>
            <div className="bg-purple-500/10 p-0.5 rounded sm:p-1">
              <TrendingUp className="h-2.5 w-2.5 text-purple-600 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <div className="text-xs sm:text-lg font-bold text-purple-600 tracking-tight leading-none">
            {formatNumber(totalHours)}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
