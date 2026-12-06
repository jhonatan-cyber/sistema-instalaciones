import { render, screen } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import { CashContent } from "./cash-content"
import type { CashRecord } from "@/lib/types"

vi.mock("@/components/cash/cash-stats", () => ({
  CashStats: ({ totalRecords, totalIncome, isLoading }: any) => (
    <div data-testid="cash-stats">{String(totalRecords)}|{String(totalIncome)}|{String(isLoading)}</div>
  ),
}))

vi.mock("@/components/cash/cash-filters", () => ({
  CashFilters: ({ search, branchFilter }: any) => (
    <div data-testid="cash-filters">{search}|{branchFilter}</div>
  ),
}))

vi.mock("@/components/cash/cash-cards", () => ({
  CashCards: ({ records }: any) => <div data-testid="cash-cards">{records.length}</div>,
}))

vi.mock("@/components/cash/cash-pagination", () => ({
  CashPagination: ({ currentPage, totalPages }: any) => (
    <div data-testid="cash-pagination">{currentPage}/{totalPages}</div>
  ),
}))

const record = {
  id: "cr1",
  date: "2026-08-01",
  openingBalance: 100,
  cashIncome: 50,
  cashExpenses: 0,
  closingBalance: 150,
  userId: "u1",
  status: "open",
} as unknown as CashRecord

const stats = {
  totalRecords: 5,
  totalIncome: 1000,
  totalExpense: 200,
  balance: 800,
  openCashes: 2,
  closedCashes: 3,
  totalSales: 10,
  totalCancelledSales: 1,
  totalExpenseRecords: 4,
}

const baseProps = {
  cashRecords: [record],
  paginatedCashRecords: [record],
  isLoading: false,
  emptyMessage: "Sin registros",
  search: "CAJA",
  selectedDates: [] as Date[],
  branchFilter: "all",
  monthFilter: "all",
  itemsPerPage: 10,
  currentPage: 2,
  totalPages: 3,
  stats,
  activeBranches: [{ id: "b1", name: "Sucursal Centro" }],
  onSearchChange: vi.fn(),
  onDatesChange: vi.fn(),
  onBranchFilterChange: vi.fn(),
  onMonthFilterChange: vi.fn(),
  onItemsPerPageChange: vi.fn(),
  onPageChange: vi.fn(),
  onEdit: vi.fn(),
  onView: vi.fn(),
  onDelete: vi.fn(),
  onCloseCash: vi.fn(),
  canEdit: true,
  canDelete: true,
  canViewDetails: true,
}

describe("CashContent", () => {
  it("renderiza las estadísticas en desktop y móvil con los valores", () => {
    render(<CashContent {...baseProps} />)
    const statsEls = screen.getAllByTestId("cash-stats")
    expect(statsEls).toHaveLength(2)
    for (const el of statsEls) {
      expect(el.textContent).toContain("5")
      expect(el.textContent).toContain("1000")
    }
  })

  it("pasa isLoading a las estadísticas", () => {
    render(<CashContent {...baseProps} isLoading />)
    const [statsEl] = screen.getAllByTestId("cash-stats")
    expect(statsEl.textContent).toContain("true")
  })

  it("pasa los filtros, registros paginados y la paginación", () => {
    render(<CashContent {...baseProps} />)
    expect(screen.getByTestId("cash-filters").textContent).toBe("CAJA|all")
    expect(screen.getByTestId("cash-cards").textContent).toBe("1")
    expect(screen.getByTestId("cash-pagination").textContent).toBe("2/3")
  })
})
