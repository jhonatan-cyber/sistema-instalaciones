import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Withdrawal } from "@/lib/types";
import { formatDate } from "@/lib/format-utils";
import { sanitizePdfText as s } from "@/lib/pdf-utils";

export function exportWithdrawalsPDF(withdrawals: Withdrawal[]) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  // Header
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(s("Reporte de Retiros de Productos"), 14, 16);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120);
  doc.text(s(`Generado el: ${formatDate(new Date())}`), 14, 23);
  doc.text(s(`Total de registros: ${withdrawals.length}`), 14, 28);
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 33,
    head: [["Fecha", "Sucursal", "Producto", s("Código"), "Cant.", "Usuario", s("Razón"), "Estado"]],
    body: withdrawals.map((w) => [
      formatDate(w.date),
      s(w.branch?.name || w.branchName || "Global"),
      s(w.product?.name || "-"),
      s(w.product?.code || "-"),
      `${w.quantity} ${s(w.product?.unit || "unid.")}`,
      s(w.userName || w.user?.firstName || "-"),
      s(w.reason || "-"),
      w.status === "completed" ? "Completado" : w.status === "cancelled" ? "Cancelado" : s(w.status),
    ]),
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [30, 30, 30], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    columnStyles: {
      0: { cellWidth: 24 },
      1: { cellWidth: 30 },
      2: { cellWidth: 55 },
      3: { cellWidth: 25 },
      4: { cellWidth: 18 },
      5: { cellWidth: 35 },
      6: { cellWidth: 55 },
      7: { cellWidth: 24 },
    },
  });

  doc.save(`retiros-productos-${new Date().toISOString().slice(0, 10)}.pdf`);
}
