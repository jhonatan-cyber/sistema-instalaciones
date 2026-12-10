export interface User {
  id: string;
  ci: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId: string | null;
  role: string | null;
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

  currentVehicleId: string | null;

  currentVehicleName: string | null;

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


  salaryType: "monthly" | "hourly" | "daily";
  baseSalary: number;
  hourlyRate: number;


  standardHoursPerDay: number;
  standardDaysPerWeek: number;


  overtimeEnabled: boolean;
  overtimeMultiplier: number;


  salesCommissionRate: number;
  installCommissionRate: number;


  taxRate: number;
  socialSecurityRate: number;


  transportAllowance: number;
  foodAllowance: number;

  createdAt: Date;
  updatedAt: Date;
}