import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrency, formatPaymentLabel, getPaymentColor } from "@/lib/format-utils";
import { sanitizePdfText as s } from "@/lib/pdf-utils";
import { PAGE_W, MARGIN, CONTENT_W, sectionTitle, checkPage, kpiBox, miniBar, tableEndY } from "@/lib/pdf-helpers";

interface TopProduct {
  name: string;
  quantity: number;
  total: number;
  investment: number;
  profit: number;
}

interface SaleItem {
  id: string;
  date: string;
  client: string;
  seller: string;
  branch: string;
  paymentMethod: string;
  payments?: { method: string; amount: number }[] | null;
  products: string;
  subtotal: number;
  discount: number;
  total: number;
  investment: number;
  profit: number;
}

interface SalesData {
  totalSales: number;
  totalOrders: number;
  averageTicket: number;
  totalCustomers: number;
  totalItems: number;
  cancelledSales: number;
  totalInvestment: number;
  totalProfit: number;
  profitMargin: number;
  salesByDay: { date: string; total: number; orders: number }[];
  topProducts: TopProduct[];
  salesByBranch: { branch: string; total: number; count?: number }[];
  salesByPaymentMethod: { method: string; total: number; count: number; percentage: number }[];
  salesByHour: { hour: string; total: number; orders: number }[];
  salesList: SaleItem[];
  comparison?: {
    totalSales: number;
    totalOrders: number;
    averageTicket: number;
    totalCustomers: number;
  };
}

interface ExportOptions {
  startDate: string;
  endDate: string;
  branchName: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "")
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : normalized
  const value = parseInt(full, 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function paymentMethodLegend(
  doc: jsPDF,
  items: { method: string; total: number; percentage: number }[],
  startY: number,
): number {
  const sorted = [...items].sort((a, b) => b.total - a.total)
  const cols = 2
  const itemW = CONTENT_W / cols
  const rowH = 6

  sorted.forEach((item, index) => {
    const col = index % cols
    const row = Math.floor(index / cols)
    const x = MARGIN + col * itemW
    const y = startY + row * rowH

    doc.setFillColor(...hexToRgb(getPaymentColor(item.method)))
    doc.roundedRect(x, y - 3, 3, 3, 0.6, 0.6, "F")

    doc.setFontSize(7.5)
    doc.setFont("helvetica", "normal")
    doc.setTextColor(50, 50, 50)
    doc.text(
      s(`${formatPaymentLabel(item.method)}: ${formatCurrency(item.total)} (${item.percentage.toFixed(1)}%)`),
      x + 5,
      y,
    )
  })

  return startY + Math.ceil(sorted.length / cols) * rowH + 4
}

// ─── main ────────────────────────────────────────────────────────────────────

export function exportSalesReportPDF(data: SalesData, opts: ExportOptions) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  let y = 0;

  // ══════════════════════════════════════════════════════════════════════════
  // PORTADA
  // ══════════════════════════════════════════════════════════════════════════
  doc.setFillColor(15, 15, 15);
  doc.rect(0, 0, PAGE_W, 42, "F");

  // Nombre empresa
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("SOMME", MARGIN, 16);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(180, 180, 180);
  doc.text(s("Sistema de Gestión Empresarial"), MARGIN, 22);

  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text(s("Reporte de Ventas"), MARGIN, 32);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(200, 200, 200);
  doc.text(s(`Período: ${opts.startDate}  →  ${opts.endDate}   |   Sucursal: ${opts.branchName}`), MARGIN, 38);
  doc.text(
    `Generado: ${new Date().toLocaleDateString("es-BO")} ${new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })}`,
    PAGE_W - MARGIN,
    38,
    { align: "right" }
  );

  y = 52;

  // ══════════════════════════════════════════════════════════════════════════
  // 1. KPIs PRINCIPALES
  // ══════════════════════════════════════════════════════════════════════════
  y = sectionTitle(doc, "Resumen General", y);

  const colW = (CONTENT_W - 6) / 4;
  const kpis = [
    { label: s("Total Ventas"), value: formatCurrency(data.totalSales), accent: [16, 185, 129] as [number,number,number] },
    { label: s("Total Órdenes"), value: String(data.totalOrders), accent: [59, 130, 246] as [number,number,number] },
    { label: s("Ticket Promedio"), value: formatCurrency(data.averageTicket), accent: [139, 92, 246] as [number,number,number] },
    { label: s("Clientes Únicos"), value: String(data.totalCustomers), accent: [245, 158, 11] as [number,number,number] },
    { label: s("Items Vendidos"), value: String(data.totalItems), accent: [30, 30, 30] as [number,number,number] },
    { label: s("Canceladas"), value: String(data.cancelledSales), accent: [239, 68, 68] as [number,number,number] },
    {
      label: s("Tasa de Éxito"),
      value: data.totalOrders > 0
        ? `${((data.totalOrders / (data.totalOrders + data.cancelledSales)) * 100).toFixed(1)}%`
        : "0%",
      accent: [16, 185, 129] as [number,number,number],
    },
  ];

  kpis.forEach((k, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    kpiBox(doc, k.label, k.value, MARGIN + col * (colW + 2), y + row * 22, colW, k.accent);
  });
  y += Math.ceil(kpis.length / 4) * 22 + 6;

  // ══════════════════════════════════════════════════════════════════════════
  // 2. INVERSIÓN vs GANANCIA
  // ══════════════════════════════════════════════════════════════════════════
  y = checkPage(doc, y, 50);
  y = sectionTitle(doc, s("Contraste Inversión vs Ganancia"), y);

  const halfW = (CONTENT_W - 4) / 2;
  kpiBox(doc, s("Total Invertido (Costo)"), formatCurrency(data.totalInvestment), MARGIN, y, halfW, [239, 68, 68]);
  kpiBox(doc, s("Ganancia Neta"), formatCurrency(data.totalProfit), MARGIN + halfW + 4, y, halfW, [16, 185, 129]);
  y += 22;

  // Barra de progreso inversión/ganancia
  const barTotal = data.totalInvestment + data.totalProfit;
  if (barTotal > 0) {
    const investRatio = data.totalInvestment / barTotal;
    doc.setFillColor(239, 68, 68);
    doc.roundedRect(MARGIN, y, CONTENT_W * investRatio, 6, 1, 1, "F");
    doc.setFillColor(16, 185, 129);
    doc.roundedRect(MARGIN + CONTENT_W * investRatio, y, CONTENT_W * (1 - investRatio), 6, 1, 1, "F");
    doc.setFontSize(7);
    doc.setTextColor(100);
    doc.text(
      s(`Inversión ${data.totalInvestment > 0 ? ((data.totalInvestment / barTotal) * 100).toFixed(1) : 0}%   |   Ganancia ${data.profitMargin.toFixed(1)}%   |   Margen neto sobre ventas: ${data.profitMargin.toFixed(2)}%`),
      MARGIN,
      y + 11
    );
    y += 16;
  }

  // Tabla inversión por producto
  if (data.topProducts.length > 0) {
    y += 2;
    autoTable(doc, {
      startY: y,
      head: [["Producto", s("Cant."), s("Ingresos"), s("Inversión"), s("Ganancia"), "Margen"]],
      body: data.topProducts.map((p) => [
        s(p.name),
        p.quantity,
        formatCurrency(p.total),
        formatCurrency(p.investment),
        formatCurrency(p.profit),
        p.total > 0 ? `${((p.profit / p.total) * 100).toFixed(1)}%` : "0%",
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: {
        1: { halign: "center" },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "center" },
      },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 3. PRODUCTOS MÁS VENDIDOS (gráfica)
  // ══════════════════════════════════════════════════════════════════════════
  if (data.topProducts.length > 0) {
    y = checkPage(doc, y, 55);
    y = sectionTitle(doc, s("Top 10 Productos Más Vendidos"), y);

    miniBar(
      doc,
      data.topProducts.slice(0, 10).map((p) => ({ label: p.name, value: p.quantity })),
      MARGIN, y, CONTENT_W, 32, [59, 130, 246]
    );
    y += 42;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 4. MÉTODOS DE PAGO con porcentajes
  // ══════════════════════════════════════════════════════════════════════════
  if (data.salesByPaymentMethod.length > 0) {
    y = checkPage(doc, y, 40);
    y = sectionTitle(doc, s("Ventas por Método de Pago"), y);

    autoTable(doc, {
      startY: y,
      head: [[s("Método"), "Transacciones", "Total", "% del Total"]],
      body: data.salesByPaymentMethod.map((m) => [
        s(formatPaymentLabel(m.method)),
        m.count,
        formatCurrency(m.total),
        `${m.percentage.toFixed(1)}%`,
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "center" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 8;

    // Mini gráfica métodos de pago
    y = checkPage(doc, y, 42);
    miniBar(
      doc,
      data.salesByPaymentMethod.map((m) => ({
        label: formatPaymentLabel(m.method),
        value: m.total,
      })),
      MARGIN, y, CONTENT_W, 28, [139, 92, 246]
    );
    y += 34;

    // Leyenda con los colores por método (igual que el pie chart del tab)
    y = paymentMethodLegend(doc, data.salesByPaymentMethod, y);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // VENTAS POR SUCURSAL con gráfica
  // ══════════════════════════════════════════════════════════════════════════
  // Cuando se filtra por sucursal específica, construimos el array con esa sucursal
  const branchData = data.salesByBranch.length > 0
    ? data.salesByBranch
    : [{ branch: opts.branchName, total: data.totalSales, count: data.totalOrders }]

  if (branchData.length > 0 && data.totalSales > 0) {
    y = checkPage(doc, y, 55);
    y = sectionTitle(doc, "Ventas por Sucursal", y);

    if (branchData.length > 1) {
      miniBar(
        doc,
        branchData.map((b) => ({ label: b.branch, value: b.total })),
        MARGIN, y, CONTENT_W, 28, [16, 185, 129]
      );
      y += 38;
    }

    const branchTotals = branchData.reduce(
      (acc, b) => ({ count: acc.count + (b.count ?? 0), total: acc.total + b.total }),
      { count: 0, total: 0 },
    );

    autoTable(doc, {
      startY: y,
      head: [["Sucursal", "Transacciones", s("Total Ventas"), "% del Total"]],
      body: branchData.map((b) => [
        s(b.branch),
        b.count ?? 0,
        formatCurrency(b.total),
        data.totalSales > 0 ? `${((b.total / data.totalSales) * 100).toFixed(1)}%` : "0%",
      ]),
      foot: [[
        s("Total general"),
        branchTotals.count,
        formatCurrency(branchTotals.total),
        data.totalSales > 0 ? "100.0%" : "0%",
      ]],
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      footStyles: { fillColor: [240, 240, 240], textColor: 30, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "center" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // VENTAS DIARIAS con gráfica de tendencia
  // ══════════════════════════════════════════════════════════════════════════
  if (data.salesByDay.length > 0) {
    doc.addPage();
    y = 14;
    y = sectionTitle(doc, s("Tendencia de Ventas Diarias"), y);

    miniBar(
      doc,
      data.salesByDay.map((d) => ({ label: d.date.slice(5), value: d.total })),
      MARGIN, y, CONTENT_W, 32, [16, 185, 129]
    );
    y += 42;

    autoTable(doc, {
      startY: y,
      head: [["Fecha", s("Órdenes"), s("Total Ventas")]],
      body: data.salesByDay.map((d) => [d.date, d.orders, formatCurrency(d.total)]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // VENTAS POR HORA con gráfica
  // ══════════════════════════════════════════════════════════════════════════
  if (data.salesByHour.length > 0) {
    y = checkPage(doc, y, 55);
    y = sectionTitle(doc, s("Ventas por Hora del Día"), y);

    miniBar(
      doc,
      data.salesByHour.map((h) => ({ label: h.hour, value: h.total })),
      MARGIN, y, CONTENT_W, 28, [245, 158, 11]
    );
    y += 38;

    autoTable(doc, {
      startY: y,
      head: [["Hora", s("Órdenes"), "Total"]],
      body: data.salesByHour.map((h) => [h.hour, h.orders, formatCurrency(h.total)]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // COMPARACIÓN CON PERÍODO ANTERIOR
  // ══════════════════════════════════════════════════════════════════════════
  if (data.comparison) {
    y = checkPage(doc, y, 50);
    y = sectionTitle(doc, s("Comparación con Período Anterior"), y);

    const trend = (curr: number, prev: number) => {
      if (!prev) return "-";
      const pct = ((curr - prev) / prev) * 100;
      return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
    };

    autoTable(doc, {
      startY: y,
      head: [[s("Métrica"), s("Período Actual"), s("Período Anterior"), s("Variación")]],
      body: [
        [s("Total Ventas"), formatCurrency(data.totalSales), formatCurrency(data.comparison.totalSales), trend(data.totalSales, data.comparison.totalSales)],
        [s("Total Órdenes"), String(data.totalOrders), String(data.comparison.totalOrders), trend(data.totalOrders, data.comparison.totalOrders)],
        [s("Ticket Promedio"), formatCurrency(data.averageTicket), formatCurrency(data.comparison.averageTicket), trend(data.averageTicket, data.comparison.averageTicket)],
        ["Clientes", String(data.totalCustomers), String(data.comparison.totalCustomers), trend(data.totalCustomers, data.comparison.totalCustomers)],
      ],
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "center" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 5. LISTADO COMPLETO DE VENTAS INDIVIDUALES (landscape)
  // ══════════════════════════════════════════════════════════════════════════
  if (data.salesList && data.salesList.length > 0) {
    doc.addPage("a4", "landscape");
    y = 14;
    const LW = 297; // page width landscape
    const LM = 14;  // margin

    // título
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 30, 30);
    doc.text(`LISTADO COMPLETO DE VENTAS (${data.salesList.length} registros)`.toUpperCase(), LM, y);
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(LM, y + 1.5, LW - LM, y + 1.5);
    y += 7;

    autoTable(doc, {
      startY: y,
      head: [["#ID", "Fecha", "Cliente", "Vendedor", "Sucursal", "Productos", "Pago", "Subtotal", s("Desc."), "Total", s("Inversión"), s("Ganancia")]],
      body: data.salesList.map((sale) => {
        const hasSplit = Array.isArray(sale.payments) && sale.payments.length > 1
        const paymentCell = hasSplit
          ? `Mixto (${sale.payments!.map((p) => `${p.method.charAt(0).toUpperCase() + p.method.slice(1)} ${formatCurrency(p.amount)}`).join(" + ")})`
          : sale.paymentMethod.charAt(0).toUpperCase() + sale.paymentMethod.slice(1)

        return [
          sale.id,
          new Date(sale.date).toLocaleDateString("es-BO"),
          s(sale.client),
          s(sale.seller),
          s(sale.branch),
          s(sale.products),
          s(paymentCell),
          formatCurrency(sale.subtotal),
          sale.discount > 0 ? formatCurrency(sale.discount) : "-",
          formatCurrency(sale.total),
          formatCurrency(sale.investment),
          formatCurrency(sale.profit),
        ]
      }),
      styles: { fontSize: 6.5, cellPadding: 2, overflow: "linebreak" },
      headStyles: { fillColor: [30, 30, 30], textColor: 255, fontStyle: "bold", fontSize: 6.5 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: {
        0: { cellWidth: 18 },
        1: { cellWidth: 18 },
        2: { cellWidth: 26 },
        3: { cellWidth: 26 },
        4: { cellWidth: 24 },
        5: { cellWidth: 48 },
        6: { cellWidth: 18 },
        7: { halign: "right", cellWidth: 20 },
        8: { halign: "right", cellWidth: 16 },
        9: { halign: "right", cellWidth: 20 },
        10: { halign: "right", cellWidth: 20 },
        11: { halign: "right", cellWidth: 20 },
      },
      margin: { left: LM, right: LM },
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // PIE DE PÁGINA EN TODAS LAS PÁGINAS
  // ══════════════════════════════════════════════════════════════════════════
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    doc.setFontSize(6.5);
    doc.setTextColor(160);
    doc.setFont("helvetica", "normal");
    doc.text(
      s(`SOMME  •  Reporte de Ventas  •  ${opts.startDate} - ${opts.endDate}  •  Página ${i} de ${totalPages}`),
      pw / 2,
      ph - 5,
      { align: "center" }
    );
  }

  doc.save(`reporte-ventas-${opts.startDate}-${opts.endDate}.pdf`);
}
