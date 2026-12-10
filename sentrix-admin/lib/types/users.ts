export interface User {
  id: string;
  ci: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId: string | null;
  role: string | null; // Flattened role name for easier display
  address?: string | null;
  phone?: string | null;
  image?: string | null;
  status: string;
  branchId?: string | null;
  branch?: {
    id: string;
    name: string;
  } | null;
  createdAt: Date;
  payrollSettings?: PayrollSettings | null;
}

export interface UserWithAssignment {
  user: User;
  /** ID del vehículo al que está asignado, o null si no está asignado a ninguno */
  currentVehicleId: string | null;
  /** Nombre descriptivo del vehículo asignado, ej: "ABC-123 Toyota Corolla" */
  currentVehicleName: string | null;
  /** true si ya estaba asignado al vehículo que se está editando */
  isAssignedToCurrent: boolean;
}

export interface PayrollSettings {
  salaryType: "monthly" | "hourly" | "daily";
  baseSalary: number;
  hourlyRate: number;
  transportAllowance: number;
  foodAllowance: number;
}

export interface PayrollSettings {
  id: string;
  userId: string;
  user?: User;

  // Configuración de salario
  salaryType: "monthly" | "hourly" | "daily";
  baseSalary: number;
  hourlyRate: number;

  // Horas de trabajo
  standardHoursPerDay: number;
  standardDaysPerWeek: number;

  // Horas extra
  overtimeEnabled: boolean;
  overtimeMultiplier: number;

  // Comisiones
  salesCommissionRate: number;
  installCommissionRate: number;

  // Deducciones automáticas
  taxRate: number;
  socialSecurityRate: number;

  // Bonos
  transportAllowance: number;
  foodAllowance: number;

  createdAt: Date;
  updatedAt: Date;
}