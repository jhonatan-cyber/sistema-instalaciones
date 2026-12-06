"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LogOut, Clock, Loader2, Save } from "lucide-react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { Attendance, User } from "@/lib/types";
import { logger } from "@/lib/server/logger";
interface QuickCheckOutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  attendance: Attendance | null;
  user: User | null;
  onSuccess: () => void;
}

export function QuickCheckOutDialog({
  open,
  onOpenChange,
  attendance,
  user,
  onSuccess,
}: QuickCheckOutDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkOutTime, setCheckOutTime] = useState("18:00");
  const [notes, setNotes] = useState("");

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

  const handleCheckOut = async () => {
    if (!attendance || !user?.id) {
      toast.error("Error: Datos incompletos");
      return;
    }

    setIsSubmitting(true);
    try {
      // Crear fecha completa de salida
      const attendanceDate = new Date(attendance.date).toISOString().split('T')[0];
      const dateTimeString = `${attendanceDate}T${checkOutTime}:00`;
      const checkOutDate = new Date(dateTimeString);
      
      // Validar fecha
      if (isNaN(checkOutDate.getTime())) {
        throw new Error("Hora de salida inválida");
      }
      
      // Validar que la salida sea posterior a la entrada
      if (!attendance.checkIn) {
        throw new Error("No hay hora de entrada registrada");
      }
      const checkInString = typeof attendance.checkIn === 'string' ? attendance.checkIn : new Date(attendance.checkIn).toISOString();
      if (!validateCheckOutTime(checkInString, checkOutDate.toISOString())) {
        throw new Error("La hora de salida debe ser posterior a la entrada y dentro de un rango razonable");
      }
      
      // Calcular horas trabajadas
      const hoursWorked = calculateWorkedHours(checkInString, checkOutDate.toISOString());
      
      const updateData = {
        checkOut: checkOutDate.toISOString(),
        hoursWorked: hoursWorked,
        notes: notes || null,
        approvedBy: user.id,
        // NO incluir checkIn para no modificar la hora de entrada
      };

      // Actualizar el registro de asistencia
      await apiFetchJson(`/api/attendances/${attendance.id}`, {
        method: "PATCH",
        body: JSON.stringify(updateData),
      });
      
      toast.success(`Salida registrada correctamente. Horas trabajadas: ${hoursWorked.toFixed(2)}h`);
      onSuccess();
      onOpenChange(false);
      
      // Limpiar formulario
      setCheckOutTime("18:00");
      setNotes("");
      
    } catch (error) {
      logger.error("Error registering check-out:", error);
      toast.error((error as Error).message || "Error al registrar la salida");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!attendance || !user) return null;

  const userName = attendance.user 
    ? `${attendance.user.firstName} ${attendance.user.lastName}`
    : "Usuario desconocido";

  const checkInTime = attendance.checkIn 
    ? new Date(attendance.checkIn).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })
    : "No registrada";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar Salida"
      description={userName}
      icon={<LogOut className="h-5 w-5" />}
      maxWidth="sm"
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
          label: "Registrar Salida",
          onClick: handleCheckOut,
          disabled: isSubmitting,
          loading: isSubmitting,
          className: "min-w-[120px] bg-red-600 hover:bg-red-700 rounded-full w-full sm:w-auto",
        },
      ]}
    >
      {/* Información de entrada */}
      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center gap-2 text-green-700">
          <Clock className="h-4 w-4" />
          <span className="text-sm font-medium">
            Entrada registrada: {checkInTime}
          </span>
        </div>
      </div>

      {/* Hora de salida */}
      <div className="space-y-2">
        <Label htmlFor="checkout-time" className="text-sm font-medium">
          Hora de salida
        </Label>
        <div className="relative">
          <LogOut className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="checkout-time"
            type="time"
            value={checkOutTime}
            onChange={(e) => setCheckOutTime(e.target.value)}
            className="pl-10 rounded-full"
          />
        </div>
      </div>

      {/* Observaciones */}
      <div className="space-y-2">
        <Label htmlFor="notes" className="text-sm font-medium">
          Observaciones (opcional)
        </Label>
        <Textarea
          id="notes"
          placeholder="Agregar observaciones sobre la salida..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-lg resize-none"
          rows={3}
        />
      </div>
    </ModalLayout>
  );
}