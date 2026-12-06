import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryProductSearch } from "./category-product-search";
import { apiFetchJson } from "@/lib/api-config";

vi.mock("@/lib/api-config", () => ({ apiFetchJson: vi.fn() }));
vi.mock("./products-cards", () => ({
  ProductsCards: ({
    products,
    onViewDetails,
  }: {
    products: { id: string; name: string }[];
    onViewDetails: (p: unknown) => void;
  }) => (
    <>
      {products.map((p) => (
        <button key={p.id} onClick={() => onViewDetails(p)}>
          {p.name}
        </button>
      ))}
    </>
  ),
}));
vi.mock("@/components/users/users-pagination", () => ({
  UsersPagination: ({
    setCurrentPage,
  }: {
    setCurrentPage: (page: number) => void;
  }) => <button onClick={() => setCurrentPage(2)}>Página 2</button>,
}));

function mount(onViewDetail = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <CategoryProductSearch
        search="camara"
        branchId="branch-1"
        refreshKey={0}
        onViewDetail={onViewDetail}
      />
    </QueryClientProvider>,
  );
}

describe("category product search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("searches all matching products with the branch filter and opens details", async () => {
    const product = { id: "p1", name: "Cámara" };
    vi.mocked(apiFetchJson).mockResolvedValue({
      data: [product],
      pagination: { total: 13, totalPages: 2 },
    });
    const onViewDetail = vi.fn();
    mount(onViewDetail);
    fireEvent.click(await screen.findByText("Cámara"));
    expect(onViewDetail).toHaveBeenCalledWith(product);
    expect(apiFetchJson).toHaveBeenCalledWith(
      expect.stringContaining(
        "search=camara&page=1&limit=12&grouped=true&branchId=branch-1",
      ),
      expect.anything(),
    );
    fireEvent.click(screen.getByText("Página 2"));
    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(
        expect.stringContaining("page=2"),
        expect.anything(),
      ),
    );
  });
  it("shows an error instead of reporting no matches on a failed request", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("Network error"));
    mount();
    expect(await screen.findByText(/No se pudieron buscar/)).toBeTruthy();
    expect(screen.getByText("Reintentar")).toBeTruthy();
  });
});
