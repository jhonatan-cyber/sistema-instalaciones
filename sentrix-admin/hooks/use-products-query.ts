"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchJson } from "@/lib/api-config";
import type { Product } from "@/lib/types";

interface UseProductsOptions {
  branchId?: string;
  search?: string;
  category?: string;
  supplier?: string;
  lowStock?: boolean;
  page?: number;
  limit?: number;
}

export function useProducts({
  branchId,
  search,
  category,
  supplier,
  lowStock,
  page = 1,
  limit = 50,
}: UseProductsOptions) {
  return useQuery({
    queryKey: [
      "products",
      { branchId, search, category, supplier, lowStock, page, limit },
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (branchId && branchId !== "none" && branchId !== "all")
        params.append("branchId", branchId);
      if (search) params.append("search", search);
      if (category && category !== "all") params.append("category", category);
      if (supplier && supplier !== "all") params.append("supplier", supplier);
      if (lowStock) params.append("lowStock", "true");
      params.append("page", String(page));
      params.append("limit", String(limit));

      const response = await apiFetchJson<{
        data: Product[];
        pagination: { total: number; page: number; limit: number };
      }>(`/api/products?${params.toString()}`);

      return response;
    },
    staleTime: 1000 * 60 * 2, // 2 minutos
  });
}
