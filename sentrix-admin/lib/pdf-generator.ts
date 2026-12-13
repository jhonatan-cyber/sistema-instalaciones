import jsPDF from "jspdf";
import autoTable, { type Styles } from "jspdf-autotable";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import { sanitizePdfText as s } from "@/lib/pdf-utils";
import { tableEndY } from "@/lib/pdf-helpers";
import type { Quotation } from "@/lib/types";
import { generateQuotationPDFLikeSale } from "@/lib/quotation-pdf-html";

export { generateInstallationKitPDF } from "@/lib/installation-kit-pdf";

const generateQuotationPDFRich = async (
  quotation: Quotation,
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
  doc.text(s("DETALLE COTIZACIÓN"), pageWidth / 2, yPos, { align: "center" });

  yPos += 15;

  const col1X = margin;
  const col2X = pageWidth / 2 + 10;

  doc.setFontSize(10);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Usuario:"), col1X, yPos);
  doc.setTextColor(15, 23, 42);
  doc.text(s(quotation.sellerName || "N/A"), col1X, yPos + 5);

  if (quotation.notes) {
    doc.setTextColor(100, 116, 139);
    doc.text(s("Observaciones:"), col1X, yPos + 12);
    doc.setTextColor(15, 23, 42);
    doc.text(s(quotation.notes), col1X, yPos + 17);
  }

  doc.setTextColor(100, 116, 139);
  doc.text(s("Cliente:"), col2X, yPos);
  doc.setTextColor(15, 23, 42);
  doc.text(s(quotation.clientName || "Cliente Manual"), col2X, yPos + 5);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Válido hasta:"), col2X, yPos + 12);
  doc.setTextColor(15, 23, 42);
  doc.text(formatDate(quotation.validUntil), col2X, yPos + 17);

  yPos += 40;

  const hasBrand = quotation.items?.some((item) => item.product?.brand);
  const hasModel = quotation.items?.some((item) => item.product?.model);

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

  const tableBody = quotation.items?.map((item) => {
    const row = [
      (
        item.productName ||
        item.product?.name ||
        item.productCatalog?.name ||
        `Producto ${item.productId || "Manual"}`
      ).toUpperCase(),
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

  if (quotation.installationDetail) {
    doc.setFont("helvetica", "bold");
    doc.text(s("Detalle de Instalación:"), margin, finalY);
    doc.setFont("helvetica", "normal");
    doc.text(s(quotation.installationDetail), margin, finalY + 5);
  }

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

  const shippingCost = quotation.shippingCost || 0;
  const installationCost = quotation.installationCost || 0;
  const iva = quotation.iva ?? 0;

  addTotalRow("SUB TOTAL:", formatCurrency(quotation.subtotal));
  if (shippingCost > 0) {
    addTotalRow(s("COSTO ENVIO:"), formatCurrency(shippingCost));
  }
  if (installationCost > 0) {
    addTotalRow(s("COSTO INSTALACION:"), formatCurrency(installationCost));
  }
  if (iva > 0) {
    addTotalRow(s(`IVA (${iva}%):`), formatCurrency(quotation.tax));
  }
  if (quotation.discount > 0) {
    addTotalRow(
      s("DESCUENTO:"),
      `-${formatCurrency(quotation.discount)}`,
      false,
      [220, 38, 38],
    );
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(rightColX, currentY - 2, pageWidth - margin, currentY - 2);
  currentY += 2;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("TOTAL:", rightColX, currentY + 2);
  doc.text(formatCurrency(quotation.total), valueX, currentY + 2, {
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

  doc.save(`Cotizacion-${quotation.id}.pdf`);
};

function generateQuotationPDFFallback(quotation: Quotation): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const margin = 14;
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  const lineHeight = 6;
  let y = 18;

  const addLine = (text: string, bold = false) => {
    if (y > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
    doc.setFont("helvetica", bold ? "bold" : "normal");
    const lines = doc.splitTextToSize(s(text), pageWidth - margin * 2);
    doc.text(lines, margin, y);
    y += Math.max(lines.length, 1) * lineHeight;
  };

  doc.setFontSize(18);
  addLine("SOMME", true);
  doc.setFontSize(14);
  addLine("DETALLE COTIZACION", true);
  doc.setFontSize(10);
  addLine(`Codigo: ${quotation.id || "Sin codigo"}`);
  addLine(`Cliente: ${quotation.clientName || "Cliente no registrado"}`);
  addLine(`Vendedor: ${quotation.sellerName || "No registrado"}`);
  addLine(
    `Valido hasta: ${quotation.validUntil ? formatDate(quotation.validUntil) : "Sin fecha"}`,
  );
  y += 3;
  addLine("PRODUCTOS", true);

  const items = Array.isArray(quotation.items) ? quotation.items : [];
  if (items.length === 0) {
    addLine("Sin productos registrados");
  } else {
    items.forEach((item, index) => {
      const name =
        item.productName ||
        item.product?.name ||
        item.productCatalog?.name ||
        `Producto ${index + 1}`;
      const quantity = Number(item.quantity) || 0;
      const price = Number(item.price) || 0;
      const subtotal = Number(item.subtotal) || quantity * price;
      addLine(
        `${index + 1}. ${name} | Cant.: ${quantity} | Precio: ${formatCurrency(price)} | Subtotal: ${formatCurrency(subtotal)}`,
      );
    });
  }

  y += 3;
  addLine(`Subtotal: ${formatCurrency(Number(quotation.subtotal) || 0)}`);
  if (Number(quotation.discount) > 0)
    addLine(`Descuento: -${formatCurrency(Number(quotation.discount))}`);
  if (Number(quotation.shippingCost) > 0)
    addLine(`Envio: ${formatCurrency(Number(quotation.shippingCost))}`);
  if (Number(quotation.installationCost) > 0)
    addLine(
      `Instalacion: ${formatCurrency(Number(quotation.installationCost))}`,
    );
  addLine(`TOTAL: ${formatCurrency(Number(quotation.total) || 0)}`, true);
  if (quotation.notes) {
    y += 3;
    addLine(`Observaciones: ${quotation.notes}`);
  }

  doc.save(`Cotizacion-${quotation.id || "sin-codigo"}.pdf`);
}

export const generateQuotationPDF = async (
  quotation: Quotation,
): Promise<void> => {
  try {
    await generateQuotationPDFLikeSale(quotation);
  } catch {
    try {
      await generateQuotationPDFRich(quotation);
    } catch {
      generateQuotationPDFFallback(quotation);
    }
  }
};

export { generatePurchasePDF } from "@/lib/purchase-pdf";
