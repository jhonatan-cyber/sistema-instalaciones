"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Eye, Clock, LogIn, LogOut } from "lucide-react";
import { formatDate, formatTime } from "@/lib/format-utils";
import type { Attendance } from "@/lib/types";

interface AttendanceTableProps {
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
  canToggleStatus: boolean;
  canQuickCheckOut: boolean;
  showTimeColumns?: boolean; // Nueva prop para mostrar/ocultar columnas de hora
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

export function AttendanceTable({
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
  canToggleStatus,
  canQuickCheckOut,
  showTimeColumns = true, // Por defecto mostrar las columnas de hora
}: AttendanceTableProps) {
  return (
    <div className="rounded-lg border bg-card shadow-sm hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Empleado</TableHead>
            {showTimeColumns && <TableHead>Entrada</TableHead>}
            {showTimeColumns && <TableHead>Salida</TableHead>}
            {showTimeColumns && <TableHead className="text-right">Horas</TableHead>}
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={showTimeColumns ? 7 : 4} className="text-center py-8">
                Cargando...
              </TableCell>
            </TableRow>
          ) : attendances.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={showTimeColumns ? 7 : 4}
                className="text-center py-8 text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            attendances.map((attendance) => {
              const userName = attendance.user
                ? `${attendance.user.firstName} ${attendance.user.lastName}`
                : "Usuario desconocido";

              return (
                <TableRow key={attendance.id} className="hover:bg-muted/5">
                  <TableCell>{formatDate(attendance.date)}</TableCell>
                  <TableCell className="font-medium">{userName}</TableCell>
                  {showTimeColumns && (
                    <TableCell>
                      {attendance.checkIn ? (
                        <div className="flex items-center gap-1">
                          <LogIn className="h-3 w-3 text-emerald-600" />
                          <span>{formatTime(attendance.checkIn)}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  )}
                  {showTimeColumns && (
                    <TableCell>
                      {attendance.checkOut ? (
                        <div className="flex items-center gap-1">
                          <LogOut className="h-3 w-3 text-red-600" />
                          <span>{formatTime(attendance.checkOut)}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  )}
                  {showTimeColumns && (
                    <TableCell className="text-right">
                      {attendance.hoursWorked > 0 ? (
                        <div className="flex items-center justify-end gap-1">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span>{attendance.hoursWorked.toFixed(2)}h</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  )}
                  <TableCell>
                    <Badge
                      className={
                        STATUS_COLORS[attendance.status] ||
                        "bg-slate-100 text-slate-700 border border-slate-200"
                      }
                    >
                      {STATUS_LABELS[attendance.status] || attendance.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {canViewDetails && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-blue-600 hover:bg-blue-50"
                              onClick={() => onView(attendance)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Ver detalles</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {canQuickCheckOut && attendance.checkIn && !attendance.checkOut && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => onQuickCheckOut(attendance)}
                            >
                              <LogOut className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Registrar salida</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

