import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ReportFilters } from "./report-filters";
import { toLocalDateStr } from "@/lib/format-utils";

function baseProps<T extends object>(overrides: T = {} as T) {
  return {
    startDate: "2026-08-01",
    endDate: "2026-08-10",
    selectedBranch: "all",
    branches: [
      { id: "1", name: "Sucursal A" },
      { id: "2", name: "Sucursal B" },
    ],
    onStartDateChange: vi.fn(),
    onEndDateChange: vi.fn(),
    onBranchChange: vi.fn(),
    ...overrides,
  };
}

describe("ReportFilters", () => {
  it("renderiza título, descripción y los 7 presets", () => {
    render(<ReportFilters {...baseProps()} />);
    expect(screen.getByText("Filtros de Reporte")).toBeInTheDocument();
    expect(
      screen.getByText("Selecciona el período y parámetros para generar el reporte")
    ).toBeInTheDocument();
    for (const label of ["Hoy", "Última semana", "Este mes", "Mes anterior", "Trimestre ▾", "Bimestre ▾", "Este año"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('preset "Hoy" fija inicio y fin en la fecha actual', async () => {
    const user = userEvent.setup();
    const props = baseProps();
    render(<ReportFilters {...props} />);
    await user.click(screen.getByText("Hoy"));
    expect(props.onStartDateChange).toHaveBeenCalledWith(toLocalDateStr());
    expect(props.onEndDateChange).toHaveBeenCalledWith(toLocalDateStr());
  });

  it('preset "Mes anterior" fija el rango del mes previo', async () => {
    const user = userEvent.setup();
    const props = baseProps();
    render(<ReportFilters {...props} />);
    await user.click(screen.getByText("Mes anterior"));
    const now = new Date();
    const start = toLocalDateStr(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    const end = toLocalDateStr(new Date(now.getFullYear(), now.getMonth(), 0));
    expect(props.onStartDateChange).toHaveBeenCalledWith(start);
    expect(props.onEndDateChange).toHaveBeenCalledWith(end);
  });

  it('preset "Este año" fija desde el 1 de enero hasta hoy', async () => {
    const user = userEvent.setup();
    const props = baseProps();
    render(<ReportFilters {...props} />);
    await user.click(screen.getByText("Este año"));
    expect(props.onStartDateChange).toHaveBeenCalledWith(
      toLocalDateStr(new Date(new Date().getFullYear(), 0, 1))
    );
    expect(props.onEndDateChange).toHaveBeenCalledWith(toLocalDateStr());
  });

  it("abre el selector de trimestre y aplica el trimestre actual", async () => {
    const user = userEvent.setup();
    const props = baseProps();
    const { container } = render(<ReportFilters {...props} />);
    await user.click(screen.getByText("Trimestre ▾"));
    expect(screen.getByText("Selecciona el trimestre:")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Aplicar" }));
    const now = new Date();
    const qi = Math.floor(now.getMonth() / 3);
    expect(props.onStartDateChange).toHaveBeenCalledWith(
      toLocalDateStr(new Date(now.getFullYear(), qi * 3, 1))
    );
    expect(props.onEndDateChange).toHaveBeenCalledWith(
      toLocalDateStr(new Date(now.getFullYear(), qi * 3 + 3, 0))
    );
    // El picker se cierra tras aplicar
    expect(screen.queryByText("Selecciona el trimestre:")).not.toBeInTheDocument();
    void container;
  });

  it("cierra el selector de trimestre con la X", async () => {
    const user = userEvent.setup();
    const props = baseProps();
    render(<ReportFilters {...props} />);
    await user.click(screen.getByText("Trimestre ▾"));
    expect(screen.getByText("Selecciona el trimestre:")).toBeInTheDocument();
    await user.click(document.querySelector(".lucide-x")!.closest("button")!);
    expect(screen.queryByText("Selecciona el trimestre:")).not.toBeInTheDocument();
    expect(props.onStartDateChange).not.toHaveBeenCalled();
  });

  it("abre el selector de bimestre y aplica el bimestre actual", async () => {
    const user = userEvent.setup();
    const props = baseProps();
    render(<ReportFilters {...props} />);
    await user.click(screen.getByText("Bimestre ▾"));
    expect(screen.getByText("Selecciona el bimestre:")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Aplicar" }));
    const now = new Date();
    const bi = Math.floor(now.getMonth() / 2);
    expect(props.onStartDateChange).toHaveBeenCalledWith(
      toLocalDateStr(new Date(now.getFullYear(), bi * 2, 1))
    );
    expect(props.onEndDateChange).toHaveBeenCalledWith(
      toLocalDateStr(new Date(now.getFullYear(), bi * 2 + 2, 0))
    );
  });

  it("cambia las fechas desde los inputs de fecha", () => {
    const props = baseProps();
    const { container } = render(<ReportFilters {...props} />);
    const [startInput, endInput] = container.querySelectorAll('input[type="date"]');
    // fireEvent.change para el input controlado
    fireEvent.change(startInput, { target: { value: "2026-09-01" } });
    fireEvent.change(endInput, { target: { value: "2026-09-30" } });
    expect(props.onStartDateChange).toHaveBeenCalledWith("2026-09-01");
    expect(props.onEndDateChange).toHaveBeenCalledWith("2026-09-30");
  });

  it("cambia la sucursal desde el select", async () => {
    const user = userEvent.setup();
    const props = baseProps();
    render(<ReportFilters {...props} />);
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Sucursal A" }));
    expect(props.onBranchChange).toHaveBeenCalledWith("1");
  });

  it("llama a onRefresh y onExport desde los botones", async () => {
    const user = userEvent.setup();
    const props = baseProps({ onRefresh: vi.fn(), onExport: vi.fn() });
    render(<ReportFilters {...props} />);
    await user.click(screen.getByRole("button", { name: /Actualizar/ }));
    expect(props.onRefresh).toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(props.onExport).toHaveBeenCalled();
  });

  it("deshabilita Actualizar mientras carga", async () => {
    const user = userEvent.setup();
    const props = baseProps({ onRefresh: vi.fn(), isLoading: true });
    render(<ReportFilters {...props} />);
    const refresh = screen.getByRole("button", { name: /Actualizar/ });
    expect(refresh).toBeDisabled();
    await user.click(refresh);
    expect(props.onRefresh).not.toHaveBeenCalled();
  });

  it("alterna la comparación de meses y muestra el resumen", async () => {
    const user = userEvent.setup();
    const onComparisonToggle = vi.fn();
    const props = baseProps({
      showComparison: true,
      comparisonEnabled: true,
      onComparisonToggle,
      compareStartDate: "2026-07-01",
      compareEndDate: "2026-07-31",
    });
    render(<ReportFilters {...props} />);
    await user.click(screen.getByRole("button", { name: /Comparando meses/ }));
    expect(onComparisonToggle).toHaveBeenCalled();
    expect(screen.getByText("Selecciona los meses a comparar:")).toBeInTheDocument();
    // El resumen parte el texto en spans: Comparando: {fecha} → {fecha}
    expect(screen.getByText(/Comparando:/)).toBeInTheDocument();
    expect(screen.getAllByText("2026-07-01").length).toBeGreaterThan(0);
  });

  it("cambia el mes 'Desde' de la comparación", async () => {
    const user = userEvent.setup();
    const onCompareStartDateChange = vi.fn();
    const props = baseProps({
      showComparison: true,
      comparisonEnabled: true,
      compareStartDate: "2026-07-01",
      compareEndDate: "2026-07-31",
      onCompareStartDateChange,
    });
    render(<ReportFilters {...props} />);
    // combobox[0] = sucursal, [1] = mes Desde, [2] = año Desde, ...
    await user.click(screen.getAllByRole("combobox")[1]);
    await user.click(await screen.findByRole("option", { name: "Marzo" }));
    expect(onCompareStartDateChange).toHaveBeenCalledWith("2026-03-01");
  });

  it("renderiza additionalFilters en vez de los botones", () => {
    const props = baseProps({
      additionalFilters: <div data-testid="extra-filters">Filtros extra</div>,
      onRefresh: vi.fn(),
      onExport: vi.fn(),
    });
    render(<ReportFilters {...props} />);
    expect(screen.getByTestId("extra-filters")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Actualizar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Exportar PDF/ })).not.toBeInTheDocument();
  });
});
