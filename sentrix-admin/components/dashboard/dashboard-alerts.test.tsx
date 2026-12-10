import { render, screen, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import type { Sale, Product, DashboardOperationalAlert } from "@/lib/types";
import { DashboardAlerts } from "./dashboard-alerts";

const sale: Sale = {
  id: "s1",
  date: "2026-08-05T12:00:00-04:00",
  clientName: "Juan Perez",
  sellerName: "Maria Lopez",
  total: 150,
  paymentMethod: "efectivo",
  status: "completada",
  subtotal: 150,
  installationCost: 0,
  tax: 0,
  discount: 0,
  sellerUserId: "u1",
  clientId: null,
  installerCommission: 0,
  items: [],
  createdAt: new Date("2026-08-05"),
} as Sale;

const product = (overrides: Partial<Product> = {}): Product =>
  ({
    id: "p1",
    code: "PROD-001",
    name: "Camara Full HD",
    category: { id: "c1", name: "Seguridad" },
    stock: 3,
    minimumStock: 10,
    unit: "un",
    purchasePrice: 50,
    salePrice: 80,
    categoryId: "c1",
    active: true,
    createdAt: new Date(),
    ...overrides,
  }) as Product;

function renderAlerts(overrides: {
  recentSales?: Sale[];
  lowStockProducts?: Product[];
  operationalAlerts?: DashboardOperationalAlert[];
} = {}) {
  return render(
    <DashboardAlerts
      recentSales={overrides.recentSales ?? []}
      lowStockProducts={overrides.lowStockProducts ?? []}
      operationalAlerts={overrides.operationalAlerts ?? []}
    />
  );
}

describe("DashboardAlerts", () => {
  it("renders empty states for both cards", () => {
    renderAlerts();
    expect(screen.getByText("Ventas Recientes")).toBeInTheDocument();
    expect(screen.getByText("No hay ventas registradas aún")).toBeInTheDocument();
    expect(screen.getByText("Alertas de Stock")).toBeInTheDocument();
    expect(
      screen.getByText("Todos los productos tienen stock suficiente")
    ).toBeInTheDocument();
  });

  it("renders operational alerts with severity badges and metrics", () => {
    renderAlerts({
      operationalAlerts: [
        { id: "a1", severity: "high", title: "Stock crítico", description: "3 productos", metric: 3 },
        { id: "a2", severity: "medium", title: "Ventas bajas", description: "Este mes" },
        { id: "a3", severity: "info", title: "Recordatorio", description: "Pago próximo", href: "/expenses" },
      ],
    });
    expect(screen.getByText("Alertas operativas")).toBeInTheDocument();
    expect(screen.getByText("Stock crítico")).toBeInTheDocument();
    expect(screen.getByText("Alta")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Ventas bajas")).toBeInTheDocument();
    expect(screen.getByText("Media")).toBeInTheDocument();
    expect(screen.getByText("Recordatorio")).toBeInTheDocument();
    expect(screen.getByText("Info")).toBeInTheDocument();

    const infoLink = screen.getByRole("link", { name: /Recordatorio/ });
    expect(infoLink).toHaveAttribute("href", "/expenses");
  });

  it("renders recent sales in mobile and desktop views with formatted data", () => {
    renderAlerts({ recentSales: [sale] });

    // Title and links
    expect(screen.getByText("Ventas Recientes")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver todas/ })).toHaveAttribute("href", "/sales");

    // Desktop table headers
    expect(screen.getByText("Cliente")).toBeInTheDocument();
    expect(screen.getByText("Vendedor")).toBeInTheDocument();
    expect(screen.getByText("Método")).toBeInTheDocument();
    expect(screen.getByText("Estado")).toBeInTheDocument();

    // Data appears in both views
    expect(screen.getAllByText("Juan Perez").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Efectivo").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Completada").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Bs 150").length).toBeGreaterThanOrEqual(2);
  });

  it("muestra el desglose por método en ventas con pago dividido", () => {
    renderAlerts({
      recentSales: [
        {
          ...sale,
          id: "s-mix",
          total: 40,
          paymentMethod: "mixto",
          payments: [
            { method: "efectivo", amount: 25 },
            { method: "qr", amount: 15 },
          ],
        },
      ],
    });

    // Aparece en la vista móvil y en la tabla desktop
    expect(screen.getAllByText(/Mixto/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Efectivo Bs 25 \+ QR Bs 15/).length).toBeGreaterThanOrEqual(2);
  });

  it("maps unknown statuses and payment methods to raw values", () => {
    renderAlerts({
      recentSales: [
        { ...sale, status: "reembolsada", paymentMethod: "desconocido", id: "s2" },
      ],
    });
    expect(screen.getAllByText("reembolsada").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("desconocido").length).toBeGreaterThanOrEqual(2);
  });

  it("shows stock status labels for all thresholds", () => {
    renderAlerts({
      lowStockProducts: [
        product({ id: "p0", name: "Sin stock prod", stock: 0, minimumStock: 10 }),
        product({ id: "p1", name: "Critico prod", stock: 3, minimumStock: 10 }),
        product({ id: "p2", name: "Bajo prod", stock: 8, minimumStock: 10 }),
        product({ id: "p3", name: "Normal prod", stock: 12, minimumStock: 10 }),
      ],
    });

    expect(screen.getByText("Sin stock")).toBeInTheDocument();
    expect(screen.getByText("Crítico")).toBeInTheDocument();
    expect(screen.getByText("Bajo")).toBeInTheDocument();
    expect(screen.getByText("Normal")).toBeInTheDocument();

    // Stock values shown with unit
    expect(screen.getAllByText("0 un").length).toBeGreaterThan(0);
    expect(screen.getAllByText("12 un").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Mínimo: 10").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Código: PROD-001 • Seguridad").length).toBeGreaterThan(0);
  });

  it("links to inventory", () => {
    renderAlerts({ lowStockProducts: [product()] });
    expect(screen.getByRole("link", { name: "Ver inventario" })).toHaveAttribute(
      "href",
      "/inventory"
    );
  });

  it("renders sale row inside the desktop table with formatDate", () => {
    const { container } = renderAlerts({ recentSales: [sale] });
    const table = container.querySelector("table")!;
    expect(table).toBeInTheDocument();
    expect(within(table).getByText("05/08/2026")).toBeInTheDocument();
    expect(within(table).getByText("Maria Lopez")).toBeInTheDocument();
  });
});
