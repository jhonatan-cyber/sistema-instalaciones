"use client";

import { CheckCircle, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format-utils";

export type SaleKitItem = {
  name?: string;
  description?: string;
  features: Array<string | { text?: string }>;
  components: Array<string | { name?: string }>;
  warranty?: string;
  quantity?: number;
  unitPrice: number;
  kit: {
    code?: string;
    name?: string;
    description?: string;
    features: Array<string | { text?: string }>;
    components: Array<string | { name?: string }>;
    warranty?: string;
  };
};

interface InstallationKitsSectionProps {
  items: SaleKitItem[];
  serviceType?: string;
}

export function InstallationKitsSection({
  items,
  serviceType,
}: InstallationKitsSectionProps) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 border-b pb-2 text-sm sm:text-base uppercase tracking-tight border-slate-200 dark:border-slate-800">
        <Package className="h-4 w-4 text-primary" />
        {serviceType === "technical_visit"
          ? "Equipos de Servicio"
          : "Kits y Equipamiento Programado"}
      </h3>
      <div className="space-y-4">
        {items.map((item, index) => (
          <div
            key={index}
            className="flex flex-col p-4 rounded-xl border bg-slate-50/50 dark:bg-slate-900/40 shadow-sm transition-all hover:shadow-md border-slate-200 dark:border-slate-800"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="space-y-1">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                  {item.name || item.kit?.name || "Kit no especificado"}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {item.kit?.code ? `Código: ${item.kit.code} • ` : ""}
                  Precio unitario: {formatCurrency(item.unitPrice)}
                </p>
              </div>
              <Badge
                variant="default"
                className="bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 font-bold px-3 py-1 text-sm rounded-full border-none"
              >
                x{item.quantity}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="space-y-2">
                {(item.description || item.kit?.description) && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                    "{item.description || item.kit.description}"
                  </p>
                )}
                {(item.features || item.kit?.features) &&
                  Array.isArray(item.features || item.kit.features) && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Características:
                      </p>
                      <ul className="grid grid-cols-1 gap-1">
                        {(item.features || item.kit.features)
                          .slice(0, 6)
                          .map((feature, featureIndex) => (
                            <li
                              key={featureIndex}
                              className="text-xs text-slate-900 dark:text-slate-200 flex items-center gap-2 font-medium"
                            >
                              <div className="h-1 w-1 rounded-full bg-primary" />
                              {typeof feature === "string"
                                ? feature
                                : feature.text}
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
              </div>
              <div className="space-y-3 bg-white/60 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200/40 dark:border-slate-700/40">
                {(item.warranty || item.kit?.warranty) && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                      Garantía Somme:
                    </p>
                    <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
                      <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      {item.warranty || item.kit.warranty}{" "}
                      {item.warranty ? "" : "Año"}
                    </div>
                  </div>
                )}
                {(item.components || item.kit?.components) &&
                  Array.isArray(item.components || item.kit.features) && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                        Equipamiento Incluido:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(item.components || item.kit.components).map(
                          (component, componentIndex) => (
                            <span
                              key={componentIndex}
                              className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md font-semibold border border-slate-200 dark:border-slate-700"
                            >
                              {typeof component === "string"
                                ? component
                                : component.name}
                            </span>
                          ),
                        )}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}