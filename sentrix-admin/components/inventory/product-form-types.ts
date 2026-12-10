import type { UseFormReturn } from "react-hook-form";
import type { ProductInput } from "@/modules/products/application/validations/product";

export type ProductFormHandle = UseFormReturn<ProductInput>;
export type { ProductInput } from "@/modules/products/application/validations/product";
