import { toast } from "sonner";
import type { Sale } from "@/lib/types";

export async function downloadInstallationPdf(
  sale: Sale | null,
  printElement: HTMLElement | null,
) {
  if (!sale || !printElement) return;
  try {
    toast.loading("Generando PDF...");

    const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);

    const iframe = document.createElement("iframe");
    iframe.style.position = "absolute";
    iframe.style.top = "-9999px";
    iframe.style.left = "0";
    iframe.style.width = "210mm";
    iframe.style.minHeight = "297mm";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow?.document;
    if (!iframeDoc) {
      throw new Error("No se pudo crear el iframe para generar el PDF");
    }

    // Clonar el contenido de la Orden de Servicio (trae sus pdfStyles inline)
    const clone = printElement.cloneNode(true) as HTMLElement;
    clone.classList.remove("hidden");
    clone.classList.add("block");

    iframeDoc.open();
    iframeDoc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          ${Array.from(document.querySelectorAll("link[rel='stylesheet']"))
            .map((l) => l.outerHTML)
            .join("")}
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { margin: 0; padding: 0; background: #fff; }
            @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
          </style>
        </head>
        <body>${clone.outerHTML}</body>
      </html>
    `);
    iframeDoc.close();

    const images = iframeDoc.querySelectorAll("img");
    await Promise.all(
      Array.from(images).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 500));

    const canvas = await html2canvas(iframeDoc.body, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      windowWidth: 794,
    });

    // Repartir todo el contenido en las hojas necesarias SIN encoger,
    // conservando toda la informacion y dejando margen superior/inferior.
    const pageWidth = 210;
    const pageHeight = 297;
    const marginTop = 15;
    const marginBottom = 15;
    const usableHeight = pageHeight - marginTop - marginBottom;
    const chunkHeight = Math.round((canvas.height * usableHeight) / pageWidth);
    const pageCount = Math.max(1, Math.ceil(canvas.height / chunkHeight));
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    for (let i = 0; i < pageCount; i++) {
      if (i > 0) pdf.addPage();
      const chunk = document.createElement("canvas");
      chunk.width = canvas.width;
      chunk.height = chunkHeight;
      const ctx = chunk.getContext("2d");
      if (!ctx) continue;
      ctx.drawImage(
        canvas,
        0,
        i * chunkHeight,
        canvas.width,
        chunkHeight,
        0,
        0,
        chunk.width,
        chunk.height,
      );
      pdf.addImage(
        chunk.toDataURL("image/png"),
        "PNG",
        0,
        marginTop,
        pageWidth,
        usableHeight,
      );
    }

    pdf.save(`Orden-Servicio-${sale.id.slice(-8).toUpperCase()}.pdf`);
    document.body.removeChild(iframe);
    toast.dismiss();
    toast.success("PDF descargado correctamente");
  } catch {
    toast.dismiss();
    toast.error("Error al generar el PDF");
  }
}
