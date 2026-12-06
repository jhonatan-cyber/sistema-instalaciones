import { useState, useEffect, useCallback, useRef } from "react";
import { apiFetchJson } from "@/lib/api-config";
import type { Product } from "@/lib/types";

interface UseProductSearchOptions {
  branchId?: string;
  supplierId?: string;
  limit?: number;
  enabled?: boolean;
  grouped?: boolean;
}

export function useProductSearch({
  branchId,
  supplierId,
  limit = 50,
  enabled = true,
  grouped = false,
}: UseProductSearchOptions) {
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const searchProducts = useCallback(
    async (query: string) => {
      if (!enabled || (!branchId && !grouped)) {
        setProducts([]);
        setError(null);
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        setIsLoading(true);
        setError(null);

        const params = new URLSearchParams();
        if (branchId) params.append("branchId", branchId);
        if (supplierId) params.append("supplierId", supplierId);
        if (grouped) params.append("grouped", "true");

        params.append("limit", limit.toString());
        params.append("active", "true");

        if (query.trim()) {
          params.append("search", query.trim());
        }

        const response = await apiFetchJson<{
          data: Product[];
          pagination: { total: number; totalPages: number };
        }>(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });

        const fetchedProducts = response?.data || [];
        setProducts(fetchedProducts);
        setHasMore(fetchedProducts.length === limit);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
      
        setProducts([]);
        setHasMore(false);
        setError("No se pudieron cargar los productos. Verifica tus permisos o intenta nuevamente.");
      } finally {
        setIsLoading(false);
      }
    },
    [branchId, supplierId, limit, enabled, grouped]
  );

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      searchProducts(searchQuery);
    }, 300);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [searchQuery, searchProducts]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    products,
    isLoading,
    hasMore,
    error,
    refresh: () => searchProducts(searchQuery),
  };
}
