import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrency } from "@/lib/format-utils";
import { sanitizePdfText as s } from "@/lib/pdf-utils";
import { tableEndY } from "@/lib/pdf-helpers";
import type { InstallationKit } from "@/lib/types";

export const generateInstallationKitPDF = async (
  kit: InstallationKit,
): Promise<void> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const margin = 20;
  let yPos = 20;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(15, 23, 42);
  doc.text("SOMME", margin, yPos);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text("THECNOLOGY", margin, yPos + 6);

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
  } catch {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.circle(pageWidth - margin - 12.5, yPos + 7.5, 12.5, "S");
  }

  yPos += 15;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(margin, yPos, pageWidth - margin, yPos);

  yPos += 15;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  const splitTitle = doc.splitTextToSize(
    kit.name.toUpperCase(),
    pageWidth - margin * 2,
  );
  doc.text(splitTitle, margin, yPos);

  yPos += splitTitle.length * 7 + 5;

  doc.setDrawColor(226, 232, 240);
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
