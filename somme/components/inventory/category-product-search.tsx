"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetchJson } from "@/lib/api-config";
import type { Product } from "@/lib/types";
import { ProductsCards } from "./products-cards";
import { UsersPagination } from "@/components/users/users-pagination";

export function CategoryProductSearch({
  search,
  branchId,
  refreshKey,
  onViewDetail,
}: {
  search: string;
  branchId: string;
  refreshKey: number;
  onViewDetail: (product: Product) => void;
}) {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      "products",
      "category-search",
      search,
      branchId,
      page,
      refreshKey,
    ],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({
        search,
        page: String(page),
        limit: "12",
        grouped: "true",
      });
      if (branchId && branchId !== "all" && branchId !== "none")
        params.set("branchId", branchId);
      return apiFetchJson<{
        data: Product[];
        pagination: { total: number; totalPages: number };
      }>(`/api/products?${params}`, { signal });
    },
  });

  return (
    <section
      className="space-y-4"
      aria-label="Productos encontrados"
      aria-live="polite"
    >
      <h2 className="text-lg font-semibold">
        Productos{data ? ` (${data.pagination.total})` : ""}
      </h2>
      {isError ? (
        <div className="text-sm text-destructive">
          No se pudieron buscar los productos.{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : (
        <ProductsCards
          products={data?.data ?? []}
          isLoading={isLoading}
          emptyMessage="No se encontraron productos que coincidan con la búsqueda"
          onViewDetails={onViewDetail}
          canEdit={false}
          canDelete={false}
          canToggleStatus={false}
        />
      )}
      {data && data.pagination.totalPages > 1 && (
        <UsersPagination
          currentPage={page}
          totalPages={data.pagination.totalPages}
          setCurrentPage={setPage}
        />
      )}
    </section>
  );
}
