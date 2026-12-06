export interface Branch {
  id: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  type: string;
  active: boolean;
  createdAt: Date;
}

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  ci?: string | null;
  phone?: string | null;
  address?: string | null;
  totalPurchases: number;
  creditBalance: number;
  active: boolean;
  createdAt: Date;
}

export interface DashboardOperationalAlert {
  id: string;
  severity: "high" | "medium" | "info";
  title: string;
  description: string;
  href?: string;
  metric?: number;
}

/**
 * Lightweight user data stored in session/localStorage.
 * Mirrors the shape returned by the session endpoint and
 * validated by `ValidUser` in user-validation.ts.
 */
export interface SessionUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  roleId?: string;
  branchId?: string | null;
  phone?: string | null;
  sessionId?: string;
  expiresAt?: string;
}