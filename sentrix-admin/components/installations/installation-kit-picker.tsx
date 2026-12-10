"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormLabel } from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { InstallationKit } from "@/lib/types";
import { Search } from "lucide-react";
import type { InstallationFormData } from "./schedule-installation-schema";

export function InstallationKitPicker({
  form,
  kits,
  isLoadingKits,
}: {
  form: UseFormReturn<InstallationFormData>;
  kits: InstallationKit[];
  isLoadingKits: boolean;
}) {
  const [kitSelectOpen, setKitSelectOpen] = useState(false);
  const [kitSearch, setKitSearch] = useState("");
  return (
<div className="space-y-1.5">
<FormLabel>Kit de Instalación</FormLabel>
<Popover open={kitSelectOpen} onOpenChange={setKitSelectOpen}>
  <PopoverTrigger asChild>
    <Button
      type="button"
      variant="outline"
      role="combobox"
      aria-expanded={kitSelectOpen}
      disabled={isLoadingKits}
      className="rounded-full w-full justify-start font-normal text-sm h-9"
    >
      <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
      {isLoadingKits
        ? "Cargando kits..."
        : "Seleccionar kit para agregar"}
    </Button>
  </PopoverTrigger>
  <PopoverContent
    align="start"
    className="w-full min-w-[280px] p-0"
    sideOffset={6}
  >
    <Command shouldFilter={false}>
      <CommandInput
        placeholder="Buscar kit..."
        value={kitSearch}
        onValueChange={setKitSearch}
      />
      <CommandList className="max-h-[240px] overflow-y-auto">
        {(() => {
          const term = kitSearch.trim().toLowerCase();
          const customOption = {
            id: "custom-kit-id-somme",
            name: "✨ Kit Especial (Personalizado)",
          } as const;
          const filteredKits = [
            ...(kits.filter(
              (k) =>
                !term ||
                k.name.toLowerCase().includes(term),
            ) ?? []),
            customOption,
          ];
          if (filteredKits.length === 0) {
            return (
              <CommandEmpty>
                Sin resultados
              </CommandEmpty>
            );
          }
          return (
            <CommandGroup>
              {filteredKits.map((item) => {
                const kit = item as InstallationKit;
                return kit.id === "custom-kit-id-somme" ? (
                  <CommandItem
                    key={kit.id}
                    value={kit.id}
                    onSelect={() => {
                      const currentKits =
                        form.getValues("kits") || [];
                      const newKits = [
                        ...currentKits,
                        {
                          kitId: kit.id,
                          name: kit.name,
                          quantity: 1,
                          unitPrice: 0,
                          components: [],
                        },
                      ];
                      form.setValue("kits", newKits, {
                        shouldDirty: true,
                      });
                      setKitSelectOpen(false);
                      setKitSearch("");
                    }}
                    className="font-medium text-primary"
                  >
                    ✨ Kit Especial (Personalizado)
                  </CommandItem>
                ) : (
                  <CommandItem
                    key={kit.id}
                    value={kit.id}
                    onSelect={() => {
                      const currentKits =
                        form.getValues("kits") || [];
                      const alreadyAdded =
                        currentKits.find(
                          (k) =>
                            k.kitId === kit.id,
                        );
                      if (alreadyAdded) {
                        setKitSelectOpen(false);
                        setKitSearch("");
                        return;
                      }
                      const newKits = [
                        ...currentKits,
                        {
                          kitId: kit.id,
                          name: kit.name,
                          quantity: 1,
                          unitPrice: kit.price,
                          components:
                            kit.components || [],
                        },
                      ];
                      form.setValue("kits", newKits, {
                        shouldDirty: true,
                      });
                      const newTotal = newKits.reduce(
                        (sum, k) =>
                          sum +
                          k.unitPrice * k.quantity,
                        0,
                      );
                      form.setValue(
                        "manualInstallationCost",
                        newTotal,
                        { shouldDirty: true },
                      );
                      setKitSelectOpen(false);
                      setKitSearch("");
                    }}
                    className="flex flex-col items-start py-2"
                  >
                    <span className="font-medium truncate w-full">
                      {kit.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Bs {kit.price.toLocaleString()}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          );
        })()}
      </CommandList>
    </Command>
  </PopoverContent>
</Popover>
                    </div>
  );
}
