import type { Product } from "./products";
import type { User } from "./users";

export interface Vehicle {
  id: string;
  placa: string;
  marca: string;
  modelo: string;
  color?: string | null;
  anio?: number | null;
  descripcion?: string | null;
  activo: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  operators?: User[];
  operatorIds?: string[];
}

export interface VehicleProduct {
  id: string;
  vehicleId: string;
  productId: string;
  stock: number;
  vehicle?: Vehicle;
  product?: Product;
  createdAt: Date | string;
  updatedAt: Date | string;
}