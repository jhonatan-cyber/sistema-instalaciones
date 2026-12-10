"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
import type { Product } from "@/lib/types";
import { Loader2, Plus, Search } from "lucide-react";
import { useProducts } from "@/hooks/use-products-query";
import type { InstallationFormKit, KitComponent } from "./schedule-installation-schema";

export function CustomKitEquipmentEditor({
  index,
  kit,
  onComponentsChange,
}: {
  index: number;
  kit: InstallationFormKit;
  onComponentsChange: (index: number, comps: KitComponent[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: productsData, isLoading: isLoadingProducts } = useProducts({
    search: search.trim(),
    limit: 50,
  });

  const products = productsData?.data ?? [];

  const addComponent = (productId: string | undefined, name: string) => {
    const current: KitComponent[] = [...(kit.components || [])] as KitComponent[];
    const existingIndex = current.findIndex(
      (c) =>
        typeof c !== "string" &&
        c.productId === productId &&
        c.name === name,
    );
    if (existingIndex >= 0) {
      const existing = current[existingIndex];
      if (typeof existing !== "string") {
        existing.quantity = (existing.quantity || 1) + 1;
      }
    } else {
      current.push({
        productId,
        name,
        quantity: 1,
      });
    }
    onComponentsChange(index, current);
    setOpen(false);
    setSearch("");
  };

  const pickFromCatalog = (product: Product) => {
    addComponent(product.id, product.name);
  };

  const pickFreeText = () => {
    const freeName = search.trim();
    if (!freeName) return;
    addComponent(undefined, freeName);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="h-9 rounded-full flex-1 justify-start font-normal text-sm text-muted-foreground"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Buscar producto...</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-full min-w-[260px] p-0"
            sideOffset={6}
          >
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Nombre, código, marca..."
                value={search}
                onValueChange={setSearch}
              />
              <CommandList className="max-h-[240px] overflow-y-auto">
                {isLoadingProducts && (
                  <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Buscando en catálogo...
                  </div>
                )}
                {!isLoadingProducts && products.length === 0 && (
                  <CommandEmpty>Sin resultados</CommandEmpty>
                )}
                <CommandGroup>
                  <CommandItem
                    value="__free__"
                    onSelect={pickFreeText}
                    className="justify-between border-b border-border/40 last:border-none"
                  >
                    <span>
                      Usar "
                      <span className="font-medium text-primary">
                        {search.trim() || "escriba un producto"}
                      </span>
                      " como producto
                    </span>
                    <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </CommandItem>
                  {products.map((product) => (
                    <CommandItem
                      key={product.id}
                      value={product.id}
                      onSelect={() => pickFromCatalog(product)}
                      className="flex flex-col items-start py-2"
                    >
                      <span className="font-medium truncate w-full">
                        {product.name}
                      </span>
                      <span className="text-xs text-muted-foreground truncate w-full">
                        {product.code} · {product.brand} {product.model}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
