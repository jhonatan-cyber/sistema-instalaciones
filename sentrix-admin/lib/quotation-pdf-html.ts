import jsPDF from "jspdf";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import type { Quotation } from "@/lib/types";

function escapeQuotationHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function generateQuotationPDFLikeSale(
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
