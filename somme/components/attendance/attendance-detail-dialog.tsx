"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Calendar, User, FileText, LogIn, LogOut, Eye } from "lucide-react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { formatDate, formatTime, formatDateTime } from "@/lib/format-utils";
import type { Attendance } from "@/lib/types";

interface AttendanceDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  attendance: Attendance | null;
}

const STATUS_COLORS: Record<string, string> = {
  present: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  absent: "bg-red-100 text-red-700 border border-red-200",
  late: "bg-amber-100 text-amber-700 border border-amber-200",
  permission: "bg-blue-100 text-blue-700 border border-blue-200",
  sick_leave: "bg-purple-100 text-purple-700 border border-purple-200",
};

const STATUS_LABELS: Record<string, string> = {
  present: "Presente",
  absent: "Ausente",
  late: "Tardanza",
  permission: "Permiso",
  sick_leave: "Licencia Médica",
};

export function AttendanceDetailDialog({
  open,
  onOpenChange,
  attendance,
}: AttendanceDetailDialogProps) {
  if (!attendance) return null;

  const userName = attendance.user
    ? `${attendance.user.firstName} ${attendance.user.lastName}`
    : "Usuario desconocido";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Detalle de Asistencia"
      description={`Información completa del registro de ${userName}`}
      icon={<Eye className="h-5 w-5" />}
      maxWidth="4xl"
      headerColor="primary"
      actions={[
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          className: "min-w-[120px] rounded-full w-full sm:w-auto",
        },
      ]}
    >
      <div className="space-y-3 sm:space-y-4 md:space-y-6">
        {/* Información General */}
        <div className="space-y-2 sm:space-y-3">
          <h3 className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Información General
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            <div className="flex items-center justify-between lg:flex-col lg:items-start lg:gap-1 p-2 sm:p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2">
                <User className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                <span className="text-xs sm:text-sm font-medium">Empleado</span>
              </div>
              <span className="text-xs sm:text-sm font-semibold lg:font-normal">{userName}</span>
            </div>
            <div className="flex items-center justify-between lg:flex-col lg:items-start lg:gap-1 p-2 sm:p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2">
                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                <span className="text-xs sm:text-sm font-medium">Fecha</span>
              </div>
              <span className="text-xs sm:text-sm font-semibold lg:font-normal">{formatDate(attendance.date)}</span>
            </div>
          </div>
        </div>

        <div className="border-t pt-2 sm:pt-3" />

        {/* Horarios */}
        <div className="space-y-2 sm:space-y-3">
          <h3 className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Horarios
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 p-2 sm:p-3 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center gap-2 mb-1 sm:mb-2">
                <LogIn className="h-3 w-3 sm:h-4 sm:w-4 text-emerald-600" />
                <span className="text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-100">Entrada</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold">
                {attendance.checkIn
                  ? formatDateTime(attendance.checkIn)
                  : "No registrado"}
              </p>
            </div>
            <div className="rounded-lg bg-red-50 dark:bg-red-950/30 p-2 sm:p-3 border border-red-200 dark:border-red-800">
              <div className="flex items-center gap-2 mb-1 sm:mb-2">
                <LogOut className="h-3 w-3 sm:h-4 sm:w-4 text-red-600" />
                <span className="text-xs sm:text-sm font-medium text-red-900 dark:text-red-100">Salida</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold">
                {attendance.checkOut
                  ? formatDateTime(attendance.checkOut)
                  : "No registrado"}
              </p>
            </div>
          </div>
          {attendance.hoursWorked > 0 && (
            <div className="rounded-lg bg-purple-50 dark:bg-purple-950/30 p-2 sm:p-3 border border-purple-200 dark:border-purple-800">
              <div className="flex items-center gap-2 mb-1 sm:mb-2">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-purple-600" />
                <span className="text-xs sm:text-sm font-medium text-purple-900 dark:text-purple-100">Horas trabajadas</span>
              </div>
              <p className="text-base sm:text-lg font-bold text-purple-700 dark:text-purple-300">
                {attendance.hoursWorked.toFixed(2)}h
              </p>
            </div>
          )}
        </div>

        <div className="border-t pt-2 sm:pt-3" />

        {/* Estado y Detalles */}
        <div className="space-y-2 sm:space-y-3">
          <h3 className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Estado y Detalles
          </h3>
          <div className="flex items-center justify-between p-2 sm:p-3 bg-muted/30 rounded-lg">
            <span className="text-xs sm:text-sm font-medium">Estado</span>
            <Badge
              className={`text-xs sm:text-sm ${
                STATUS_COLORS[attendance.status] ||
                "bg-slate-100 text-slate-700 border border-slate-200"
              }`}
            >
              {STATUS_LABELS[attendance.status] || attendance.status}
            </Badge>
          </div>

          {attendance.notes && (
            <div className="space-y-1 sm:space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                <span className="text-xs sm:text-sm font-medium">Notas</span>
              </div>
              <div className="rounded-lg bg-muted/40 p-2 sm:p-3">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {attendance.notes}
                </p>
              </div>
            </div>
          )}

          {attendance.location && (
            <div className="flex items-center justify-between p-2 sm:p-3 bg-muted/30 rounded-lg">
              <span className="text-xs sm:text-sm font-medium">Ubicación</span>
              <span className="text-xs sm:text-sm text-muted-foreground">
                {attendance.location}
              </span>
            </div>
          )}

          {attendance.approvedBy && (
            <div className="space-y-1 sm:space-y-2">
              <div className="flex items-center justify-between p-2 sm:p-3 bg-muted/30 rounded-lg">
                <span className="text-xs sm:text-sm font-medium">Aprobado por</span>
                <span className="text-xs sm:text-sm">
                  {attendance.approver
                    ? `${attendance.approver.firstName} ${attendance.approver.lastName}`
                    : "N/A"}
                </span>
              </div>
              {attendance.approvedAt && (
                <div className="text-xs text-muted-foreground text-right px-2 sm:px-3">
                  {formatDateTime(attendance.approvedAt)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </ModalLayout>
  );
}

