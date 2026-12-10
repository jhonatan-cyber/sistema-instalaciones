import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ViewportConfig } from "@/hooks/use-viewport";
import { SalesContent } from "./sales-content";
import type { Sale } from "@/lib/types";

const mockViewport = vi.fn<() => ViewportConfig>();

vi.mock("@/hooks/use-viewport", () => ({
  useViewport: () => mockViewport(),
}));

const desktopViewport: ViewportConfig = {
  mode: "desktop",
  width: 1440,
  height: 900,
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  showTable: true,
  showCards: false,
  showStats: true,
};

const mobileViewport: ViewportConfig = {
  mode: "mobile",
  width: 375,
  height: 800,
  isMobile: true,
  isTablet: false,
  isDesktop: false,
  showTable: false,
  showCards: true,
  showStats: false,
};

const tabletViewport: ViewportConfig = {
  mode: "tablet",
  width: 800,
  height: 900,
  isMobile: false,
  isTablet: true,
  isDesktop: false,
  showTable: false,
  showCards: true,
  showStats: true,
};

vi.mock("@/components/sales/sales-stats", () => ({
  SalesStats: (props: any) => (
    <div data-testid="sales-stats">total: {props.stats.total}</div>
  ),
}));

vi.mock("@/components/sales/sales-filters", () => ({
  SalesFilters: (props: any) => (
    <div data-testid="sales-filters">search: {props.search}</div>
  ),
}));

vi.mock("@/components/sales/sales-table", () => ({
  SalesTable: (props: any) => (
    <div data-testid="sales-table">rows: {props.sales.length}</div>
  ),
}));

vi.mock("@/components/sales/sales-mobile-view", () => ({
  SalesMobileView: (props: any) => (
    <div data-testid="sales-mobile-view">rows: {props.sales.length}</div>
  ),
}));

vi.mock("@/components/sales/sales-pagination", () => ({
  SalesPagination: (props: any) => (
    <div data-testid="sales-pagination">page: {props.currentPage}/{props.totalPages}</div>
  ),
}));

const sale: Sale = {
  id: "SALE-001",
  date: "2026-08-05",
  total: 100,
  paymentMethod: "efectivo",
  status: "completada",
  clientId: null,
  sellerUserId: "u1",
  subtotal: 100,
  installationCost: 0,
  tax: 0,
  discount: 0,
  installerCommission: 0,
  items: [],
  createdAt: new Date(),
} as Sale;

function renderContent() {
  return render(
    <SalesContent
      sales={[sale]}
      branches={[{ id: "b1", name: "Centro" }]}
      paginatedSales={[sale]}
      isLoading={false}
      emptyMessage="Sin ventas"
      search="juan"
      statusFilter="all"
      paymentMethodFilter="all"
      dateFilter="all"
      startDate=""
      endDate=""
      branchFilter="all"
      itemsPerPage={10}
      currentPage={2}
      totalPages={4}
      stats={{
        total: 1,
        pending: 0,
        completed: 1,
        cancelled: 0,
        totalAmount: 100,
        completedAmount: 100,
        cancelledAmount: 0,
      }}
      onSearchChange={vi.fn()}
      onStatusFilterChange={vi.fn()}
      onPaymentMethodFilterChange={vi.fn()}
      onDateFilterChange={vi.fn()}
      onStartDateChange={vi.fn()}
      onEndDateChange={vi.fn()}
      onBranchFilterChange={vi.fn()}
      onItemsPerPageChange={vi.fn()}
      onPageChange={vi.fn()}
      onEdit={vi.fn()}
      onView={vi.fn()}
      onDelete={vi.fn()}
      onCancel={vi.fn()}
      canEdit={true}
      canDelete={true}
      canViewDetails={true}
      canToggleStatus={true}
    />
  );
}

describe("SalesContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockViewport.mockReturnValue(desktopViewport);
  });

  it("renders stats, filters, table and pagination on desktop", () => {
    renderContent();
    expect(screen.getByTestId("sales-stats")).toHaveTextContent("total: 1");
    expect(screen.getByTestId("sales-filters")).toHaveTextContent("search: juan");
    expect(screen.getByTestId("sales-table")).toHaveTextContent("rows: 1");
    expect(screen.getByTestId("sales-pagination")).toHaveTextContent("page: 2/4");
    expect(screen.queryByTestId("sales-mobile-view")).not.toBeInTheDocument();
  });

  it("shows stats and mobile view on mobile, and hides the table", () => {
    mockViewport.mockReturnValue(mobileViewport);
    renderContent();
    expect(screen.getByTestId("sales-stats")).toHaveTextContent("total: 1");
    expect(screen.queryByTestId("sales-table")).not.toBeInTheDocument();
    expect(screen.getByTestId("sales-mobile-view")).toHaveTextContent("rows: 1");
    expect(screen.getByTestId("sales-pagination")).toBeInTheDocument();
    expect(screen.getByTestId("sales-filters")).toBeInTheDocument();
  });

  it("shows mobile view on tablet", () => {
    mockViewport.mockReturnValue(tabletViewport);
    renderContent();
    expect(screen.getByTestId("sales-mobile-view")).toBeInTheDocument();
    expect(screen.queryByTestId("sales-table")).not.toBeInTheDocument();
    expect(screen.getByTestId("sales-stats")).toBeInTheDocument();
  });
});
