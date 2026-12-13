import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import InstallationsPage from "./page";

const mocks = vi.hoisted(() => ({
  apiFetchJson: vi.fn(),
  canView: vi.fn(),
  canCreate: vi.fn(),
  routerPush: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.routerPush }),
}));
vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { id: "admin-1", role: "admin" } }),
}));
vi.mock("@/hooks/use-permissions", () => ({
  usePermissions: () => ({
    canView: mocks.canView,
    canCreate: mocks.canCreate,
  }),
}));
vi.mock("@/hooks/use-optimized-effects", () => ({
  useOptimizedEffects: () => ({
    safeCallback: (callback: () => void) => callback(),
    safeTimeout: (callback: () => void) => setTimeout(callback, 0),
  }),
}));
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));
vi.mock("@/components/common/page-header", () => ({
  PageHeader: ({
    title,
    description,
    children,
  }: {
    title: string;
    description: string;
    children: React.ReactNode;
  }) => (
    <header>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </header>
  ),
}));
vi.mock("@/components/common/no-permission", () => ({
  NoPermission: () => <div>No tienes permiso</div>,
}));
vi.mock("@/components/installations/grid-calendar", () => ({
  GridCalendar: ({
    sales,
    onDateSelect,
  }: {
    sales: Array<{ installerName?: string; total: number }>;
    onDateSelect: (date: Date) => void;
  }) => (
    <div>
      <span data-testid="sales-count">{sales.length}</span>
      <span>{sales[0]?.installerName}</span>
      <span>{sales[0]?.total}</span>
      <button
        onClick={() => onDateSelect(new Date("2026-12-02T12:00:00.000Z"))}
      >
        Ver día
      </button>
    </div>
  ),
}));
vi.mock("@/components/installations/day-installations-view", () => ({
  DayInstallationsView: ({ installations }: { installations: unknown[] }) => (
    <div data-testid="day-installations">{installations.length}</div>
  ),
}));
vi.mock("@/components/installations/installation-details-dialog", () => ({
  InstallationDetailsDialog: () => null,
}));
vi.mock("@/components/ui/confirm-dialog", () => ({
  ConfirmDialog: () => null,
}));

const installation = {
  id: "installation-1",
  saleId: "sale-1",
  createdAt: "2026-12-01T10:00:00.000Z",
  scheduledAt: "2026-12-02T12:00:00.000Z",
  clientId: "client-1",
  clientName: "Ada Lovelace",
  clientPhone: "555-0100",
  installers: [{ id: "installer-1", firstName: "Grace", lastName: "Hopper" }],
  installerCommission: 10,
  serviceType: "installation",
  status: "scheduled",
  sale: {
    date: "2026-12-01T10:00:00.000Z",
    total: 100,
    subtotal: 100,
    tax: 0,
    discount: 0,
    sellerUserId: "admin-1",
    paymentMethod: "cash",
    status: "pending",
    items: [],
  },
} as never;

describe("InstallationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.canView.mockReturnValue(true);
    mocks.canCreate.mockReturnValue(true);
    mocks.apiFetchJson.mockResolvedValue([installation]);
  });

  it("maps installation records to the calendar and day view", async () => {
    render(<InstallationsPage />);

    expect(await screen.findByTestId("sales-count")).toHaveTextContent("1");
    expect(mocks.apiFetchJson).toHaveBeenCalledWith("/api/installations");
    expect(screen.getByText("Grace Hopper")).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Gestiona todas las instalaciones programadas y su estado",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ver día" }));
    await waitFor(() =>
      expect(screen.getByTestId("day-installations")).toHaveTextContent("1"),
    );
  });

  it("does not fetch data when the user lacks view permission", () => {
    mocks.canView.mockReturnValue(false);

    render(<InstallationsPage />);

    expect(screen.getByText("No tienes permiso")).toBeInTheDocument();
    expect(mocks.apiFetchJson).not.toHaveBeenCalled();
  });
});
