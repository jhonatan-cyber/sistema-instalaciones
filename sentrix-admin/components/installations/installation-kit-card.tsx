"use client";

import type { UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InstallationKitComponent } from "@/lib/types";
import { Trash2 } from "lucide-react";
import { CustomKitEquipmentEditor } from "./custom-kit-equipment-editor";
import type {
  InstallationFormData,
  InstallationFormKit,
  KitComponent,
} from "./schedule-installation-schema";

export function InstallationKitCard({
  form,
  kit,
  index,
}: {
  form: UseFormReturn<InstallationFormData>;
  kit: InstallationFormKit;
  index: number;
}) {
  return (
<div
  key={`${kit.kitId}-${index}`}
  className={`flex flex-col gap-3 p-4 border rounded-xl ${
    kit.kitId === "custom-kit-id-somme"
      ? "border-primary/30 bg-primary/3"
      : "border-border/60 bg-muted/20"
  }`}
>
  <div className="space-y-1 flex-1">
    {kit.kitId === "custom-kit-id-somme" ? (
      <div className="space-y-4 pt-1">
        {/* Badge + Name row */}
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
            ✨ Kit personalizado
          </span>
        </div>

        {/* Nombre del kit */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
            Nombre del kit
          </label>
          <Input
            placeholder="Ej: Kit Cámara 4K Exterior..."
            value={kit.name === "Nuevo Kit Personalizado" ? "" : kit.name}
            onChange={(e) => {
              const newName = e.target.value;
              const currentKits = [
                ...(form.getValues("kits") || []),
              ];
              currentKits[index].name = newName || "Nuevo Kit Personalizado";
              form.setValue("kits", currentKits, {
                shouldDirty: true,
              });
            }}
            className="h-9 rounded-full border-border/60 focus-visible:ring-primary text-sm font-medium"
          />
        </div>

        {/* Garantía + Precio inline */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
              Garantía
            </label>
            <Input
              placeholder="Ej: 1 año"
              value={kit.warranty || ""}
              onChange={(e) => {
                const val = e.target.value;
                const currentKits = [
                  ...(form.getValues("kits") || []),
                ];
                currentKits[index].warranty = val;
                form.setValue("kits", currentKits, {
                  shouldDirty: true,
                });
              }}
              className="h-9 rounded-full text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
              Precio (Bs)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                Bs
              </span>
              <Input
                type="number"
                value={kit.unitPrice}
                onChange={(e) => {
                  const newPrice = parseFloat(e.target.value) || 0;
                  const currentKits = [
                    ...(form.getValues("kits") || []),
                  ];
                  currentKits[index].unitPrice = newPrice;
                  const newTotal = currentKits.reduce(
                    (sum, k) => sum + k.unitPrice * k.quantity,
                    0,
                  );
                  form.setValue("kits", currentKits, { shouldDirty: true });
                  form.setValue("manualInstallationCost", newTotal, { shouldDirty: true });
                }}
                className="h-9 pl-8 rounded-full text-sm"
              />
            </div>
          </div>
        </div>

        {/* Equipamiento */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">
            Equipamiento
          </label>
          <CustomKitEquipmentEditor
            index={index}
            kit={kit}
            onComponentsChange={(
              idx: number,
              comps: KitComponent[],
            ) => {
              const currentKits = [
                ...(form.getValues("kits") || []),
              ];
              currentKits[idx].components = comps;
              form.setValue("kits", currentKits, {
                shouldDirty: true,
              });
            }}
          />
        </div>
      </div>
    ) : (
      <div className="font-medium text-sm">
        {kit.name}
      </div>
    )}
    {kit.kitId !== "custom-kit-id-somme" && (
      <div className="flex items-center gap-2 mt-1">
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          Precio:
        </span>
        <div className="relative max-w-[100px]">
          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
            Bs
          </span>
          <Input
            type="number"
            value={kit.unitPrice}
            onChange={(e) => {
              const newPrice =
                parseFloat(e.target.value) || 0;
              const currentKits = [
                ...(form.getValues("kits") || []),
              ];
              currentKits[index].unitPrice = newPrice;
              form.setValue("kits", currentKits, {
                shouldDirty: true,
              });
            }}
            className="h-7 pl-6 pr-2 py-0 text-xs rounded-full w-full"
          />
        </div>
      </div>
    )}
  </div>
  {kit.components && kit.components.length > 0 && (
    <div className="overflow-hidden rounded-lg border border-border/40">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-muted/50 text-left text-muted-foreground">
            <th className="px-3 py-1.5 font-medium w-8">#</th>
            <th className="px-3 py-1.5 font-medium">
              Productos del kit
            </th>
            <th className="px-3 py-1.5 font-medium text-right">
              Cant.
            </th>
            <th className="px-3 py-1.5 font-medium text-right w-10">
              <span className="sr-only">Eliminar</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {kit.components.map(
            (c: unknown, ci: number) => {
              const comp =
                typeof c === "string" ? null : (c as InstallationKitComponent);
              const name = comp
                ? comp.name
                : typeof c === "string"
                  ? c
                  : "";
              const qty = comp ? comp.quantity ?? 1 : 1;
              if (!name?.trim()) return null;
              return (
                <tr key={ci}>
                  <td className="px-3 py-1.5 text-muted-foreground">
                    {ci + 1}
                  </td>
                  <td className="px-3 py-1.5">
                    {name.trim()}
                  </td>
                  <td className="px-3 py-1.5">
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const currentKits = [
                            ...(form.getValues("kits") ||
                              []),
                          ];
                          const comps: KitComponent[] = [
                            ...(currentKits[index]
                              .components || []),
                          ] as KitComponent[];
                          if (
                            ((comps[ci] as InstallationKitComponent).quantity ||
                              1) > 1
                          ) {
                            (comps[ci] as InstallationKitComponent).quantity =
                              ((comps[ci] as InstallationKitComponent).quantity || 1) -
                              1;
                            currentKits[index].components =
                              comps;
                            form.setValue(
                              "kits",
                              currentKits,
                              { shouldDirty: true },
                            );
                          }
                        }}
                        className="w-6 h-6 flex items-center justify-center rounded-full border border-border/60 hover:bg-muted transition-colors text-sm disabled:opacity-40"
                        title="Disminuir cantidad"
                        disabled={
                          (typeof c === "string"
                            ? 1
                            : (c as InstallationKitComponent).quantity ?? 1) <= 1
                        }
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-medium">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const currentKits = [
                            ...(form.getValues("kits") ||
                              []),
                          ];
                          const comps: KitComponent[] = [
                            ...(currentKits[index]
                              .components || []),
                          ] as KitComponent[];
                          (comps[ci] as InstallationKitComponent).quantity =
                            ((comps[ci] as InstallationKitComponent).quantity || 1) + 1;
                          currentKits[index].components =
                            comps;
                          form.setValue("kits", currentKits, {
                            shouldDirty: true,
                          });
                        }}
                        className="w-6 h-6 flex items-center justify-center rounded-full border border-border/60 hover:bg-muted transition-colors text-sm"
                        title="Aumentar cantidad"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        const currentKits = [
                          ...(form.getValues("kits") ||
                            []),
                        ];
                        const comps = [
                          ...(currentKits[index]
                            .components || []),
                        ];
                        comps.splice(ci, 1);
                        currentKits[index].components =
                          comps;
                        form.setValue("kits", currentKits, {
                          shouldDirty: true,
                        });
                      }}
                      className="text-muted-foreground hover:text-red-500 transition-colors"
                      title="Quitar producto"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            },
          )}
        </tbody>
      </table>
    </div>
  )}
  <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/30 mt-2">
    <div className="flex items-center border rounded-full overflow-hidden h-8">
      <button
        type="button"
        className="px-2 hover:bg-muted transition-colors disabled:opacity-50 text-sm"
        onClick={() => {
          const currentKits = [
            ...(form.getValues("kits") || []),
          ];
          if (currentKits[index].quantity > 1) {
            currentKits[index].quantity -= 1;
            form.setValue("kits", currentKits, {
              shouldDirty: true,
            });
          }
        }}
        disabled={kit.quantity <= 1}
      >
        -
      </button>
      <span className="w-8 text-center text-sm font-medium">
        {kit.quantity}
      </span>
      <button
        type="button"
        className="px-2 hover:bg-muted transition-colors text-sm"
        onClick={() => {
          const currentKits = [
            ...(form.getValues("kits") || []),
          ];
          currentKits[index].quantity += 1;
          form.setValue("kits", currentKits, {
            shouldDirty: true,
          });
        }}
      >
        +
      </button>
    </div>
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Quitar kit"
      className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
      onClick={() => {
        const currentKits =
          form.getValues("kits") || [];
        form.setValue(
          "kits",
          currentKits.filter((_, i) => i !== index),
          { shouldDirty: true },
        );
      }}
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  </div>
</div>
  );
}
