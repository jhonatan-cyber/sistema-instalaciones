"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Clock,
  Users,
  Loader2,
  AlertCircle,
  Calendar,
  LogOut,
  Save,
} from "lucide-react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { User } from "@/lib/types";
import { logger } from "@/lib/server/logger";

interface CheckOutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSuccess: () => void;
}

interface UserCheckOutStatus {
  id: string;
  firstName: string;
  lastName: string;
  ci: string;
  attendanceId: string;
  checkInTime: string;
  individualCheckOutTime?: string;
  notes: string;
}

export function CheckOutDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: CheckOutDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingUsers, setIsFetchingUsers] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [users, setUsers] = useState<UserCheckOutStatus[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [selectedTime, setSelectedTime] = useState("18:00"); // Hora de salida estándar

  useEffect(() => {
    if (!open) return;

    // Actualizar el reloj cada 30 segundos
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);

    // Cargar usuarios con entrada registrada
    fetchUsersWithCheckIn();

    return () => clearInterval(interval);
  }, [open, selectedDate]);

  const fetchUsersWithCheckIn = async () => {
    setIsFetchingUsers(true);
    try {
      // Obtener asistencias del día seleccionado
      const attendances = await apiFetchJson<Array<{
        id: string;
        userId: string;
        checkIn: string;
        checkOut: string | null;
        user: { firstName: string; lastName: string; ci: string };
      }>>(
        `/api/attendances?startDate=${selectedDate}&endDate=${selectedDate}`,
      );

      // Filtrar solo usuarios con entrada registrada pero sin salida
      const usersWithCheckIn = attendances
        .filter(attendance => attendance.checkIn && !attendance.checkOut)
        .map(attendance => ({
          id: attendance.userId,
          firstName: attendance.user.firstName,
          lastName: attendance.user.lastName,
          ci: attendance.user.ci,
          attendanceId: attendance.id,
          checkInTime: attendance.checkIn,
          individualCheckOutTime: selectedTime, // Hora por defecto
          notes: "",
        }));

      setUsers(usersWithCheckIn);
    } catch (error) {
      toast.error("Error al cargar usuarios con entrada registrada");
    } finally {
      setIsFetchingUsers(false);
    }
  };

  const updateUserCheckOut = (
    userId: string,
    field: "individualCheckOutTime" | "notes",
    value: string,
  ) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, [field]: value } : u)),
    );
  };

  const calculateWorkedHours = (checkIn: string, checkOut: string): number => {
    const checkInTime = new Date(checkIn);
    const checkOutTime = new Date(checkOut);
    
    // Calcular diferencia en milisegundos
    const diffMs = checkOutTime.getTime() - checkInTime.getTime();
    
    // Convertir a horas
    let hoursWorked = diffMs / (1000 * 60 * 60);
    
    // Descontar hora de almuerzo si trabajó más de 4 horas
    if (hoursWorked > 4) {
      hoursWorked -= 1.5; // 1.5 horas de almuerzo
    }
    
    return Math.max(0, hoursWorked); // No permitir horas negativas
  };

  const validateCheckOutTime = (checkIn: string, checkOut: string): boolean => {
    const checkInTime = new Date(checkIn);
    const checkOutTime = new Date(checkOut);
    
    // La salida debe ser posterior a la entrada
    if (checkOutTime <= checkInTime) {
      return false;
    }
    
    // Validar que no sea más de 12 horas después (jornada máxima razonable)
    const maxHours = 12 * 60 * 60 * 1000; // 12 horas en ms
    if (checkOutTime.getTime() - checkInTime.getTime() > maxHours) {
      return false;
    }
    
    return true;
  };

  const handleBatchCheckOut = async () => {
    if (users.length === 0) {
      toast.error("No hay usuarios para registrar salida");
      return;
    }

    if (!user?.id) {
      toast.error("Error: Usuario administrador no identificado");
      return;
    }

    setIsSubmitting(true);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const userStatus of users) {
        try {
          // Usar hora individual o global
          const checkOutTime = userStatus.individualCheckOutTime || selectedTime;
          
          // Crear fecha completa de salida
          const dateTimeString = `${selectedDate}T${checkOutTime}:00`;
          const checkOutDate = new Date(dateTimeString);
          
          // Validar fecha
          if (isNaN(checkOutDate.getTime())) {
            throw new Error("Hora de salida inválida");
          }
          
          // Validar que la salida sea posterior a la entrada
          if (!validateCheckOutTime(userStatus.checkInTime, checkOutDate.toISOString())) {
            throw new Error("La hora de salida debe ser posterior a la entrada");
          }
          
          // Calcular horas trabajadas
          const hoursWorked = calculateWorkedHours(userStatus.checkInTime, checkOutDate.toISOString());
          
          const updateData = {
            checkOut: checkOutDate.toISOString(),
            hoursWorked: hoursWorked,
            notes: userStatus.notes || null,
            approvedBy: user.id,
            // NO incluir checkIn para no modificar la hora de entrada
          };

          // Actualizar el registro de asistencia
          await apiFetchJson(`/api/attendances/${userStatus.attendanceId}`, {
            method: "PATCH",
            body: JSON.stringify(updateData),
          });
          
          successCount++;
        } catch (error) {
          logger.error(
            `Error registering check-out for user ${userStatus.firstName} ${userStatus.lastName}:`,
            error,
          );
          
          toast.error(`Error al registrar salida para ${userStatus.firstName} ${userStatus.lastName}: ${error instanceof Error ? error.message : String(error)}`);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast.success(`Salida registrada para ${successCount} usuario(s)`);
      }

      if (errorCount > 0) {
        toast.error(`Error al registrar ${errorCount} usuario(s)`);
      }

      if (successCount > 0) {
        onSuccess();
        onOpenChange(false);
      }
    } catch (error) {
      logger.error("Error in batch check-out:", error);
      toast.error("Error general al registrar salidas");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Registro de Salida - Empleados"
      description="Registra la salida para empleados con entrada registrada"
      icon={<LogOut className="h-5 w-5" />}
      maxWidth="2xl"
      headerColor="danger"
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          disabled: isSubmitting,
          className: "min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first",
        },
        {
          label: "Registrar Salidas",
          onClick: handleBatchCheckOut,
          disabled: isSubmitting || users.length === 0,
          loading: isSubmitting,
          className: "min-w-[120px] bg-red-600 hover:bg-red-700 rounded-full w-full sm:w-auto",
        },
      ]}
    >
      {/* Información de fecha y hora */}
      <div className="mb-6">
        <div className="text-center p-4 bg-gradient-to-br from-red-50 to-orange-50 rounded-xl border border-red-200">
          <div className="text-3xl font-bold mb-1 text-red-600 tabular-nums">
            {currentTime.toLocaleTimeString("es-BO", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
          <div className="text-sm text-muted-foreground font-medium">
            {currentTime.toLocaleDateString("es-BO", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>
        </div>
      </div>

      {/* Controles de fecha y hora */}
      <div className="mb-6">
        <div className="flex items-center gap-2 pb-3 border-b">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Configuración
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div>
            <Label htmlFor="date" className="text-sm font-medium">
              Fecha de registro
            </Label>
            <div className="relative mt-1">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="pl-10 rounded-full"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="time" className="text-sm font-medium">
              Hora de salida estándar
            </Label>
            <div className="relative mt-1">
              <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="time"
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="pl-10 rounded-full"
              />
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Lista de usuarios */}
      <div className="mb-6">
        <div className="flex items-center gap-2 pb-3 border-b">
          <Users className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Empleados con Entrada Registrada ({users.length})
          </h3>
        </div>

        {isFetchingUsers ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Cargando usuarios...</span>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto mt-4">
            {users.map((userStatus) => (
              <div
                key={userStatus.id}
                className="p-4 border-2 rounded-xl transition-all bg-card border-border hover:bg-accent/5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium truncate">
                        {userStatus.firstName} {userStatus.lastName}
                      </h4>
                      <div className="flex items-center gap-1 text-xs text-green-600 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full">
                        <Clock className="h-3 w-3" />
                        Entrada: {new Date(userStatus.checkInTime).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      CI: {userStatus.ci}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 lg:items-center">
                    {/* Input de hora individual para salida */}
                    <div className="min-w-[140px]">
                      <div className="relative">
                        <LogOut className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="time"
                          value={userStatus.individualCheckOutTime || ""}
                          onChange={(e) =>
                            updateUserCheckOut(
                              userStatus.id,
                              "individualCheckOutTime",
                              e.target.value,
                            )
                          }
                          className="pl-10 h-10 text-sm rounded-full"
                          placeholder="Hora salida"
                        />
                      </div>
                    </div>

                    {/* Observaciones */}
                    <div className="min-w-[200px]">
                      <Input
                        placeholder="Observaciones..."
                        value={userStatus.notes}
                        onChange={(e) =>
                          updateUserCheckOut(
                            userStatus.id,
                            "notes",
                            e.target.value,
                          )
                        }
                        className="h-10 text-sm rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {users.length === 0 && !isFetchingUsers && (
              <div className="text-center py-8 text-muted-foreground border rounded-lg">
                <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                <p>No hay usuarios con entrada registrada para esta fecha</p>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalLayout>
  );
}