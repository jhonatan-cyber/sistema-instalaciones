import jsPDF from "jspdf";
import autoTable, { type Styles } from "jspdf-autotable";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import { sanitizePdfText as s } from "@/lib/pdf-utils";
import { tableEndY } from "@/lib/pdf-helpers";
import type { Purchase } from "@/lib/types";

export const generatePurchasePDF = async (
  purchase: Purchase,
): Promise<void> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const margin = 14;
  let yPos = 20;

  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("SOMME", margin, yPos);

  try {
    const img = new Image();
    img.src = "/img/logo.png";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    const logoWidth = 30;
    const logoHeight = 30;
    doc.addImage(
      img,
      "PNG",
      pageWidth - margin - logoWidth,
      yPos - 15,
      logoWidth,
      logoHeight,
    );
  } catch {
    doc.setFillColor(15, 23, 42);
    doc.rect(pageWidth - margin - 30, yPos - 10, 30, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text("S", pageWidth - margin - 19, yPos + 10);
  }

  const logoBottomY = yPos + 20;
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("ING. Edgar Martinez Mamani", pageWidth - margin, logoBottomY, {
    align: "right",
  });
  doc.setFont("helvetica", "normal");
  doc.text("Contactos: +591 79960578", pageWidth - margin, logoBottomY + 5, {
    align: "right",
  });

  yPos += 8;
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.setFont("helvetica", "normal");
  doc.text("Cochabamba - Cercado", margin, yPos);
  yPos += 5;
  doc.text("martinezmamaniedgar@gmail.com", margin, yPos);
  yPos += 5;
  doc.text(`Fecha: ${formatDate(new Date())}`, margin, yPos);
  yPos += 5;
  doc.text(`Hora: ${new Date().toLocaleTimeString("es-BO")}`, margin, yPos);

  yPos += 25;

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("DETALLE COMPRA", pageWidth / 2, yPos, { align: "center" });

  yPos += 15;

  const col1X = margin;
  const col2X = pageWidth / 2 + 10;

  doc.setFontSize(10);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Proveedor:"), col1X, yPos);
  doc.setTextColor(15, 23, 42);
  doc.text(s(purchase.supplier?.name || "N/A"), col1X, yPos + 5);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Sucursal:"), col1X, yPos + 12);
  doc.setTextColor(15, 23, 42);
  doc.text(s(purchase.branch?.name || "N/A"), col1X, yPos + 17);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Método Pago:"), col1X, yPos + 24);
  doc.setTextColor(15, 23, 42);
  doc.text(s(purchase.paymentMethod || "N/A"), col1X, yPos + 29);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Código:"), col2X, yPos);
  doc.setTextColor(15, 23, 42);
  doc.text(s(purchase.id), col2X, yPos + 5);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Fecha Compra:"), col2X, yPos + 12);
  doc.setTextColor(15, 23, 42);
  doc.text(s(formatDate(purchase.date)), col2X, yPos + 17);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Estado:"), col2X, yPos + 24);
  doc.setTextColor(15, 23, 42);
  doc.text(s(purchase.status || "N/A"), col2X, yPos + 29);

  yPos += 40;

  if (purchase.notes) {
    doc.setTextColor(100, 116, 139);
    doc.text(s("Notas:"), margin, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(s(purchase.notes), margin, yPos + 5);
    yPos += 15;
  }

  const hasBrand = purchase.items?.some((item) => item.product?.brand);
  const hasModel = purchase.items?.some((item) => item.product?.model);

  const headers = ["Producto"];
  const columnStyles: Record<string, Partial<Styles>> = {
    0: { cellWidth: "auto" },
  };

  if (hasBrand) {
    headers.push("Marca");
  }
  if (hasModel) {
    headers.push("Modelo");
  }
  headers.push("Cant.", "Precio", "Subtotal");

  let colIndex = hasBrand ? 1 : 0;
  if (hasBrand) columnStyles[colIndex++] = { cellWidth: "auto" };
  if (hasModel) columnStyles[colIndex++] = { cellWidth: "auto" };
  columnStyles[colIndex++] = { halign: "right" };
  columnStyles[colIndex++] = { halign: "right" };
  columnStyles[colIndex] = { halign: "right", fontStyle: "bold" };

  const tableBody = purchase.items?.map((item) => {
    const row = [
      item.productName ||
        item.product?.name ||
        `Producto ${item.productId || "Eliminado"}`,
    ];
    if (hasBrand) {
      row.push(item.product?.brand || "-");
    }
    if (hasModel) {
      row.push(item.product?.model || "-");
    }
    row.push(
      item.quantity.toString(),
      formatCurrency(item.price),
      formatCurrency(item.subtotal || item.quantity * item.price),
    );
    return row;
  });

  autoTable(doc, {
    startY: yPos,
    head: [headers],
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: "bold",
    },
    styles: { fontSize: 9, cellPadding: 3, textColor: [15, 23, 42] },
    columnStyles,
  });

  const finalY = tableEndY(doc, yPos) + 10;
  const rightColX = pageWidth - margin - 50;
  const valueX = pageWidth - margin;

  doc.setFontSize(10);

  let currentY = finalY;

  const addTotalRow = (
    label: string,
    value: string,
    isBold: boolean = false,
    color: [number, number, number] = [15, 23, 42],
  ) => {
    doc.setFont("helvetica", isBold ? "bold" : "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(label, rightColX, currentY);
    doc.setTextColor(...color);
    doc.text(value, valueX, currentY, { align: "right" });
    currentY += 6;
  };

  addTotalRow("SUBTOTAL:", formatCurrency(purchase.subtotal));

  doc.setDrawColor(203, 213, 225);
  doc.line(rightColX, currentY - 2, pageWidth - margin, currentY - 2);
  currentY += 2;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("TOTAL:", rightColX, currentY + 2);
  doc.text(formatCurrency(purchase.total), valueX, currentY + 2, {
    align: "right",
  });

  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "ING. Edgar Martinez Mamani - Contactos: +591 79960578",
    pageWidth / 2,
    pageHeight - 10,
    { align: "center" },
  );

  doc.save(`Compra-${purchase.id}.pdf`);
};
