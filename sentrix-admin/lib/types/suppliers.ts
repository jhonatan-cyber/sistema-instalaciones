export interface Supplier {
  id: string;
  name: string;
  company?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  totalPurchases: number;
  active: boolean;
  createdAt: Date;
}