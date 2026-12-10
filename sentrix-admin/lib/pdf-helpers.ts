import jsPDF from "jspdf";
import { sanitizePdfText as s } from "@/lib/pdf-utils";

// ponytail: shared PDF layout constants and helpers for A4 portrait reports

export const PAGE_W = 210; // A4 portrait mm
export const MARGIN = 14;
export const CONTENT_W = PAGE_W - MARGIN * 2;

/**
 * Draw a section title with underline and return the new Y position.
 */
export function sectionTitle(doc: jsPDF, title: string, y: number): number {
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(s(title).toUpperCase(), MARGIN, y);
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y + 1.5, PAGE_W - MARGIN, y + 1.5);
  doc.setTextColor(0);
  return y + 7;
}

/**
 * If y + needed exceeds the page bottom, add a page and return 14; otherwise return y unchanged.
 */
export function checkPage(doc: jsPDF, y: number, needed = 30): number {
  if (y + needed > 275) {
    doc.addPage();
    return 14;
  }
  return y;
}

/**
 * Get the finalY of the last autotable, or fallback.
 */
export const tableEndY = (doc: jsPDF, fallback: number): number => {
  const table = (doc as jsPDF & { lastAutoTable?: { finalY?: number } | false })
    .lastAutoTable;
  return table ? (table.finalY ?? fallback) : fallback;
};

/**
 * Draw a KPI box with accent bar.
 */
export function kpiBox(
  doc: jsPDF,
  label: string,
  value: string,
  x: number,
  y: number,
  w: number,
  accent: [number, number, number] = [30, 30, 30],
) {
  doc.setFillColor(247, 247, 247);
  doc.roundedRect(x, y, w, 18, 2, 2, "F");
  doc.setFillColor(...accent);
  doc.roundedRect(x, y, 3, 18, 1, 1, "F");
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100);
  doc.text(label, x + 6, y + 7);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 20, 20);
  doc.text(value, x + 6, y + 14);
}

/**
 * Draw a mini bar chart.
 */
export function miniBar(
  doc: jsPDF,
  data: { label: string; value: number }[],
  x: number,
  y: number,
  w: number,
  h: number,
  color: [number, number, number],
) {
  if (!data.length) return;
  const max = Math.max(...data.map((d) => d.value), 1);
  const gap = 1.5;
  const barW = (w - gap * (data.length - 1)) / data.length;

  data.forEach((d, i) => {
    const barH = (d.value / max) * h;
    const bx = x + i * (barW + gap);
    const by = y + h - barH;
    doc.setFillColor(...color);
    doc.rect(bx, by, barW, barH, "F");
    doc.setFontSize(4.5);
    doc.setTextColor(110);
    const lbl = d.label.length > 7 ? d.label.slice(0, 6) + "." : d.label;
    doc.text(lbl, bx + barW / 2, y + h + 4, { align: "center" });
  });
  doc.setTextColor(0);
}
