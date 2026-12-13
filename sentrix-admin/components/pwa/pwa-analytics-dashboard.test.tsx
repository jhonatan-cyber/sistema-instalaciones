import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PWAAnalyticsDashboard } from "./pwa-analytics-dashboard";

const mocks = vi.hoisted(() => ({
  getUsageStats: vi.fn(),
  getHighPriorityPages: vi.fn(),
  exportData: vi.fn(),
  getCompressionStats: vi.fn(),
  clearCompressionStats: vi.fn(),
  getConnectionInfo: vi.fn(),
  getCacheStats: vi.fn(),
  getPerformanceMetrics: vi.fn(),
}));

vi.mock("@/lib/pwa-analytics", () => ({
  usePWAAnalytics: () => ({
    getUsageStats: mocks.getUsageStats,
    getHighPriorityPages: mocks.getHighPriorityPages,
    exportData: mocks.exportData,
  }),
}));
vi.mock("@/lib/pwa-compression", () => ({
  usePWACompression: () => ({
    getStats: mocks.getCompressionStats,
    clearStats: mocks.clearCompressionStats,
  }),
}));
vi.mock("@/hooks/use-pwa-tracking", () => ({
  usePWAConnection: () => ({
    getConnectionInfo: mocks.getConnectionInfo,
    getCacheStats: mocks.getCacheStats,
  }),
  usePWAPerformance: () => ({
    getPerformanceMetrics: mocks.getPerformanceMetrics,
  }),
}));

vi.mock("@/components/reports/lazy-charts", () => {
  const Chart = ({ children }: { children?: ReactNode }) => (
    <div data-testid="chart">{children}</div>
  );
  return {
    BarChart: Chart,
    Bar: Chart,
    CartesianGrid: Chart,
    XAxis: Chart,
    YAxis: Chart,
    Tooltip: Chart,
    ResponsiveContainer: Chart,
    PieChart: Chart,
    Pie: Chart,
    Cell: Chart,
  };
});

describe("PWAAnalyticsDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUsageStats.mockResolvedValue({
      totalVisits: 42,
      uniquePages: 5,
      offlineVisits: 2,
      topPages: [{ path: "/protected/reports", visits: 20, priority: "high" }],
    });
    mocks.getHighPriorityPages.mockReturnValue(["/protected/reports"]);
    mocks.exportData.mockResolvedValue({ exported: true });
    mocks.getCompressionStats.mockReturnValue({
      averageCompressionRatio: 25.6,
      totalFiles: 4,
      methodStats: { gzip: 4 },
    });
    mocks.clearCompressionStats.mockReturnValue(undefined);
    mocks.getConnectionInfo.mockReturnValue({
      isOnline: true,
      effectiveType: "4g",
      downlink: 10,
      rtt: 50,
    });
    mocks.getCacheStats.mockResolvedValue({ pageViews: [], apiCalls: [] });
    mocks.getPerformanceMetrics.mockReturnValue({
      performanceGrade: "A",
      isGoodPerformance: true,
      loadTime: 1200,
      firstContentfulPaint: 900,
      largestContentfulPaint: 1300,
    });
  });

  it("renders usage and performance metrics from the analytics hooks", async () => {
    render(<PWAAnalyticsDashboard />);

    expect(
      await screen.findByText("PWA Analytics Dashboard"),
    ).toBeInTheDocument();
    expect(screen.getByText("Total Visitas")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("5 páginas únicas")).toBeInTheDocument();
    expect(screen.getByText("25.6%")).toBeInTheDocument();
    expect(screen.getByText("1200ms carga")).toBeInTheDocument();
    expect(screen.getByText("reports")).toBeInTheDocument();
    expect(mocks.getUsageStats).toHaveBeenCalledOnce();
  });

  it("clears compression statistics and refreshes the displayed aggregate", async () => {
    render(<PWAAnalyticsDashboard />);
    await screen.findByText("PWA Analytics Dashboard");
    const callsBeforeReset = mocks.getCompressionStats.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: "Limpiar Stats" }));

    await waitFor(() =>
      expect(mocks.clearCompressionStats).toHaveBeenCalledOnce(),
    );
    expect(mocks.getCompressionStats).toHaveBeenCalledTimes(
      callsBeforeReset + 1,
    );
  });
});
