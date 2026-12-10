import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import type { Sale } from "@/lib/types";
import {
  escapeHtml,
  formatPaymentLabel,
  getPriceTypeLabel,
  getSalePriceTypeLabel,
} from "./sale-detail-dialog-utils";

export function createPDFContent(sale: Sale): string {
  const hasBrand = sale.items?.some((item) => item.product?.brand);
  const hasModel = sale.items?.some((item) => item.product?.model);
  const salePriceTypeLabel = getSalePriceTypeLabel(sale.items);

  return `
        <div class="pdf-container">
            <h1>Comprobante de Venta</h1>
            
            <div class="header">
                <div class="company-info">
                    <h2>SOMME</h2>
                    <p>Cochabamba - Cercado</p>
                    <p>martinezmamaniedgar@gmail.com</p>
                    <p>Hora: ${new Date().toLocaleTimeString("es-BO")}</p>
                    <p>Fecha: ${formatDate(new Date())}</p>
                </div>
                <div class="logo-container">
                    <img src="/img/logo.png" alt="SOMME Logo" class="logo" />
                </div>
            </div>
            
            <div class="contact-info-section">
                <p><strong>ING. Edgar Martinez Mamani</strong></p>
                <p>Contactos: +591 79960578</p>
            </div>

            <div class="sale-info">
                <div class="info-col">
                    <div class="info-item">
                        <span class="label">Vendedor:</span>
                        <span class="value">${escapeHtml(sale.sellerName || "N/A")}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Sucursal:</span>
                        <span class="value">${escapeHtml(sale.branchName || "Sin sucursal")}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Método de Pago:</span>
                        <span class="value">${
                          sale.payments && sale.payments.length > 1
                            ? "Mixto (" +
                              sale.payments
                                .map(
                                  (p) =>
                                    `${escapeHtml(formatPaymentLabel(p.method))} ${escapeHtml(formatCurrency(p.amount))}`,
                                )
                                .join(" + ") +
                              ")"
                            : escapeHtml(formatPaymentLabel(sale.paymentMethod))
                        }</span>
                    </div>
                </div>
                <div class="info-col">
                    <div class="info-item">
                        <span class="label">Código:</span>
                        <span class="value">${escapeHtml(sale.id)}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Cliente:</span>
                        <span class="value">${escapeHtml(sale.clientName)}</span>
                    </div>
                    ${
                      salePriceTypeLabel
                        ? `
                    <div class="info-item">
                        <span class="label">Tipo de Venta:</span>
                        <span class="value">${escapeHtml(salePriceTypeLabel)}</span>
                    </div>
                    `
                        : ""
                    }
                    <div class="info-item">
                        <span class="label">Fecha y Hora de Venta:</span>
                        <span class="value">${escapeHtml(formatDate(sale.date))} - ${escapeHtml(formatTime(sale.date))}</span>
                    </div>
                </div>
            </div>

            <div class="products-section">
                <h3>Detalle Productos</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Producto</th>
                            ${hasBrand ? "<th>Marca</th>" : ""}
                            ${hasModel ? "<th>Modelo</th>" : ""}
                            <th>Cantidad (U)</th>
                            <th>Precio</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${
                          sale.items
                            ?.map(
                              (item) => `
                            <tr>
                                <td>${escapeHtml(item.product?.name || `Producto ${item.productId}`)}</td>
                                ${hasBrand ? `<td>${escapeHtml(item.product?.brand || "-")}</td>` : ""}
                                ${hasModel ? `<td>${escapeHtml(item.product?.model || "-")}</td>` : ""}
                                <td>${escapeHtml(String(item.quantity))}</td>
                                <td>${escapeHtml(formatCurrency(item.price))}</td>
                                <td>${escapeHtml(formatCurrency(item.subtotal))}</td>
                            </tr>
                            ${
                              getPriceTypeLabel(item.priceType)
                                ? `<tr><td colspan="${hasBrand && hasModel ? 6 : hasBrand || hasModel ? 5 : 4}" style="font-size:10px;color:#64748b;padding:4px 8px;background:#f8fafc;">Precio ${escapeHtml(getPriceTypeLabel(item.priceType))}</td></tr>`
                                : ""
                            }
                            ${
                              (item as { serialNumbers?: string[] }).serialNumbers?.length
                                ? `<tr><td colspan="${hasBrand && hasModel ? 6 : hasBrand || hasModel ? 5 : 4}" style="font-size:10px;color:#64748b;padding:4px 8px;background:#f8fafc;">S/N: ${escapeHtml((item as { serialNumbers?: string[] }).serialNumbers!.join(", "))}</td></tr>`
                                : ""
                            }
                        `,
                            )
                            .join("") || ""
                        }
                    </tbody>
                </table>
            </div>

            <div class="totals">
                <div>
                    <div class="total-item">
                        <span>Subtotal:</span>
                        <span>${formatCurrency(sale.subtotal)}</span>
                    </div>
                    <div class="total-item">
                        <span>IVA (16%):</span>
                        <span>${formatCurrency(sale.tax)}</span>
                    </div>
                    <div class="total-item">
                        <span>Descuento:</span>
                        <span style="color: #ef4444;">-${formatCurrency(sale.discount)}</span>
                    </div>
                    ${
                      sale.installationCost > 0
                        ? `
                    <div class="total-item">
                        <span>Costo de Instalación:</span>
                        <span style="color: #3b82f6;">${formatCurrency(sale.installationCost)}</span>
                    </div>
                    `
                        : ""
                    }
                    <div class="total-item grand-total">
                        <span>TOTAL:</span>
                        <span>${formatCurrency(sale.total)}</span>
                    </div>
                </div>
            </div>

            ${
              sale.saleDetails
                ? `
            <div class="details-section">
                <h3>Detalles de Venta</h3>
                <div class="details-content">${escapeHtml(sale.saleDetails).replace(/\n/g, "<br>")}</div>
            </div>
            `
                : ""
            }

            ${
              sale.installationDetails
                ? `
            <div class="details-section">
                <h3>Detalles de Instalación</h3>
                <div class="details-content">${escapeHtml(sale.installationDetails).replace(/\n/g, "<br>")}</div>
            </div>
            `
                : ""
            }

            ${
              sale.notes
                ? `
            <div class="details-section">
                <h3>Notas Adicionales</h3>
                <div class="details-content">${escapeHtml(sale.notes).replace(/\n/g, "<br>")}</div>
            </div>
            `
                : ""
            }
        </div>
    `;
}