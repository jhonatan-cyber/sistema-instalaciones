import { describe, expect, it } from "vitest";
import * as charts from "./lazy-charts";

// Este archivo es un re-export puro de recharts; el test verifica que los
// exports existan para que istanbul cubra las sentencias del módulo (los
// tests de los tabs lo mockean, así que este es el único punto de cobertura).
describe("lazy-charts", () => {
  it("re-exporta los componentes de recharts", () => {
    expect(charts.BarChart).toBeDefined();
    expect(charts.LineChart).toBeDefined();
    expect(charts.PieChart).toBeDefined();
    expect(charts.AreaChart).toBeDefined();
    expect(charts.ComposedChart).toBeDefined();
    expect(charts.RadarChart).toBeDefined();
    expect(charts.XAxis).toBeDefined();
    expect(charts.YAxis).toBeDefined();
    expect(charts.CartesianGrid).toBeDefined();
    expect(charts.Tooltip).toBeDefined();
    expect(charts.LabelList).toBeDefined();
    expect(charts.Legend).toBeDefined();
    expect(charts.Bar).toBeDefined();
    expect(charts.Line).toBeDefined();
    expect(charts.Pie).toBeDefined();
    expect(charts.Cell).toBeDefined();
    expect(charts.Area).toBeDefined();
    expect(charts.Radar).toBeDefined();
    expect(charts.PolarGrid).toBeDefined();
    expect(charts.PolarAngleAxis).toBeDefined();
    expect(charts.PolarRadiusAxis).toBeDefined();
    expect(charts.ResponsiveContainer).toBeDefined();
  });
});
