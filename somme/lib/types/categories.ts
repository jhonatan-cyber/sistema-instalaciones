export interface Category {
  id: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  color?: string | null;
  active: boolean;
  parentId?: string | null;
  parent?: Category | null;
  children?: Category[];
  _count?: {
    products: number;
  };
}