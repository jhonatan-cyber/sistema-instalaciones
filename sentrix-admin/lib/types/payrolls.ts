import type { User } from "./users";

export interface Payroll {
  id: string;
  userId: string;
  user?: User;
  periodStart: Date | string;
  periodEnd: Date | string;

  // Salario base
  baseSalary: number;

  // Cálculos por asistencia
  hoursWorked: number;
  hourlyRate: number;
  overtimeHours: number;
  overtimeRate: number;

  // Comisiones
  salesCommissions: number;
  installCommissions: number;

  // Bonos y deducciones
  bonuses: number;
  deductions: number;

  // Totales
  grossPay: number;
  netPay: number;

  // Metadata
  type: string;
  status: string;
  description?: string | null;
  notes?: string | null;

  // Información de pago
  paymentDate?: Date | string | null;
  paymentMethod?: string | null;
  paymentBankName?: string | null;
  paymentAccountNumber?: string | null;
  paymentTransactionRef?: string | null;
  paymentCheckNumber?: string | null;
  paymentWalletName?: string | null;
  paymentWalletNumber?: string | null;
  paymentWalletReference?: string | null;
  paymentNotes?: string | null;

  createdAt: Date;
  updatedAt: Date;
}

export interface Attendance {
  id: string;
  userId: string;
  user?: User;
  date: Date | string;
  checkIn?: Date | string | null;
  checkOut?: Date | string | null;
  hoursWorked: number;
  status: "present" | "absent" | "late" | "permission" | "sick_leave";
  notes?: string | null;
  location?: string | null;
  approvedBy?: string | null;
  approver?: User | null;
  approvedAt?: Date | string | null;
  createdAt: Date;
  updatedAt: Date;
}