export interface Brand {
  id: string;
  name: string;
  logo?: string | null;
  active: boolean;
  createdAt?: Date | string;
  _count?: {
    products: number;
  };
}