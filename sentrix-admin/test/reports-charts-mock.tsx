










import React from "react";



const SAMPLE_PAYLOAD = {
  date: "2026-08-05",
  total: 12500,
  orders: 42,
  name: "Producto Demo",
  quantity: 8,
  investment: 3000,
  profit: 950,
  method: "efectivo",
  count: 30,
  percentage: 71.4,
  hour: "12:00",
  branch: "Sucursal Centro",
  category: "Servicios",
  value: 4000,
  saleValue: 5200,
  soldQty90d: 25,
  revenue90d: 18000,
  profit90d: 4200,
  stock: 14,
  sales: 2000,
  customers: 11,
  forecast: 2300,
  reason: "Merma",
  amount: 150,
  income: 8000,
  expenses: 3500,
  inflow: 1200,
  outflow: 600,
  balance: 900,
  product: "Artículo X",
};

function Chart({
  children,
  onClick,
}: {
  children?: React.ReactNode;
  onClick?: unknown;
}) {



  const handleClick = typeof onClick === "function" ? onClick : undefined;
  return (
    <div data-testid="chart-stub">
      {handleClick ? (
        <button
          type="button"
          data-testid="chart-bar-click"
          onClick={() => handleClick({ payload: SAMPLE_PAYLOAD })}
        >
          bar-click
        </button>
      ) : null}
      {children}
    </div>
  );
}

function Axis() {
  return <div data-testid="chart-axis" />;
}

function TooltipStub({ content }: { content?: unknown }) {
  if (typeof content !== "function") {
    return <div data-testid="chart-tooltip" />;
  }
  return (
    <div data-testid="chart-tooltip">
      {content({ active: true, payload: [{ payload: SAMPLE_PAYLOAD }] })}
    </div>
  );
}

function PieStub({
  data = [],
  label,
  children,
}: {
  data?: unknown[];
  label?: unknown;
  children?: React.ReactNode;
}) {
  return (
    <div data-testid="chart-pie">
      {data.map((entry, i) => (
        <React.Fragment key={i}>
          {typeof label === "function" ? <span>{label(entry)}</span> : null}
          {children}
        </React.Fragment>
      ))}
    </div>
  );
}

function CellStub({ fill }: { fill?: string }) {


  return <div data-testid="chart-cell" data-fill={fill} />;
}



export const BarChart = Chart;
export const LineChart = Chart;
export const PieChart = Chart;
export const AreaChart = Chart;
export const ComposedChart = Chart;
export const RadarChart = Chart;
export const XAxis = Axis;
export const YAxis = Axis;
export const CartesianGrid = Axis;
export const Tooltip = TooltipStub;
export const Legend = Axis;
export const Bar = Chart;
export const Line = Chart;
export const Pie = PieStub;
export const Cell = CellStub;
export const Area = Chart;
export const Radar = Chart;
export const PolarGrid = Axis;
export const PolarAngleAxis = Axis;
export const PolarRadiusAxis = Axis;
export const ResponsiveContainer = ({ children }: { children?: React.ReactNode }) => (
  <div data-testid="responsive-container">{children}</div>
);



export const LazyBarChart = Chart;
export const LazyLineChart = Chart;
export const LazyPieChart = Chart;
export const LazyAreaChart = Chart;
