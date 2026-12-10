import { z } from "zod";
import type { InstallationKitComponent } from "@/lib/types";

export const installationSchema = z
  .object({
    serviceType: z.enum(["installation", "technical_visit"], {
      required_error: "El tipo de servicio es requerido",
    }),
    date: z
      .date({
        required_error: "La fecha es requerida",
      })
      .refine(
        (date) => {
          const now = new Date();
          const currentHour = now.getHours();
          const selectedDate = new Date(date);
          selectedDate.setHours(0, 0, 0, 0);
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (currentHour >= 18) {
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            return selectedDate >= tomorrow;
          }

          return selectedDate >= today;
        },
        {
          message: "La fecha no puede ser anterior a la fecha mínima permitida",
        },
      ),
    shift: z.enum(["morning", "afternoon"], {
      required_error: "El turno es requerido",
    }),
    timeStart: z
      .string()
      .optional()
      .refine(
        (time) => {
          if (!time) return true;
          const [hours] = time.split(":").map(Number);
          return hours >= 8 && hours < 18;
        },
        {
          message: "La hora de inicio debe estar entre las 08:00 y las 18:00",
        },
      ),
    timeEnd: z
      .string()
      .optional()
      .refine(
        (time) => {
          if (!time) return true;
          const [hours] = time.split(":").map(Number);
          return hours >= 8 && hours <= 18;
        },
        {
          message: "La hora de fin debe estar entre las 08:00 y las 18:00",
        },
      ),
    vehicleId: z.string().optional(),
    commission: z.number().min(0, "La comisión debe ser mayor o igual a 0"),
    details: z.string().optional(),
    manualClientName: z.string().optional(),
    manualClientPhone: z.string().min(1, "El teléfono es requerido").optional(),
    manualClientCi: z.string().min(1, "El CI es requerido").optional(),
    manualClientAddress: z
      .string()
      .min(1, "La dirección es requerida")
      .optional(),
    manualInstallationCost: z.coerce
      .number()
      .min(0, "El precio debe ser mayor or igual a 0")
      .optional(),
    technicalDescription: z.string().optional(),
    technicalDiagnosis: z.string().optional(),
    workToDo: z.string().optional(),
    extraChargesApplicable: z.boolean().default(false),
    extraChargesNote: z.string().optional(),
    kits: z
      .array(
        z.object({
          kitId: z.string(),
          quantity: z.number().min(1),
          unitPrice: z.number(),
          name: z.string(),
          description: z.string().optional(),
          components: z.array(z.unknown()).optional(),
          features: z.array(z.unknown()).optional(),
          warranty: z.string().optional(),
        }),
      )
      .optional()
      .default([]),
  })
  .refine(
    (data) => {
      if (data.timeStart && data.timeEnd) {
        const [startHours, startMinutes] = data.timeStart
          .split(":")
          .map(Number);
        const [endHours, endMinutes] = data.timeEnd.split(":").map(Number);

        const startTime = startHours * 60 + startMinutes;
        const endTime = endHours * 60 + endMinutes;

        return endTime > startTime;
      }
      return true;
    },
    {
      message: "La hora de fin debe ser posterior a la hora de inicio",
      path: ["timeEnd"],
    },
  );

export type InstallationFormData = z.infer<typeof installationSchema>;

export type InstallationFormKit = InstallationFormData["kits"][number];

export type KitComponent = string | InstallationKitComponent;



export type ExistingInstallationKit = {
  kitId?: string;
  name?: string | null;
  quantity?: number;
  unitPrice?: number;
  components?: unknown[];
  features?: unknown[];
  kit?: { name?: string | null; components?: unknown[] };
};

export type ExistingInstallation = {
  id?: string;
  serviceType?: string | null;
  shift?: string | null;
  installationScheduledAt?: string | Date;
  vehicleId?: string | null;
  installerCommission?: number;
  installationDetails?: string | null;
  clientName?: string | null;
  clientPhone?: string | null;
  clientCi?: string | null;
  clientAddress?: string | null;
  installationCost?: number;
  technicalDescription?: string | null;
  technicalDiagnosis?: string | null;
  workToDo?: string | null;
  kits?: unknown[];
};

export interface ScheduleInstallationFormProps {
  saleId?: string;
  defaultDate?: Date | null;
  existingData?: ExistingInstallation;
  isRescheduling?: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function buildScheduledAt(date: Date, timeStart?: string): string {
  const [hours, minutes] = (timeStart || "08:00").split(":");
  const d = new Date(date);
  d.setHours(parseInt(hours, 10));
  d.setMinutes(parseInt(minutes, 10));
  d.setSeconds(0);
  d.setMilliseconds(0);
  return d.toISOString();
}


