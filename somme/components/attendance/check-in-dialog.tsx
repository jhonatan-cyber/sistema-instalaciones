"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Clock,
  Users,
  Loader2,
  AlertCircle,
  Calendar,
  UserCheck,
  UserX,
  FileText,
  Save,
} from "lucide-react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { User } from "@/lib/types";
import { logger } from "@/lib/server/logger";

interface CheckInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSuccess: () => void;
}

interface UserAttendanceStatus {
  id: string;
  firstName: string;
  lastName: string;
  ci: string;
  status: "present" | "late" | "absent" | "permission" | "";
  notes: string;
  hasExistingRecord: boolean;
  attendanceId?: string;
  individualTime?: string; // Para tardanzas individuales
}

export function CheckInDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: CheckInDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingUsers, setIsFetchingUsers] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [users, setUsers] = useState<UserAttendanceStatus[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [selectedTime, setSelectedTime] = useState(
    new Date().toTimeString().slice(0, 5),
  );

  useEffect(() => {
    if (!open) return;

    // Actualizar el reloj cada 30 segundos
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);

    // Cargar usuarios activos
    fetchActiveUsers();

    return () => clearInterval(interval);
  }, [open, selectedDate]);

  const fetchActiveUsers = async () => {
    setIsFetchingUsers(true);
    try {
      // Obtener todos los usuarios activos
      const allUsers = await apiFetchJson<User[]>("/api/users");
      const activeUsers = allUsers.filter((u) => u.status === "active");

      // Verificar si ya tienen asistencia registrada para la fecha seleccionada
      const attendances = await apiFetchJson<Array<{ userId: string }>>(
        `/api/attendances?startDate=${selectedDate}&endDate=${selectedDate}`,
      );

      const userAttendanceMap = new Map();
      attendances.forEach((attendance) => {
        userAttendanceMap.set(attendance.userId, attendance);
      });

      const userStatuses: UserAttendanceStatus[] = activeUsers
        .filter(u => !userAttendanceMap.has(u.id)) // Solo mostrar usuarios sin registro
        .map((u) => {
          return {
            id: u.id,
            firstName: u.firstName,
            lastName: u.lastName,
            ci: u.ci,
            status: "",
            notes: "",
            hasExistingRecord: false,
            attendanceId: undefined,
            individualTime: new Date().toTimeString().slice(0, 5), // Hora actual por defecto
          };
        });

      setUsers(userStatuses);
    } catch (error) {
      toast.error("Error al cargar usuarios");
    } finally {
      setIsFetchingUsers(false);
    }
  };

  const updateUserStatus = (
    userId: string,
    field: "status" | "notes" | "individualTime",
    value: string,
  ) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, [field]: value } : u)),
    );
  };

  const handleBatchRegistration = async () => {
    const usersToRegister = users.filter((u) => u.status !== "");

    if (usersToRegister.length === 0) {
      toast.error("Selecciona al menos un usuario con estado de asistencia");
      return;
    }

    if (!user?.id) {
      toast.error("Error: Usuario administrador no identificado");
      return;
    }

    setIsSubmitting(true);
    try {
      // Procesar usuarios uno por uno para mejor manejo de errores
      let successCount = 0;
      let errorCount = 0;

      for (const userStatus of usersToRegister) {
        try {
          const attendanceData = {
            userId: userStatus.id,
            date: selectedDate,
            status: userStatus.status,
            notes: userStatus.notes || null,
            // Para presente y atraso, usar la hora correspondiente
            checkIn:
              userStatus.status === "present" || userStatus.status === "late"
                ? (() => {
                    // Para tardanza, usar la hora individual del usuario
                    // Para presente, usar la hora global seleccionada
                    const timeToUse = userStatus.status === "late" 
                      ? userStatus.individualTime || selectedTime
                      : selectedTime;
                    
                    const dateTimeString = `${selectedDate}T${timeToUse}:00`;
                    const checkInDate = new Date(dateTimeString);
                    
                    // Verificar que la fecha es válida
                    if (isNaN(checkInDate.getTime())) {
                      logger.error('Invalid date created:', dateTimeString);
                      return new Date().toISOString(); // Fallback a hora actual
                    }
                    
                    logger.info(`Created checkIn time for ${userStatus.status}`, {
                      iso: checkInDate.toISOString(),
                      inputTime: timeToUse,
                    });
                    return checkInDate.toISOString();
                  })()
                : null,
            // Solo incluir approvedBy si el usuario existe, sino omitir el campo
            ...(user?.id && { approvedBy: user.id }),
          };

          // Crear nuevo registro (ya no hay registros existentes porque los filtramos)
          await apiFetchJson("/api/attendances", {
            method: "POST",
            body: JSON.stringify(attendanceData),
          });
          
          successCount++;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          logger.error(
            `Error registering attendance for user ${userStatus.firstName} ${userStatus.lastName}:`,
            error,
          );

          // Provide more specific error messages
          if (errorMessage.includes("Approver user not found")) {
            toast.error(
              `Error: Usuario administrador no válido para ${userStatus.firstName} ${userStatus.lastName}`,
            );
          } else if (errorMessage.includes("User not found")) {
            toast.error(
              `Error: Usuario ${userStatus.firstName} ${userStatus.lastName} no encontrado`,
            );
          } else if (errorMessage.includes("Ya existe un registro")) {
            toast.error(`${userStatus.firstName} ${userStatus.lastName} ya tiene asistencia registrada para esta fecha`);
          } else {
            toast.error(`Error al registrar asistencia para ${userStatus.firstName} ${userStatus.lastName}: ${errorMessage}`);
          }

          errorCount++;
        }
      }

      if (successCount > 0) {
        toast.success(`Asistencia registrada para ${successCount} usuario(s)`);
      }

      if (errorCount > 0) {
        toast.error(`Error al registrar ${errorCount} usuario(s)`);
      }

      if (successCount > 0) {
        onSuccess();
        onOpenChange(false);
      }
    } catch (error) {
      logger.error("Error in batch registration:", error);
      toast.error("Error general al registrar asistencias");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredUsers = users;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "present":
        return "text-green-600 bg-green-50 border-green-200 dark:bg-green-950/30 dark:border-green-900";
      case "late":
        return "text-yellow-600 bg-yellow-50 border-yellow-200 dark:bg-yellow-950/30 dark:border-yellow-900";
      case "absent":
        return "text-red-600 bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-900";
      case "permission":
        return "text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-900";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200 dark:bg-gray-950/30 dark:border-gray-900";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "present":
        return <UserCheck className="h-4 w-4" />;
      case "late":
        return <Clock className="h-4 w-4" />;
      case "absent":
        return <UserX className="h-4 w-4" />;
      case "permission":
        return <FileText className="h-4 w-4" />;
      default:
        return <Users className="h-4 w-4" />;
    }
  };

  // Estadísticas
  const stats = {
    total: users.length,
    selected: users.filter((u) => u.status !== "").length,
    present: users.filter((u) => u.status === "present").length,
    late: users.filter((u) => u.status === "late").length,
    absent: users.filter((u) => u.status === "absent").length,
    permission: users.filter((u) => u.status === "permission").length,
  };

  if (!user) return null;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Registro de Asistencia - Todos los Usuarios"
      description="Registra la asistencia para empleados sin registro en la fecha seleccionada"
      icon={<Users className="h-5 w-5" />}
      maxWidth="2xl"
      headerColor="primary"
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          disabled: isSubmitting,
          className: "min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first",
        },
        {
          label: "Registrar Asistencias",
          onClick: handleBatchRegistration,
          disabled: isSubmitting || stats.selected === 0,
          loading: isSubmitting,
          className: "min-w-[120px] bg-primary hover:bg-primary/90 rounded-full w-full sm:w-auto",
        },
      ]}
    >
      {/* Información de fecha y hora */}
      <div className="mb-6">
        <div className="text-center p-4 bg-gradient-to-br from-primary/10 to-blue-500/10 rounded-xl border border-primary/20">
          <div className="text-3xl font-bold mb-1 text-primary tabular-nums">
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

      {/* Controles de fecha y búsqueda */}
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
              Hora de registro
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
            Empleados ({filteredUsers.length})
          </h3>
        </div>

        {isFetchingUsers ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Cargando usuarios...</span>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto mt-4">
            {filteredUsers.map((userStatus) => (
              <div
                key={userStatus.id}
                className="p-4 border-2 rounded-xl transition-all bg-card border-border hover:bg-accent/5"
              >
                <div className="flex flex-col gap-3">
                  {/* Header del usuario */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">
                        {userStatus.firstName} {userStatus.lastName}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        CI: {userStatus.ci}
                      </p>
                    </div>
                    
                    {/* Selector de estado */}
                    <div className="min-w-[160px]">
                      <Select
                        value={userStatus.status}
                        onValueChange={(value) =>
                          updateUserStatus(userStatus.id, "status", value)
                        }
                      >
                        <SelectTrigger
                          className={`h-10 rounded-full ${getStatusColor(userStatus.status)}`}
                        >
                          <div className="flex items-center gap-2">
                            {getStatusIcon(userStatus.status)}
                            <SelectValue placeholder="Estado" />
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="present">
                            <div className="flex items-center gap-2">
                              <UserCheck className="h-4 w-4 text-green-600" />
                              Presente
                            </div>
                          </SelectItem>
                          <SelectItem value="late">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-yellow-600" />
                              Atraso
                            </div>
                          </SelectItem>
                          <SelectItem value="absent">
                            <div className="flex items-center gap-2">
                              <UserX className="h-4 w-4 text-red-600" />
                              Falta
                            </div>
                          </SelectItem>
                          <SelectItem value="permission">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-blue-600" />
                              Permiso
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Campos adicionales que aparecen según el estado */}
                  <div className="space-y-2">
                    {/* Input de hora individual para tardanzas */}
                    {userStatus.status === "late" && (
                      <div className="flex items-center gap-2">
                        <Label className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                          Hora llegada:
                        </Label>
                        <div className="flex-1 relative">
                          <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                          <Input
                            type="time"
                            value={userStatus.individualTime || ""}
                            onChange={(e) =>
                              updateUserStatus(
                                userStatus.id,
                                "individualTime",
                                e.target.value,
                              )
                            }
                            className="pl-8 h-8 text-xs rounded-full"
                            placeholder="Hora llegada"
                          />
                        </div>
                      </div>
                    )}

                    {/* Observaciones para permiso, tardanza o ausencia */}
                    {(userStatus.status === "permission" ||
                      userStatus.status === "late" ||
                      userStatus.status === "absent") && (
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground">
                          Observaciones:
                        </Label>
                        <Input
                          placeholder="Agregar observaciones..."
                          value={userStatus.notes}
                          onChange={(e) =>
                            updateUserStatus(
                              userStatus.id,
                              "notes",
                              e.target.value,
                            )
                          }
                          className="h-8 text-xs rounded-full"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {filteredUsers.length === 0 && !isFetchingUsers && (
              <div className="text-center py-8 text-muted-foreground border rounded-lg">
                <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                <p>Todos los usuarios ya tienen asistencia registrada para esta fecha</p>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalLayout>
  );
}
