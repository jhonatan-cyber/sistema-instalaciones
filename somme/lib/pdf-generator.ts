import jsPDF from "jspdf";
import autoTable, { type Styles } from "jspdf-autotable";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import { sanitizePdfText as s } from "@/lib/pdf-utils";
import { tableEndY } from "@/lib/pdf-helpers";
import type { Quotation, Purchase, InstallationKit } from "@/lib/types";

export const generateInstallationKitPDF = async (
  kit: InstallationKit,
): Promise<void> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const margin = 20;
  let yPos = 20;

  // --- Header: Company Info & Logo ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(15, 23, 42);
  doc.text("SOMME", margin, yPos);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text("THECNOLOGY", margin, yPos + 6);

  // Logo (Right Aligned)
  try {
    const logoWidth = 25;
    const logoHeight = 25;
    doc.addImage(
      "/img/logo.png",
      "PNG",
      pageWidth - margin - logoWidth,
      yPos - 5,
      logoWidth,
      logoHeight,
    );
  } catch (e) {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.circle(pageWidth - margin - 12.5, yPos + 7.5, 12.5, "S");
  }

  yPos += 15;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(margin, yPos, pageWidth - margin, yPos);

  yPos += 15;

  // --- Title ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  const splitTitle = doc.splitTextToSize(
    kit.name.toUpperCase(),
    pageWidth - margin * 2,
  );
  doc.text(splitTitle, margin, yPos);

  yPos += splitTitle.length * 7 + 5;

  // --- Price Block ---
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.line(margin, yPos, pageWidth - margin, yPos);
  yPos += 10;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(s("INVERSIÓN ESTIMADA"), margin, yPos);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(`${formatCurrency(kit.price)} Bs.`, margin, yPos + 10);

  yPos += 20;

  // --- Components Table ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(s("ESPECIFICACIONES DE HARDWARE"), margin, yPos);
  yPos += 5;

  const normalizedComponents = kit.components.map((c) => {
    if (typeof c === "string") return { name: c, quantity: 1 };
    return c;
  });

  const tableData = normalizedComponents.map((c) => [
    `${c.quantity}x`,
    c.name.toUpperCase(),
  ]);

  autoTable(doc, {
    startY: yPos,
    margin: { left: margin, right: margin },
    head: [["CANT.", "COMPONENTE / PRODUCTO"]],
    body: tableData,
    theme: "striped",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
    },
    styles: {
      fontSize: 8,
      cellPadding: 4,
      textColor: [51, 65, 85],
    },
    columnStyles: {
      0: { cellWidth: 20, halign: "center" },
      1: { cellWidth: "auto" },
    },
  });

  yPos = tableEndY(doc, yPos) + 15;

  // --- Benefits / Warranty ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(s("BENEFICIOS Y DETALLES DEL SERVICIO"), margin, yPos);
  yPos += 8;

  const benefits = [
    `GARANTÍA TÉCNICA: ${s(kit.warranty || "1")} ${kit.warranty === "1" ? "AÑO" : "AÑOS"}`,
    `INSTALACIÓN: ${kit.installationIncluded ? "SERVICIO INCLUIDO" : "NO INCLUIDA"}`,
    ...(kit.features || []).map((f) => s(f.toUpperCase())),
  ];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  benefits.forEach((benefit) => {
    doc.text(`• ${s(benefit)}`, margin + 5, yPos);
    yPos += 6;
    if (yPos > doc.internal.pageSize.height - 30) {
      doc.addPage();
      yPos = 20;
    }
  });

  // --- Simple Footer ---
  const pageHeight = doc.internal.pageSize.height;
  doc.setDrawColor(241, 245, 249);
  doc.line(margin, pageHeight - 20, pageWidth - margin, pageHeight - 20);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "ING.EDGAR MARTINEZ MAMANI - Cochabamba, Bolivia",
    pageWidth / 2,
    pageHeight - 12,
    { align: "center" },
  );

  doc.save(`Kit-${kit.name.replace(/\s+/g, "-")}.pdf`);
};

const generateQuotationPDFRich = async (
  quotation: Quotation,
): Promise<void> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const margin = 14;
  let yPos = 20;

  // --- Header ---
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.setFont("helvetica", "bold");
  doc.text("SOMME", margin, yPos);

  // Cargar y mostrar Logo
  try {
    const img = new Image();
    img.src = "/img/logo.png";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
    // Logo (right aligned) - Ajustado tamaño y posición
    const logoWidth = 30;
    const logoHeight = 30; // Asumiendo logo cuadrado o ajustar según ratio
    doc.addImage(
      img,
      "PNG",
      pageWidth - margin - logoWidth,
      yPos - 15,
      logoWidth,
      logoHeight,
    );
  } catch (error) {
    // Fallback si falla la imagen
    doc.setFillColor(15, 23, 42);
    doc.rect(pageWidth - margin - 30, yPos - 10, 30, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text("S", pageWidth - margin - 19, yPos + 10);
  }

  // Información debajo del logo (alineada a la derecha)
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
  doc.setTextColor(51, 65, 85); // slate-700
  doc.setFont("helvetica", "normal");
  doc.text("Cochabamba - Cercado", margin, yPos);
  yPos += 5;
  doc.text("martinezmamaniedgar@gmail.com", margin, yPos);
  yPos += 5;
  doc.text(`Fecha: ${formatDate(new Date())}`, margin, yPos);
  yPos += 5;
  doc.text(`Hora: ${new Date().toLocaleTimeString("es-BO")}`, margin, yPos);

  yPos += 25; // Aumentar espacio para separar del título

  // --- Title ---
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text(s("DETALLE COTIZACIÓN"), pageWidth / 2, yPos, { align: "center" });

  yPos += 15;

  // --- Info Grid ---
  const col1X = margin;
  const col2X = pageWidth / 2 + 10;

  doc.setFontSize(10);

  // Left Column
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(s("Usuario:"), col1X, yPos);
  doc.setTextColor(15, 23, 42);
  doc.text(s(quotation.sellerName || "N/A"), col1X, yPos + 5);

  if (quotation.notes) {
    doc.setTextColor(100, 116, 139);
    doc.text(s("Observaciones:"), col1X, yPos + 12);
    doc.setTextColor(15, 23, 42);
    doc.text(s(quotation.notes), col1X, yPos + 17);
  }

  // Right Column
  doc.setTextColor(100, 116, 139);
  doc.text(s("Cliente:"), col2X, yPos);
  doc.setTextColor(15, 23, 42);
  doc.text(s(quotation.clientName || "Cliente Manual"), col2X, yPos + 5);

  doc.setTextColor(100, 116, 139);
  doc.text(s("Válido hasta:"), col2X, yPos + 12);
  doc.setTextColor(15, 23, 42);
  doc.text(formatDate(quotation.validUntil), col2X, yPos + 17);

  yPos += 40;

  // --- Table ---
  // Verificar si algún producto tiene marca o modelo
  const hasBrand = quotation.items?.some((item) => item.product?.brand);
  const hasModel = quotation.items?.some((item) => item.product?.model);

  // Construir encabezado y datos de la tabla dinámicamente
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

  // Ajustar estilos de columnas según visibilidad
  let colIndex = hasBrand ? 1 : 0;
  if (hasBrand) columnStyles[colIndex++] = { cellWidth: "auto" };
  if (hasModel) columnStyles[colIndex++] = { cellWidth: "auto" };
  columnStyles[colIndex++] = { halign: "right" }; // Cantidad
  columnStyles[colIndex++] = { halign: "right" }; // Precio
  columnStyles[colIndex] = { halign: "right", fontStyle: "bold" }; // Subtotal

  const tableBody = quotation.items?.map((item) => {
    const row = [
      // El nombre congelado en la linea gana sobre el nombre vigente.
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
    }, // slate-100, slate-900
    styles: { fontSize: 9, cellPadding: 3, textColor: [15, 23, 42] },
    columnStyles,
  });

  // --- Totals ---
  const finalY = tableEndY(doc, yPos) + 10;
  const rightColX = pageWidth - margin - 50;
  const valueX = pageWidth - margin;

  doc.setFontSize(10);

  // Installation Detail
  if (quotation.installationDetail) {
    doc.setFont("helvetica", "bold");
    doc.text(s("Detalle de Instalación:"), margin, finalY);
    doc.setFont("helvetica", "normal");
    doc.text(s(quotation.installationDetail), margin, finalY + 5);
  }

  let currentY = finalY;

  // Totals Block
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
    ); // red-600
  }

  // Final Total Line
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.line(rightColX, currentY - 2, pageWidth - margin, currentY - 2);
  currentY += 2;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("TOTAL:", rightColX, currentY + 2);
  doc.text(formatCurrency(quotation.total), valueX, currentY + 2, {
    align: "right",
  });

  // --- Footer ---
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

function escapeQuotationHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function generateQuotationPDFLikeSale(
  quotation: Quotation,
): Promise<void> {
  const [{ default: html2canvas }] = await Promise.all([import("html2canvas")]);
  const iframe = document.createElement("iframe");
  iframe.style.cssText =
    "position:absolute;top:-9999px;left:0;width:210mm;min-height:297mm;border:0";
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentWindow?.document;
    if (!iframeDoc)
      throw new Error("No se pudo preparar el documento de cotización");

    const items = Array.isArray(quotation.items) ? quotation.items : [];
    const hasBrand = items.some((item) => item.product?.brand);
    const hasModel = items.some((item) => item.product?.model);
    const rows = items
      .map((item, index) => {
        // El nombre congelado en la linea gana: renombrar el producto no debe
        // reescribir una cotizacion ya emitida.
        const name =
          item.productName ||
          item.product?.name ||
          item.productCatalog?.name ||
          `Producto ${index + 1}`;
        const quantity = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;
        const subtotal = Number(item.subtotal) || quantity * price;
        return `<tr>
        <td>${escapeQuotationHtml(name)}</td>
        ${hasBrand ? `<td>${escapeQuotationHtml(item.product?.brand || "-")}</td>` : ""}
        ${hasModel ? `<td>${escapeQuotationHtml(item.product?.model || "-")}</td>` : ""}
        <td class="numeric">${quantity}</td>
        <td class="numeric">${escapeQuotationHtml(formatCurrency(price))}</td>
        <td class="numeric">${escapeQuotationHtml(formatCurrency(subtotal))}</td>
      </tr>`;
      })
      .join("");

    const shippingCost = Number(quotation.shippingCost) || 0;
    const installationCost = Number(quotation.installationCost) || 0;
    const discount = Number(quotation.discount) || 0;
    const tax = Number(quotation.tax) || 0;
    const validUntil = quotation.validUntil
      ? formatDate(quotation.validUntil)
      : "Sin fecha";
    const detailSections = [
      quotation.installationDetail
        ? `<section class="details-section"><h3>Detalle de instalación</h3><div class="details-content">${escapeQuotationHtml(quotation.installationDetail)}</div></section>`
        : "",
      quotation.notes
        ? `<section class="details-section"><h3>Observaciones</h3><div class="details-content">${escapeQuotationHtml(quotation.notes)}</div></section>`
        : "",
    ].join("");

    iframeDoc.open();
    iframeDoc.write(`<!doctype html><html><head><meta charset="utf-8"><style>
      *{box-sizing:border-box} body{margin:0;padding:20px;background:#fff;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;font-size:12px;line-height:1.4;color:#0f172a}
      .pdf-container{width:100%;background:#fff;padding:20px} h1{text-align:center;font-size:24px;margin:0 0 30px;color:#1e293b}
      h2{font-size:28px;margin:0;color:#0f172a} h3{font-size:16px;margin:20px 0 10px;text-transform:uppercase;letter-spacing:1px;color:#475569}
      .header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px;gap:20px}.company-info{flex:1}.company-info p,.contact-info p{margin:4px 0;font-size:11px;color:#64748b}
      .logo{width:120px;height:120px;object-fit:contain}.contact-info{text-align:right;margin-bottom:30px}
      .quotation-info{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-bottom:30px}.info-col{display:flex;flex-direction:column;gap:12px}
      .info-item{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid #e2e8f0;padding-bottom:4px}.label{color:#64748b;font-size:11px}.value{font-weight:600;text-align:right;color:#0f172a}
      .products-section{margin-bottom:30px} table{width:100%;border-collapse:collapse;font-size:11px}th{background:#f1f5f9;border:1px solid #e2e8f0;padding:8px;text-align:left;color:#0f172a}
      td{border:1px solid #e2e8f0;padding:8px}td.numeric,th.numeric{text-align:right}tbody tr:nth-child(even){background:#f8fafc}
      .empty{text-align:center;color:#64748b}.totals{display:flex;justify-content:flex-end}.totals>div{width:50%;max-width:300px}.total-item{display:flex;justify-content:space-between;margin-bottom:8px}
      .grand-total{font-size:16px;font-weight:700;border-top:2px solid #e2e8f0;padding-top:12px;margin-top:12px}.discount{color:#ef4444}.accent{color:#3b82f6}
      .details-section{margin-bottom:24px;page-break-inside:avoid}.details-content{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:11px;white-space:pre-wrap;color:#374151}
      .footer{text-align:center;margin-top:30px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:10px;color:#64748b}
    </style></head><body><div class="pdf-container">
      <h1>Detalle de Cotización</h1>
      <div class="header"><div class="company-info"><h2>SOMME</h2><p>Cochabamba - Cercado</p><p>martinezmamaniedgar@gmail.com</p><p>Hora: ${escapeQuotationHtml(new Date().toLocaleTimeString("es-BO"))}</p><p>Fecha: ${escapeQuotationHtml(formatDate(new Date()))}</p></div><img src="/img/logo.png" alt="SOMME" class="logo"></div>
      <div class="contact-info"><p><strong>ING. Edgar Martinez Mamani</strong></p><p>Contactos: +591 79960578</p></div>
      <div class="quotation-info"><div class="info-col">
        <div class="info-item"><span class="label">Vendedor:</span><span class="value">${escapeQuotationHtml(quotation.sellerName || "N/A")}</span></div>
        <div class="info-item"><span class="label">Código:</span><span class="value">${escapeQuotationHtml(quotation.id)}</span></div>
      </div><div class="info-col">
        <div class="info-item"><span class="label">Cliente:</span><span class="value">${escapeQuotationHtml(quotation.clientName || "Cliente no registrado")}</span></div>
        <div class="info-item"><span class="label">Válido hasta:</span><span class="value">${escapeQuotationHtml(validUntil)}</span></div>
      </div></div>
      <section class="products-section"><h3>Detalle Productos</h3><table><thead><tr><th>Producto</th>${hasBrand ? "<th>Marca</th>" : ""}${hasModel ? "<th>Modelo</th>" : ""}<th class="numeric">Cantidad (U)</th><th class="numeric">Precio</th><th class="numeric">Subtotal</th></tr></thead><tbody>${rows || `<tr><td class="empty" colspan="${4 + Number(hasBrand) + Number(hasModel)}">Sin productos registrados</td></tr>`}</tbody></table></section>
      <div class="totals"><div>
        <div class="total-item"><span>Subtotal:</span><span>${escapeQuotationHtml(formatCurrency(Number(quotation.subtotal) || 0))}</span></div>
        ${shippingCost > 0 ? `<div class="total-item"><span>Costo de envío:</span><span class="accent">${escapeQuotationHtml(formatCurrency(shippingCost))}</span></div>` : ""}
        ${installationCost > 0 ? `<div class="total-item"><span>Costo de instalación:</span><span class="accent">${escapeQuotationHtml(formatCurrency(installationCost))}</span></div>` : ""}
        ${tax > 0 ? `<div class="total-item"><span>IVA:</span><span>${escapeQuotationHtml(formatCurrency(tax))}</span></div>` : ""}
        ${discount > 0 ? `<div class="total-item"><span>Descuento:</span><span class="discount">-${escapeQuotationHtml(formatCurrency(discount))}</span></div>` : ""}
        <div class="total-item grand-total"><span>TOTAL:</span><span>${escapeQuotationHtml(formatCurrency(Number(quotation.total) || 0))}</span></div>
      </div></div>${detailSections}
      <div class="footer">ING. Edgar Martinez Mamani · Contactos: +591 79960578</div>
    </div></body></html>`);
    iframeDoc.close();

    const images = Array.from(iframeDoc.images);
    await Promise.all(
      images.map((image) =>
        image.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              image.onload = () => resolve();
              image.onerror = () => resolve();
              window.setTimeout(resolve, 2000);
            }),
      ),
    );

    const canvas = await html2canvas(iframeDoc.body, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      windowWidth: 794,
    });
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });
    const imageData = canvas.toDataURL("image/png");
    const imageWidth = 210;
    const pageHeight = 297;
    const imageHeight = (canvas.height * imageWidth) / canvas.width;
    let remaining = imageHeight;
    let position = 0;
    pdf.addImage(imageData, "PNG", 0, position, imageWidth, imageHeight);
    remaining -= pageHeight;
    while (remaining > 0) {
      position = remaining - imageHeight;
      pdf.addPage();
      pdf.addImage(imageData, "PNG", 0, position, imageWidth, imageHeight);
      remaining -= pageHeight;
    }
    pdf.save(`Cotizacion-${quotation.id}.pdf`);
  } finally {
    iframe.remove();
  }
}

/**
 * Genera una cotización básica sin imágenes ni plugins. Se utiliza únicamente
 * si el documento enriquecido falla por datos antiguos, imágenes bloqueadas o
 * incompatibilidades del navegador con jspdf-autotable.
 */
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
      // El nombre congelado en la linea gana sobre el nombre vigente.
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

export const generatePurchasePDF = async (
  purchase: Purchase,
): Promise<void> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const margin = 14;
  let yPos = 20;

  // --- Header ---
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.setFont("helvetica", "bold");
  doc.text("SOMME", margin, yPos);

  // Cargar y mostrar Logo
  try {
    const img = new Image();
    img.src = "/img/logo.png";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
    // Logo (right aligned) - Ajustado tamaño y posición
    const logoWidth = 30;
    const logoHeight = 30; // Asumiendo logo cuadrado o ajustar según ratio
    doc.addImage(
      img,
      "PNG",
      pageWidth - margin - logoWidth,
      yPos - 15,
      logoWidth,
      logoHeight,
    );
  } catch (error) {
    // Fallback si falla la imagen
    doc.setFillColor(15, 23, 42);
    doc.rect(pageWidth - margin - 30, yPos - 10, 30, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text("S", pageWidth - margin - 19, yPos + 10);
  }

  // Información debajo del logo (alineada a la derecha)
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
  doc.setTextColor(51, 65, 85); // slate-700
  doc.setFont("helvetica", "normal");
  doc.text("Cochabamba - Cercado", margin, yPos);
  yPos += 5;
  doc.text("martinezmamaniedgar@gmail.com", margin, yPos);
  yPos += 5;
  doc.text(`Fecha: ${formatDate(new Date())}`, margin, yPos);
  yPos += 5;
  doc.text(`Hora: ${new Date().toLocaleTimeString("es-BO")}`, margin, yPos);

  yPos += 25; // Aumentar espacio para separar del título

  // --- Title ---
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("DETALLE COMPRA", pageWidth / 2, yPos, { align: "center" });

  yPos += 15;

  // --- Info Grid ---
  const col1X = margin;
  const col2X = pageWidth / 2 + 10;

  doc.setFontSize(10);

  // Left Column
  doc.setTextColor(100, 116, 139); // slate-500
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

  // Right Column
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

  // Notes
  if (purchase.notes) {
    doc.setTextColor(100, 116, 139);
    doc.text(s("Notas:"), margin, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(s(purchase.notes), margin, yPos + 5);
    yPos += 15;
  }

  // --- Table ---
  // Verificar si algún producto tiene marca o modelo
  const hasBrand = purchase.items?.some((item) => item.product?.brand);
  const hasModel = purchase.items?.some((item) => item.product?.model);

  // Construir encabezado y datos de la tabla dinámicamente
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

  // Ajustar estilos de columnas según visibilidad
  let colIndex = hasBrand ? 1 : 0;
  if (hasBrand) columnStyles[colIndex++] = { cellWidth: "auto" };
  if (hasModel) columnStyles[colIndex++] = { cellWidth: "auto" };
  columnStyles[colIndex++] = { halign: "right" }; // Cantidad
  columnStyles[colIndex++] = { halign: "right" }; // Precio
  columnStyles[colIndex] = { halign: "right", fontStyle: "bold" }; // Subtotal

  const tableBody = purchase.items?.map((item) => {
    const row = [
      // El nombre congelado en la linea gana sobre el nombre vigente.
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
    }, // slate-100, slate-900
    styles: { fontSize: 9, cellPadding: 3, textColor: [15, 23, 42] },
    columnStyles,
  });

  // --- Totals ---
  const finalY = tableEndY(doc, yPos) + 10;
  const rightColX = pageWidth - margin - 50;
  const valueX = pageWidth - margin;

  doc.setFontSize(10);

  let currentY = finalY;

  // Totals Block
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

  // Final Total Line
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.line(rightColX, currentY - 2, pageWidth - margin, currentY - 2);
  currentY += 2;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("TOTAL:", rightColX, currentY + 2);
  doc.text(formatCurrency(purchase.total), valueX, currentY + 2, {
    align: "right",
  });

  // --- Footer ---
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
