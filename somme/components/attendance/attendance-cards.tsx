"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Clock, LogIn, LogOut, Calendar } from "lucide-react";
import { formatDate, formatTime } from "@/lib/format-utils";
import type { Attendance } from "@/lib/types";

interface AttendanceCardsProps {
  attendances: Attendance[];
  isLoading: boolean;
  emptyMessage?: string;
  onEdit: (attendance: Attendance) => void;
  onDelete: (attendance: Attendance) => void;
  onView: (attendance: Attendance) => void;
  onQuickCheckOut: (attendance: Attendance) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
  canQuickCheckOut: boolean;
  showTimeColumns?: boolean; // Nueva prop para mostrar/ocultar información de hora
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

export function AttendanceCards({
  attendances,
  isLoading,
  emptyMessage = "No se encontraron registros de asistencia",
  onEdit,
  onDelete,
  onView,
  onQuickCheckOut,
  canEdit,
  canDelete,
  canViewDetails,
  canQuickCheckOut,
  showTimeColumns = true, // Por defecto mostrar la información de hora
}: AttendanceCardsProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-20 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (attendances.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {/* Vista de Cards Solo para móvil */}
      <div className="md:hidden">
        <div className="space-y-2">
          {attendances.map((attendance) => {
            const userName = attendance.user
              ? `${attendance.user.firstName} ${attendance.user.lastName}`
              : "Usuario desconocido";

            const statusColor = STATUS_COLORS[attendance.status] || "bg-slate-100 text-slate-700 border border-slate-200";
            // Extraer color del borde para el card
            const borderClass = statusColor.split(' ').find(c => c.startsWith('border-')) || 'border-border/40';

            return (
              <Card key={attendance.id} className={`hover:shadow-sm transition-shadow border ${borderClass.replace('border-', 'border-')}/50 overflow-hidden`}>
                <CardContent className="p-3">
                  <div className="flex flex-col gap-2">
                    {/* Header: Nombre, Fecha y Estado */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-xs truncate leading-none mb-1">{userName}</h3>
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium uppercase tracking-tight">
                          <Calendar className="h-2.5 w-2.5" />
                          {formatDate(attendance.date)}
                        </div>
                      </div>
                      <Badge className={`${statusColor} text-[9px] px-1.5 py-0 h-4 border-none font-bold uppercase tracking-tighter`}>
                        {STATUS_LABELS[attendance.status] || attendance.status}
                      </Badge>
                    </div>

                    {/* Fila única para Horarios */}
                    {showTimeColumns && (
                      <div className="flex items-center justify-between bg-muted/30 rounded-lg px-2.5 py-1.5 border border-border/20">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col">
                            <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none mb-0.5">Entrada</span>
                            <span className="text-xs font-bold tabular-nums">
                              {attendance.checkIn ? formatTime(attendance.checkIn) : "--:--"}
                            </span>
                          </div>
                          <div className="h-4 w-[1px] bg-border/40" />
                          <div className="flex flex-col">
                            <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none mb-0.5">Salida</span>
                            <span className="text-xs font-bold tabular-nums">
                              {attendance.checkOut ? formatTime(attendance.checkOut) : "--:--"}
                            </span>
                          </div>
                        </div>

                        {attendance.hoursWorked > 0 && (
                          <div className="flex flex-col items-end">
                            <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none mb-0.5">Horas</span>
                            <span className="text-xs font-bold text-primary tabular-nums">
                              {attendance.hoursWorked.toFixed(1)}h
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Notas minimalistas */}
                    {attendance.notes && (
                      <p className="text-[10px] text-muted-foreground italic line-clamp-1 px-1">
                        <span className="font-bold not-italic">Nota: </span>"{attendance.notes}"
                      </p>
                    )}

                    {/* Acciones compactas */}
                    {(canViewDetails || (canQuickCheckOut && attendance.checkIn && !attendance.checkOut)) && (
                      <div className="flex gap-2 mt-1">
                        {canViewDetails && (
                          <Button
                            variant="secondary"
                            size="sm"
                            className="h-7 flex-1 text-[10px] font-bold uppercase tracking-tight py-0"
                            onClick={() => onView(attendance)}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Detalles
                          </Button>
                        )}
                        {canQuickCheckOut && attendance.checkIn && !attendance.checkOut && (
                          <Button
                            variant="destructive"
                            size="sm"
                            className="h-7 flex-1 text-[10px] font-bold uppercase tracking-tight py-0"
                            onClick={() => onQuickCheckOut(attendance)}
                          >
                            <LogOut className="h-3 w-3 mr-1" />
                            Finalizar
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}

