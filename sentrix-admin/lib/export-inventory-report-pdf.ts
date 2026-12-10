import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrency } from "@/lib/format-utils";
import { sanitizePdfText as s } from "@/lib/pdf-utils";
import { PAGE_W, MARGIN, CONTENT_W, sectionTitle, checkPage, kpiBox, miniBar, tableEndY } from "@/lib/pdf-helpers";

interface InventoryData {
  totalProducts: number;
  totalValue: number;
  totalSaleValue: number;
  potentialProfit: number;
  lowStockCount: number;
  outOfStockCount: number;
  productsByCategory: { category: string; count: number; value: number; saleValue: number }[];
  productsByBranch: { branch: string; count: number; value: number }[];
  lowStockProducts: { name: string; code: string; category: string; branch: string; stock: number; minimumStock: number; purchasePrice: number; salePrice: number }[];
  outOfStockProducts: { name: string; code: string; category: string; branch: string; minimumStock: number; purchasePrice: number; salePrice: number }[];
  rotation: { name: string; code: string; category: string; branch: string; stock: number; soldQty90d: number; revenue90d: number; profit90d: number; purchasePrice: number; salePrice: number }[];
  productList: { name: string; code: string; category: string; branch: string; stock: number; minimumStock: number; purchasePrice: number; salePrice: number; stockValue: number; saleValue: number; status: string }[];
}

interface ExportOptions {
  branchName: string;
  categoryName: string;
}

export function exportInventoryReportPDF(data: InventoryData, opts: ExportOptions) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  let y = 0;

  // ── Portada ───────────────────────────────────────────────────────────────
  doc.setFillColor(15, 15, 15);
  doc.rect(0, 0, PAGE_W, 42, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20); doc.setFont("helvetica", "bold");
  doc.text("SOMME", MARGIN, 16);
  doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(180, 180, 180);
  doc.text(s("Sistema de Gestión Empresarial"), MARGIN, 22);
  doc.setFontSize(13); doc.setFont("helvetica", "bold"); doc.setTextColor(255, 255, 255);
  doc.text(s("Reporte de Inventario / Productos"), MARGIN, 32);
  doc.setFontSize(8); doc.setFont("helvetica", "normal"); doc.setTextColor(200, 200, 200);
  doc.text(s(`Sucursal: ${opts.branchName}   |   Categoría: ${opts.categoryName}`), MARGIN, 38);
  doc.text(`Generado: ${new Date().toLocaleDateString("es-BO")} ${new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })}`, PAGE_W - MARGIN, 38, { align: "right" });

  y = 52;

  // ── KPIs ──────────────────────────────────────────────────────────────────
  y = sectionTitle(doc, "Resumen General", y);
  const colW = (CONTENT_W - 6) / 4;
  const kpis = [
    { label: s("Total Productos"), value: String(data.totalProducts), accent: [59, 130, 246] as [number,number,number] },
    { label: s("Valor en Inventario"), value: formatCurrency(data.totalValue), accent: [30, 30, 30] as [number,number,number] },
    { label: s("Valor de Venta"), value: formatCurrency(data.totalSaleValue), accent: [16, 185, 129] as [number,number,number] },
    { label: s("Ganancia Potencial"), value: formatCurrency(data.potentialProfit), accent: [16, 185, 129] as [number,number,number] },
    { label: s("Stock Bajo"), value: String(data.lowStockCount), accent: [245, 158, 11] as [number,number,number] },
    { label: s("Sin Stock"), value: String(data.outOfStockCount), accent: [239, 68, 68] as [number,number,number] },
  ];
  kpis.forEach((k, i) => {
    kpiBox(doc, k.label, k.value, MARGIN + (i % 4) * (colW + 2), y + Math.floor(i / 4) * 22, colW, k.accent);
  });
  y += Math.ceil(kpis.length / 4) * 22 + 6;

  // ── Inversión vs Venta potencial ──────────────────────────────────────────
  y = checkPage(doc, y, 20);
  const barTotal = data.totalValue + data.potentialProfit;
  if (barTotal > 0) {
    const investRatio = data.totalValue / barTotal;
    doc.setFillColor(239, 68, 68);
    doc.roundedRect(MARGIN, y, CONTENT_W * investRatio, 6, 1, 1, "F");
    doc.setFillColor(16, 185, 129);
    doc.roundedRect(MARGIN + CONTENT_W * investRatio, y, CONTENT_W * (1 - investRatio), 6, 1, 1, "F");
    doc.setFontSize(7); doc.setTextColor(100);
    doc.text(s(`Inversión ${((data.totalValue / barTotal) * 100).toFixed(1)}%   |   Ganancia potencial ${((data.potentialProfit / barTotal) * 100).toFixed(1)}%`), MARGIN, y + 11);
    y += 16;
  }

  // ── Por categoría ─────────────────────────────────────────────────────────
  if (data.productsByCategory.length > 0) {
    y = checkPage(doc, y, 55);
    y = sectionTitle(doc, s("Inventario por Categoría"), y);
    miniBar(doc, data.productsByCategory.map((c) => ({ label: c.category, value: c.value })), MARGIN, y, CONTENT_W, 28, [59, 130, 246]);
    y += 38;
    autoTable(doc, {
      startY: y,
      head: [[s("Categoría"), "Productos", s("Valor Costo"), s("Valor Venta"), s("Ganancia Pot.")]],
      body: data.productsByCategory.map((c) => [s(c.category), c.count, formatCurrency(c.value), formatCurrency(c.saleValue), formatCurrency(c.saleValue - c.value)]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = tableEndY(doc, y) + 8;
  }

  // ── Por sucursal ──────────────────────────────────────────────────────────
  if (data.productsByBranch.length > 1) {
    y = checkPage(doc, y, 55);
    y = sectionTitle(doc, s("Inventario por Sucursal"), y);
    miniBar(doc, data.productsByBranch.map((b) => ({ label: b.branch, value: b.value })), MARGIN, y, CONTENT_W, 28, [16, 185, 129]);
    y += 38;
    autoTable(doc, {
      startY: y,
      head: [["Sucursal", "Productos", s("Valor en Inventario")]],
      body: data.productsByBranch.map((b) => [s(b.branch), b.count, formatCurrency(b.value)]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = tableEndY(doc, y) + 8;
  }

  // ── Rotación (últimos 90 días) ────────────────────────────────────────────
  if (data.rotation.length > 0) {
    y = checkPage(doc, y, 55);
    y = sectionTitle(doc, s(`Rotación de Productos — Últimos 90 días`), y);
    miniBar(doc, data.rotation.slice(0, 12).map((r) => ({ label: r.name, value: r.soldQty90d })), MARGIN, y, CONTENT_W, 28, [139, 92, 246]);
    y += 38;
    autoTable(doc, {
      startY: y,
      head: [["Producto", s("Categoría"), "Stock", "Vendido 90d", "Ingresos 90d", s("Ganancia 90d")]],
      body: data.rotation.map((r) => [s(r.name), s(r.category), r.stock, r.soldQty90d, formatCurrency(r.revenue90d), formatCurrency(r.profit90d)]),
      styles: { fontSize: 7.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 2: { halign: "center" }, 3: { halign: "center" }, 4: { halign: "right" }, 5: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = tableEndY(doc, y) + 8;
  }

  // ── Stock bajo ────────────────────────────────────────────────────────────
  if (data.lowStockProducts.length > 0) {
    y = checkPage(doc, y, 40);
    y = sectionTitle(doc, s(`Productos con Stock Bajo (${data.lowStockProducts.length})`), y);
    autoTable(doc, {
      startY: y,
      head: [["Producto", s("Código"), s("Categoría"), "Sucursal", "Stock", s("Mín."), "P. Costo", "P. Venta"]],
      body: data.lowStockProducts.map((p) => [s(p.name), s(p.code), s(p.category), s(p.branch), p.stock, p.minimumStock, formatCurrency(p.purchasePrice), formatCurrency(p.salePrice)]),
      styles: { fontSize: 7.5, cellPadding: 2.5 },
      headStyles: { fillColor: [245, 158, 11], textColor: 255 },
      alternateRowStyles: { fillColor: [255, 251, 235] },
      columnStyles: { 4: { halign: "center" }, 5: { halign: "center" }, 6: { halign: "right" }, 7: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = tableEndY(doc, y) + 8;
  }

  // ── Sin stock ─────────────────────────────────────────────────────────────
  if (data.outOfStockProducts.length > 0) {
    y = checkPage(doc, y, 40);
    y = sectionTitle(doc, s(`Productos Agotados (${data.outOfStockProducts.length})`), y);
    autoTable(doc, {
      startY: y,
      head: [["Producto", s("Código"), s("Categoría"), "Sucursal", s("Stock Mín."), "P. Costo", "P. Venta"]],
      body: data.outOfStockProducts.map((p) => [s(p.name), s(p.code), s(p.category), s(p.branch), p.minimumStock, formatCurrency(p.purchasePrice), formatCurrency(p.salePrice)]),
      styles: { fontSize: 7.5, cellPadding: 2.5 },
      headStyles: { fillColor: [239, 68, 68], textColor: 255 },
      alternateRowStyles: { fillColor: [254, 242, 242] },
      columnStyles: { 4: { halign: "center" }, 5: { halign: "right" }, 6: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = tableEndY(doc, y) + 8;
  }

  // ── Listado completo (landscape) ──────────────────────────────────────────
  if (data.productList.length > 0) {
    doc.addPage("a4", "landscape");
    const LW = 297; const LM = 14;
    y = 14;
    doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
    doc.text(s(`LISTADO COMPLETO DE PRODUCTOS (${data.productList.length} registros)`), LM, y);
    doc.setDrawColor(220, 220, 220); doc.setLineWidth(0.3);
    doc.line(LM, y + 1.5, LW - LM, y + 1.5);
    y += 7;

    autoTable(doc, {
      startY: y,
      head: [["Producto", s("Código"), s("Categoría"), "Sucursal", "Stock", s("Mín."), "P. Costo", "P. Venta", "Val. Costo", "Val. Venta", "Estado"]],
      body: data.productList.map((p) => [
        s(p.name), s(p.code), s(p.category), s(p.branch), p.stock, p.minimumStock,
        formatCurrency(p.purchasePrice), formatCurrency(p.salePrice),
        formatCurrency(p.stockValue), formatCurrency(p.saleValue),
        p.status === "agotado" ? "Agotado" : p.status === "bajo" ? "Stock bajo" : "OK",
      ]),
      styles: { fontSize: 6.5, cellPadding: 2, overflow: "linebreak" },
      headStyles: { fillColor: [30, 30, 30], textColor: 255, fontStyle: "bold", fontSize: 6.5 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 22 },
        2: { cellWidth: 28 },
        3: { cellWidth: 28 },
        4: { halign: "center", cellWidth: 14 },
        5: { halign: "center", cellWidth: 14 },
        6: { halign: "right", cellWidth: 20 },
        7: { halign: "right", cellWidth: 20 },
        8: { halign: "right", cellWidth: 22 },
        9: { halign: "right", cellWidth: 22 },
        10: { halign: "center", cellWidth: 18 },
      },
      margin: { left: LM, right: LM },
    });
  }

  // ── Pie de página ─────────────────────────────────────────────────────────
  const totalPages = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    doc.setFontSize(6.5); doc.setTextColor(160); doc.setFont("helvetica", "normal");
    doc.text(s(`SOMME  •  Reporte de Inventario  •  ${opts.branchName}  •  Página ${i} de ${totalPages}`), pw / 2, ph - 5, { align: "center" });
  }

  doc.save(`reporte-inventario-${new Date().toISOString().slice(0, 10)}.pdf`);
}
