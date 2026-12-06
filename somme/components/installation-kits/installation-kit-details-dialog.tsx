"use client";

import { useRef, useState } from "react";
import { ModalLayout } from "@/components/ui/modal-layout";
import {
  Package,
  Wrench,
  Shield,
  Printer,
  Download,
  CheckCircle,
} from "lucide-react";
import { InstallationKit, InstallationKitComponent } from "@/lib/types";
import { useReactToPrint } from "react-to-print";
import { generateInstallationKitPDF } from "@/lib/pdf-generator";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import { toast } from "sonner";
import { logger } from "@/lib/server/logger";

interface InstallationKitDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kitDetails: InstallationKit | null;
}

export function InstallationKitDetailsDialog({
  open,
  onOpenChange,
  kitDetails,
}: InstallationKitDetailsDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handlePrint = useReactToPrint({
    // @ts-expect-error - react-to-print v3 contentRef type mismatch
    contentRef: printRef,
  });

  const handleDownloadPDF = async () => {
    if (!kitDetails) return;
    setIsExporting(true);
    const toastId = toast.loading("Generando PDF...");

    try {
      await generateInstallationKitPDF(kitDetails);
      toast.success("PDF descargado correctamente", { id: toastId });
    } catch (error) {
      logger.error("Error generating PDF:", error);
      toast.error("Error al generar el PDF", { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  if (!kitDetails) return null;

  // Normalizar componentes para manejar estructura vieja y nueva
  const normalizedComponents = kitDetails.components.map((c: InstallationKitComponent | string) => {
    if (typeof c === "string") return { name: c, quantity: 1 };
    return c;
  });

  const warrantyText = kitDetails.warranty
    ? `${kitDetails.warranty} ${kitDetails.warranty === "1" ? "año" : "años"}`
    : "1 año";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Ficha Técnica del Kit"
      description="Detalles del kit de instalación"
      icon={<Package className="h-5 w-5" />}
      maxWidth="3xl"
      actions={[
        {
          label: "PDF",
          onClick: handleDownloadPDF,
          variant: "secondary",
          icon: <Download className="h-4 w-4 mr-2" />,
          disabled: isExporting,
        },
        {
          label: "Imprimir",
          onClick: handlePrint,
          variant: "secondary",
          icon: <Printer className="h-4 w-4 mr-2" />,
          disabled: isExporting,
        },
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          variant: "outline",
        },
      ]}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pb-4 border-b">
          <div>
            <h1 className="text-2xl font-bold">{kitDetails.name}</h1>
            <p className="text-sm text-muted-foreground">Kit de Instalación</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-muted-foreground">Precio</p>
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(kitDetails.price)}
              <span className="text-sm font-normal ml-1">Bs.</span>
            </p>
          </div>
        </div>

        {/* Grid: Componentes | Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Componentes */}
          <div>
            <h3 className="text-sm font-semibold mb-3">Componentes ({normalizedComponents.length})</h3>
            <div className="border rounded-lg divide-y">
              {normalizedComponents.map((component, index: number) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-6">
                      {index + 1}.
                    </span>
                    <span className="font-medium text-sm">{component.name}</span>
                  </div>
                  <span className="text-xs bg-muted px-2 py-1 rounded">
                    x{component.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Detalles */}
          <div className="space-y-4">
            {/* Garantía */}
            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
              <Shield className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Garantía</p>
                <p className="font-semibold">{warrantyText}</p>
              </div>
            </div>

            {/* Instalación */}
            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
              <Wrench className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Instalación</p>
                <p className="font-semibold">
                  {kitDetails.installationIncluded
                    ? "Incluida"
                    : "No incluida"}
                </p>
              </div>
            </div>

            {/* Beneficios */}
            {kitDetails.features && kitDetails.features.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-2">Beneficios</p>
                <div className="space-y-2">
                  {kitDetails.features.map((feature: string, index: number) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Componente oculto para impresión */}
      <div className="hidden">
        <div
          ref={printRef}
          className="p-16 bg-white text-slate-900 font-sans"
          style={{ width: "210mm", minHeight: "297mm" }}
        >
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-4">
            <div>
              <h1 className="text-4xl font-light tracking-[0.2em] mb-1">
                SOMME
              </h1>
              <p className="text-[10px] font-medium tracking-[0.3em] text-slate-500 uppercase">
                THECNOLOGY
              </p>
            </div>
            <div className="text-right">
              <h2 className="text-sm font-bold uppercase tracking-widest mb-1">
                Ficha Técnica
              </h2>
              <p className="text-xs text-slate-500">{formatDate(new Date())}</p>
            </div>
          </div>

          {/* Title Section */}
          <div className="mb-4">
            <h1 className="text-2xl font-bold text-slate-900 uppercase tracking-tight leading-tight">
              {kitDetails.name}
            </h1>
          </div>

          {/* Price Header Layout */}
          <div className="flex justify-between items-end mb-4 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                Inversión Estimada
              </h3>
              <div className="text-2xl font-light text-slate-900">
                {formatCurrency(kitDetails.price)}{" "}
                <span className="text-xl font-normal text-slate-400">Bs.</span>
              </div>
            </div>
          </div>

          {/* Components Table */}
          <div className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-6 border-b pb-2">
              Especificaciones de Hardware
            </h3>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-100">
                  <th className="py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 w-24 text-center">
                    Cant.
                  </th>
                  <th className="py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Componente / Producto
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {normalizedComponents.map((comp, idx: number) => (
                  <tr key={idx}>
                    <td className="py-4 text-sm font-bold text-slate-900 text-center">
                      {comp.quantity}x
                    </td>
                    <td className="py-4 text-sm font-bold text-slate-800 uppercase tracking-tight">
                      {comp.name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Additional Benefits, Warranty & Installation */}
          <div className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 border-b pb-2">
              Beneficios y Detalles del Servicio
            </h3>
            <div className="grid grid-cols-2 gap-y-4 gap-x-12">
              {/* Garantía e Instalación primero */}
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-900"></div>
                <span className="text-xs font-bold text-slate-800 tracking-tight">
                  GARANTÍA TÉCNICA:{" "}
                  <span className="text-slate-500 uppercase">
                    {warrantyText}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-900"></div>
                <span className="text-xs font-bold text-slate-800 tracking-tight">
                  INSTALACIÓN:{" "}
                  <span className="text-slate-500 uppercase">
                    {kitDetails.installationIncluded
                      ? "SERVICIO INCLUIDO"
                      : "NO INCLUIDA"}
                  </span>
                </span>
              </div>
              {/* Otros beneficios */}
              {kitDetails.features?.map((feat: string, idx: number) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                  <span className="text-xs text-slate-600 font-medium">
                    {feat}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer / Contact */}
          <div className="mt-auto pt-4 border-t-2 border-slate-100 grid grid-cols-2 gap-8 items-end">
            <div>
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.3em] mb-4">
                Información de Contacto
              </p>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900">
                  ING.EDGAR MARTINEZ MAMANI
                </p>
                <p className="text-xs text-slate-500">+591 79960578</p>
                <p className="text-xs text-slate-500">
                  martinezmamaniedgar@gmail.com
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-slate-900">SOMME Bolivia</p>
              <p className="text-[10px] text-slate-400">Cochabamba - Bolivia</p>
            </div>
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}
