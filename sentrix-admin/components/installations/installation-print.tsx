"use client";

import { forwardRef } from "react";
import Image from "next/image";
import { formatDate as formatGlobalDate } from "@/lib/format-utils";
import { formatCurrency } from "@/lib/format-utils";

export interface PrintSaleKitComponent {
  name: string;
  quantity?: number;
}

export interface PrintSaleKit {
  name?: string | null;
  description?: string | null;
  warranty?: string | null;
  features?: unknown[];
  components?: Array<string | PrintSaleKitComponent>;
  quantity?: number;
  unitPrice?: number;
  kit: {
    code?: string;
    name?: string | null;
    description?: string | null;
    warranty?: string | null;
    features?: unknown[];
    components?: Array<string | PrintSaleKitComponent>;
  };
}

export interface PrintSale {
  id: string;
  serviceType?: string | null;
  shift?: string | null;
  timeStart?: string | null;
  timeEnd?: string | null;
  installationScheduledAt?: string | Date | null;
  clientName?: string | null;
  clientAddress?: string | null;
  clientPhone?: string | null;
  client?: {
    firstName?: string;
    lastName?: string;
    address?: string | null;
    phone?: string | null;
  } | null;
  kits?: PrintSaleKit[];
  installationCost?: number | null;
  workToDo?: string | null;
  installationDetails?: string | null;
  technicalDescription?: string | null;
  extraChargesApplicable?: boolean;
  extraChargesNote?: string | null;
}

export const pdfStyles: React.CSSProperties = {
  "--background": "#ffffff",
  "--foreground": "#0f172a",
  "--card": "#ffffff",
  "--card-foreground": "#0f172a",
  "--popover": "#ffffff",
  "--popover-foreground": "#0f172a",
  "--primary": "#0f172a",
  "--primary-foreground": "#f8fafc",
  "--secondary": "#f1f5f9",
  "--secondary-foreground": "#0f172a",
  "--muted": "#f1f5f9",
  "--muted-foreground": "#64748b",
  "--accent": "#f1f5f9",
  "--accent-foreground": "#0f172a",
  "--destructive": "#ef4444",
  "--destructive-foreground": "#f8fafc",
  "--border": "#e2e8f0",
  "--input": "#e2e8f0",
  "--ring": "#0f172a",
} as React.CSSProperties;

const InstallationPrintInner = forwardRef<
  HTMLDivElement,
  { sale: PrintSale; children?: { className?: string } }
>(({ sale }, ref) => (
  <div
    ref={ref}
    className="hidden print:block p-6 bg-white text-slate-950"
    style={pdfStyles}
  >
    <div className="mb-4 break-avoid">
      <h1 className="text-xl font-bold text-center text-slate-900 mb-1 uppercase tracking-tighter">
        Orden de Servicio Nº {sale.id?.slice(-8).toUpperCase()}
      </h1>
      <p className="text-center text-xs font-semibold text-slate-600 mb-2 uppercase tracking-tight">
        {sale.serviceType === "technical_visit"
          ? "Contrato de Servicio Técnico"
          : "Contrato de Instalación"}
      </p>
      <p className="text-center text-xs font-bold text-slate-900 mb-4">
        {formatGlobalDate(
          sale.installationScheduledAt
            ? new Date(sale.installationScheduledAt)
            : new Date(),
        )} -{" "}
        {sale.timeStart && sale.timeEnd
          ? `${sale.timeStart} a ${sale.timeEnd}`
          : new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })}
      </p>

      <div className="flex flex-row justify-between items-start gap-2 mb-2">
        <div className="space-y-0 text-slate-700">
          <h2 className="text-2xl font-black text-slate-900 tracking-tighter">SOMME</h2>
          <p className="text-[10px] font-bold">Cochabamba - Cercado</p>
          <p className="text-[10px]">martinezmamaniedgar@gmail.com</p>
          <p className="text-[10px]">
            {formatGlobalDate(
              sale.installationScheduledAt
                ? new Date(sale.installationScheduledAt)
                : new Date(),
            )} - {new Date().toLocaleTimeString("es-BO")}
          </p>
        </div>

        <div className="flex justify-end">
          <div className="w-16 h-16 flex items-center justify-center">
            <Image
              src="/img/logo.png"
              alt="Logo"
              width={64}
              height={64}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      </div>

      <div className="text-right mb-4 text-slate-700 border-b border-slate-100 pb-2">
        <p className="text-xs font-bold text-slate-900">
          ING. Edgar Martinez Mamani
        </p>
        <p className="text-[10px]">Contactos: +591 79960578</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3 text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100 break-avoid">
        <div className="space-y-2">
          <div>
            <p className="text-[10px] text-slate-500">Cliente:</p>
            <p className="text-xs font-bold text-slate-900">
              {sale.client?.firstName
                ? `${sale.client.firstName} ${sale.client.lastName}`
                : sale.clientName || "No especificado"}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500">Dirección:</p>
            <p className="text-xs font-bold text-slate-900">
              {sale.client?.address ||
                sale.clientAddress ||
                "No especificada"}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500">Teléfono:</p>
            <p className="text-xs font-bold text-slate-900">
              {sale.client?.phone ||
                sale.clientPhone ||
                "No especificado"}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div>
            <p className="text-[10px] text-slate-500">Horario:</p>
            <p className="text-xs font-bold text-slate-900">
              {sale.timeStart && sale.timeEnd
                ? `${sale.timeStart} a ${sale.timeEnd}`
                : sale.shift === "morning"
                  ? "Mañana (08:00 - 12:00)"
                  : "Tarde (14:00 - 18:00)"}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500">Kit(s):</p>
            <p className="text-xs font-bold text-slate-900">
              {sale.kits?.map((k) => k.name || k.kit?.name).filter(Boolean).join(", ") ||
                "No especificado"}
            </p>
          </div>
        </div>
      </div>

      {sale.kits && sale.kits.length > 0 && (
        <div className="mb-6 overflow-x-auto">
          <h3 className="text-lg font-semibold text-slate-800 mb-3 uppercase tracking-wide">
            Detalle de Kits / Materiales
          </h3>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-sm border-collapse border border-slate-200 min-w-[500px]">
              <thead>
                <tr className="bg-slate-100 hover:bg-slate-100 border-b border-slate-200">
                  <th className="h-10 px-4 text-left align-middle font-bold text-slate-900">
                    Descripción
                  </th>
                  <th className="h-10 px-4 text-right align-middle font-bold text-slate-900">
                    Cantidad
                  </th>
                </tr>
              </thead>
              <tbody>
                {sale.kits.map((item, index: number) => {
                  const kitName = item.name || item.kit?.name || "Kit de Instalación";
                  const components =
                    item.components ||
                    item.kit?.components ||
                    ([] as Array<string | PrintSaleKitComponent>);
                  const compList = Array.isArray(components)
                    ? components.map((c) =>
                        typeof c === "string"
                          ? { name: c, quantity: 1 }
                          : { name: c.name, quantity: c.quantity ?? 1 },
                      )
                    : [];
                  return [
                    <tr
                      key={index}
                      className="border-b border-slate-200 bg-slate-50/50"
                    >
                      <td className="p-3 align-middle font-bold text-slate-900 uppercase">
                        {kitName}
                      </td>
                      <td className="p-3 align-middle text-right font-bold text-slate-900">
                        {compList.length > 1
                          ? compList.reduce((s, c) => s + c.quantity, 0)
                          : item.quantity || 1}
                      </td>
                    </tr>,
                    ...compList.map((c, ci: number) => (
                      <tr key={`${index}-${ci}`} className="border-b border-slate-200">
                        <td className="px-6 py-2 align-middle text-slate-900">
                          <span className="text-slate-900 text-[10px] mr-1.5">•</span>
                          {c.name}
                        </td>
                        <td className="py-2 px-4 align-middle text-right text-slate-900">
                          {c.quantity}
                        </td>
                      </tr>
                    )),
                    (item.description || item.kit?.description) && (
                      <tr key={`${index}-desc`} className="border-b border-slate-200">
                        <td
                          colSpan={2}
                          className="px-4 py-2 align-middle text-slate-600 italic text-[10px]"
                        >
                          {item.description || item.kit.description}
                        </td>
                      </tr>
                    ),
                    (item.warranty || item.kit?.warranty) && (
                      <tr key={`${index}-war`} className="border-b border-slate-200">
                        <td
                          colSpan={2}
                          className="px-4 py-2 align-middle text-[10px] font-medium text-slate-900"
                        >
                          Garantía: <span className="font-black">{(item.warranty || item.kit.warranty)} Año{Number(item.warranty || item.kit.warranty) > 1 ? "s" : ""}</span>
                        </td>
                      </tr>
                    ),
                  ].filter(Boolean);
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end mb-4">
        <div className="w-1/3 border-t-2 border-slate-300 pt-1">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-900 uppercase">
              Total:
            </span>
            <span className="text-sm font-black text-slate-900">
              {formatCurrency(Number(sale.installationCost || 0))}
            </span>
          </div>
        </div>
      </div>

      <div className="mb-6 break-avoid"><h3 className="text-sm font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1 uppercase tracking-tighter">
          Trabajos a Realizar (Alcance del Servicio)
        </h3>
        <div className="whitespace-pre-wrap text-xs leading-relaxed font-medium text-slate-950">
          {sale.workToDo || "Se realizarán los trabajos acordados en el presupuesto adjunto."}
        </div>
      </div>

      {(sale.installationDetails || sale.technicalDescription) && (
        <div className="mb-10 break-avoid">
          <h3 className="text-sm font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1 uppercase tracking-tighter">
            Observaciones y Detalles
          </h3>
          <div className="text-slate-950">
            <div className="whitespace-pre-wrap text-xs leading-relaxed font-medium">
              {sale.technicalDescription && (
                <p className="mb-2">
                  <strong>Motivo:</strong> {sale.technicalDescription}
                </p>
              )}
              {sale.installationDetails && (
                <p>{sale.installationDetails}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mb-8 border-2 border-red-500 rounded p-3 break-avoid">
        <h3 className="text-sm font-bold text-red-600 mb-1 uppercase tracking-tighter">
          Aviso Importante
        </h3>
        <p className="text-[11px] font-medium text-slate-900 leading-relaxed">
          Cualquier trabajo o material adicional NO incluido en este documento será
          cotizado y cobrado por separado, fuera del presupuesto. El cliente autoriza el
          cobro extra una vez notificado y aceptado.
          {sale.extraChargesNote && ` ${sale.extraChargesNote}`}
        </p>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-16 break-avoid">
        <div className="border-t border-slate-900 pt-1 text-center">
          <p className="text-[10px] font-bold text-slate-900 uppercase">
            Firma del Técnico
          </p>
          <p className="text-[9px] text-slate-500">SOMME - Responsable</p>
        </div>
        <div className="border-t border-slate-900 pt-1 text-center">
          <p className="text-[10px] font-bold text-slate-900 uppercase">
            Firma del Cliente
          </p>
          <p className="text-[9px] text-slate-500">Recibí Conforme</p>
        </div>
      </div>

      <div className="mt-6 text-center border-t border-slate-100 pt-2">
        <p className="text-[8px] text-slate-400 uppercase tracking-widest">
          SOMME TECHNOLOGY - Proyectos y Servicios - Cochabamba, Bolivia
        </p>
      </div>
    </div>
  </div>
));
InstallationPrintInner.displayName = "InstallationPrint";

export const InstallationPrint = InstallationPrintInner;

export function openPrintWindow(node: HTMLElement) {
  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) return;

  const clone = node.cloneNode(true) as HTMLElement;
  clone.classList.remove("hidden");
  clone.classList.add("block");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Orden de Servicio</title>
        ${Array.from(document.querySelectorAll("link[rel='stylesheet']"))
          .map((l) => l.outerHTML)
          .join("")}
        <style>
          html, body { margin: 0; padding: 0; background: #fff; }
          @media print {
            @page { size: A4; margin: 15mm 10mm; }
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            section, h1, h2, h3, .break-avoid { break-inside: avoid; page-break-inside: avoid; }
            table { break-inside: auto; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            thead { display: table-header-group; }
            img { break-inside: avoid; }
          }
        </style>
      </head>
      <body>${clone.outerHTML}</body>
    </html>
  `);
  printWindow.document.close();

  printWindow.addEventListener("load", () => {
    printWindow.focus();
    printWindow.print();
  });
}