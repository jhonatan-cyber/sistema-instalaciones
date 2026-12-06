import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { ExpensesContent } from "./expenses-content";
import type { Expense } from "@/lib/types";

vi.mock("@/components/expenses/expenses-stats", () => ({
  ExpensesStats: (props: any) => (
    <div data-testid="expenses-stats">
      total: {props.totalExpenses} amount: {props.totalAmount}
    </div>
  ),
}));

vi.mock("@/components/expenses/expenses-filters", () => ({
  ExpensesFilters: (props: any) => (
    <div data-testid="expenses-filters">search: {props.search}</div>
  ),
}));

vi.mock("@/components/expenses/expenses-table", () => ({
  ExpensesTable: (props: any) => (
    <div data-testid="expenses-table">rows: {props.expenses.length}</div>
  ),
}));

vi.mock("@/components/expenses/expenses-mobile-view", () => ({
  ExpensesMobileView: (props: any) => (
    <div data-testid="expenses-mobile-view">rows: {props.expenses.length}</div>
  ),
}));

vi.mock("@/components/expenses/expenses-pagination", () => ({
  ExpensesPagination: (props: any) => (
    <div data-testid="expenses-pagination">page: {props.currentPage}/{props.totalPages}</div>
  ),
}));

const expense: Expense = {
  id: "EXP-001",
  date: "2026-08-05",
  description: "Internet",
  amount: 150,
  category: "Servicios",
  responsibleUserId: "u1",
  createdAt: new Date(),
} as Expense;

function renderContent() {
  return render(
    <ExpensesContent
      expenses={[expense]}
      paginatedExpenses={[expense]}
      isLoading={false}
      emptyMessage="Sin gastos"
      search="internet"
      categoryFilter="all"
      dateFilter="all"
      itemsPerPage={10}
      currentPage={2}
      totalPages={4}
      stats={{ total: 1, totalAmount: 150, thisMonth: 1, lastMonth: 0 }}
      categories={["Servicios"]}
      onSearchChange={vi.fn()}
      onCategoryFilterChange={vi.fn()}
      onDateFilterChange={vi.fn()}
      onItemsPerPageChange={vi.fn()}
      onPageChange={vi.fn()}
      onEdit={vi.fn()}
      onView={vi.fn()}
      onDelete={vi.fn()}
      canEdit={true}
      canDelete={true}
      canViewDetails={true}
    />
  );
}

describe("ExpensesContent", () => {
  it("renders stats, filters, table, mobile view and pagination", () => {
    renderContent();
    expect(screen.getByTestId("expenses-stats")).toHaveTextContent("total: 1 amount: 150");
    expect(screen.getByTestId("expenses-filters")).toHaveTextContent("search: internet");
    expect(screen.getByTestId("expenses-table")).toHaveTextContent("rows: 1");
    expect(screen.getByTestId("expenses-mobile-view")).toHaveTextContent("rows: 1");
    expect(screen.getByTestId("expenses-pagination")).toHaveTextContent("page: 2/4");
  });
});
