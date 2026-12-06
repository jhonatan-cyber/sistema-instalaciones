import { NextRequest, NextResponse } from "next/server";
import { isPermissionError, requirePermission } from "@/lib/api-permissions";
import { BranchAccessError, getBranchScope } from "@/lib/server/branch-access";
import { generatePDFAsync } from "@/lib/lazy-pdf-generator";
import autoTable, { type Table } from "jspdf-autotable";
import type jsPDF from "jspdf";
import { CashDomainError } from "@/modules/cash/domain/errors";
import { getCashRecordReportWithPrisma } from "@/modules/cash/interface/api/get-cash-record-report";
import { sanitizePdfText as s } from "@/lib/pdf-utils";

// ponytail: jspdf-autotable añade lastAutoTable en runtime; types no lo reflejan
const tableEndY = (doc: jsPDF, fallback: number): number => {
  const t = (doc as unknown as { getLastAutoTable?: () => Table | null }).getLastAutoTable?.();
  return t?.finalY ?? fallback;
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { prisma } = await import("@/lib/prisma")
    const access = await requirePermission(request, "cash", "view");
    if (isPermissionError(access)) return access;

    const { id: cashRecordId } = await params;
    const cashRecordAccess = await prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
      select: { branchId: true },
    });
    if (!cashRecordAccess) {
      return NextResponse.json({ error: "Registro de caja no encontrado" }, { status: 404 });
    }
    const branchScope = await getBranchScope(access);
    if (!branchScope.isAdmin && branchScope.branchId !== cashRecordAccess.branchId) {
      return NextResponse.json({ error: "No tienes acceso a esta caja" }, { status: 403 });
    }

    // Obtener el registro de caja completo
    const report = await getCashRecordReportWithPrisma(prisma, cashRecordId);
    const { cashRecord, sales, audits, summary } = report;
    const {
      paymentTotals,
      totalSales,
      expectedCash,
      expectedTotal,
      discrepancy,
    } = summary;


    // Generar PDF - usar lazy loading
    const { jsPDF } = await generatePDFAsync();
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const margin = 14;
    let yPos = 20;

    // --- Header ---
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFont("helvetica", "bold");
    doc.text("SOMME", margin, yPos);

    // Logo simple (fallback)
    try {
        // Fallback logo simple
        doc.setFillColor(15, 23, 42);
        doc.rect(pageWidth - margin - 30, yPos - 10, 30, 30, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.text("S", pageWidth - margin - 19, yPos + 10);
    } catch (error) {
        // Continuar sin logo si falla
    }

    // Información debajo del logo (alineada a la derecha)
    const logoBottomY = yPos + 20;
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text("ING. Edgar Martinez Mamani", pageWidth - margin, logoBottomY, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text("Contactos: +591 79960578", pageWidth - margin, logoBottomY + 5, { align: "right" });

    yPos += 8;

    // --- Título del Reporte ---
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text("REPORTE DE CIERRE DE CAJA", margin, yPos);
    
    yPos += 10;
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.setFont("helvetica", "normal");
    doc.text("Fecha: " + new Date(cashRecord.date).toLocaleDateString('es-BO'), margin, yPos);

    yPos += 15;

    // --- Información de la sucursal ---
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(s("Sucursal: " + (cashRecord.branch?.name || "Sin sucursal")), margin, yPos);
    
    yPos += 8;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(s("Dirección: " + (cashRecord.branch?.address || "N/A")), margin, yPos);

    yPos += 15;

    // --- Información de apertura y cierre ---
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Apertura:", margin, yPos);
    
    yPos += 8;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(s("Usuario: " + (cashRecord.user ? `${cashRecord.user.firstName} ${cashRecord.user.lastName}` : "N/A")), margin + 10, yPos);
    
    yPos += 6;
    doc.text("Saldo Inicial: $" + cashRecord.openingBalance.toFixed(2), margin + 10, yPos);

    if (cashRecord.closedAt) {
        yPos += 10;
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Cierre:", pageWidth - 150, yPos);
        
        yPos += 8;
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(s("Usuario: " + (cashRecord.closedByUser ? `${cashRecord.closedByUser.firstName} ${cashRecord.closedByUser.lastName}` : "N/A")), pageWidth - 140, yPos);
        
        yPos += 6;
        doc.text("Fecha/Hora: " + new Date(cashRecord.closedAt).toLocaleString('es-BO'), pageWidth - 140, yPos);
        
        yPos += 6;
        doc.text("Saldo Final: $" + cashRecord.closingBalance.toFixed(2), pageWidth - 140, yPos);
    }

    yPos += 15;

    // --- Resumen de ventas ---
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text("RESUMEN DE VENTAS", margin, yPos);

    const salesData = Object.entries(paymentTotals).map(([method, amount]) => [
      method.charAt(0).toUpperCase() + method.slice(1),
      `$${amount.toFixed(2)}`,
      totalSales > 0 ? `${((amount / totalSales) * 100).toFixed(1)}%` : '0%'
    ]);

    autoTable(doc, {
      head: [['Metodo de Pago', 'Monto', 'Porcentaje']],      body: salesData,
      startY: yPos + 10,
      theme: 'grid',
      styles: { font: 'helvetica' },
      headStyles: { fillColor: [15, 23, 42] },
    });

    yPos = tableEndY(doc, 235) + 15;

    // --- Detalle de ventas ---
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text("DETALLE DE VENTAS", margin, yPos);

    const paymentLabel = (sale: {
      paymentMethod?: string | null
      payments?: Array<{ method: string; amount: number }> | null
    }) => {
      const payments = Array.isArray(sale.payments) ? sale.payments : null
      if (payments && payments.length > 1) {
        return payments
          .map((p) => `${(p.method || "efectivo").charAt(0).toUpperCase() + (p.method || "efectivo").slice(1)} $${Number(p.amount || 0).toFixed(2)}`)
          .join(" + ")
      }
      return (payments && payments.length === 1 ? payments[0].method : sale.paymentMethod) || "efectivo"
    }

    const salesDetail = sales.map((sale, index) => [
      (index + 1).toString(),
      new Date(sale.date).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }),
      s(sale.client ? `${sale.client.firstName} ${sale.client.lastName}` : "Cliente"),
      `$${sale.total.toFixed(2)}`,
      s(paymentLabel(sale)),
      s(sale.seller ? `${sale.seller.firstName} ${sale.seller.lastName}` : "N/A")
    ]);

    autoTable(doc, {
      head: [['#', 'Hora', 'Cliente', 'Total', 'Pago', 'Vendedor']],
      body: salesDetail,
      startY: yPos + 10,
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 8 },
      headStyles: { fillColor: [15, 23, 42] },
    });

    yPos = tableEndY(doc, 335) + 15;

    // --- Conciliación ---
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(s("CONCILIACIÃ“N"), margin, yPos);

    yPos += 10;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Saldo Inicial: $" + cashRecord.openingBalance.toFixed(2), margin, yPos);
    
    yPos += 8;
    doc.text("Ventas Efectivo: $" + expectedCash.toFixed(2), margin, yPos);
    
    yPos += 8;
    doc.text("Total Esperado: $" + expectedTotal.toFixed(2), margin, yPos);
    
    yPos += 8;
    doc.text(s("Contado Físico: $") + cashRecord.closingBalance.toFixed(2), margin, yPos);
    
    yPos += 8;
    doc.text(s("Discrepancia: $") + discrepancy.toFixed(2), margin, yPos);

    // Notas
    if (cashRecord.notes) {
        yPos += 15;
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Notas:", margin, yPos);
        
        yPos += 10;
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        const splitNotes = doc.splitTextToSize(s(cashRecord.notes), pageWidth - 2 * margin);
        splitNotes.forEach((line: string) => {
            doc.text(line, margin, yPos);
            yPos += 6;
        });
    }

    // Auditoría
    if (audits.length > 0) {
        yPos += 15;
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(s("AUDITORÍA"), margin, yPos);
        
        const auditData = audits.map(audit => [
            new Date(audit.timestamp).toLocaleString('es-BO'),
            s(audit.action),
            s(audit.user ? `${audit.user.firstName} ${audit.user.lastName}` : "N/A")
        ]);

        autoTable(doc, {
            head: [['Fecha/Hora', s('Acción'), 'Usuario']],
            body: auditData,
            startY: yPos + 10,
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 8 },
            headStyles: { fillColor: [15, 23, 42] },
        });
    }

    // --- Pie de página ---
    const pageCount = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.setFont("helvetica", "normal");
        doc.text(s(`Página ${i} de ${pageCount}`), pageWidth / 2, 285, { align: "center" });
        doc.text("Generado: " + new Date().toLocaleString('es-BO'), pageWidth / 2, 290, { align: "center" });
    }

    // Convertir a buffer
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));

    // Retornar el PDF
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="reporte-caja-${new Date(cashRecord.date).toISOString().split('T')[0]}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    if (error instanceof CashDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      { 
        error: "Error al generar el reporte",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
