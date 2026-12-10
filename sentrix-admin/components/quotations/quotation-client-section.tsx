"use client";

import type { Branch, Client } from "@/lib/types";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown, UserRound } from "lucide-react";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { QuotationFormHandle } from "./quotation-form-types";

export interface QuotationClientSectionProps {
  form: QuotationFormHandle;
  clients: Client[];
  branches: Branch[];
  clientOpen: boolean;
  setClientOpen: (open: boolean) => void;
  selectedClient: Client | null;
  isAdmin: boolean;
  currentUserBranchId?: string | null;
  onClientSelect: (client: Client | null) => void;
  onClientManualInput: (value: string) => void;
}

export function QuotationClientSection({
  form,
  clients,
  branches,
  clientOpen,
  setClientOpen,
  selectedClient,
  isAdmin,
  currentUserBranchId,
  onClientSelect,
  onClientManualInput,
}: QuotationClientSectionProps) {
  return (
    <>
{/* Información del Cliente */}
<div className="space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <UserRound className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      Información del Cliente
    </h3>
  </div>

  <FormField
    control={form.control}
    name="clientName"
    render={({ field }) => (
      <FormItem>
        <FormLabel>
          Cliente{" "}
          <span className="text-muted-foreground text-xs font-normal">
            (Opcional - Se usará "Cliente no registrado" si no se
            especifica)
          </span>
        </FormLabel>
        <Popover open={clientOpen} onOpenChange={setClientOpen}>
          <PopoverTrigger asChild>
            <FormControl>
              <Button
                variant="outline"
                role="combobox"
                className={cn(
                  "w-full justify-between rounded-full",
                  !field.value && "text-muted-foreground",
                )}
              >
                {field.value ||
                  "Selecciona o escribe el nombre del cliente..."}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </FormControl>
          </PopoverTrigger>
          <PopoverContent
            className="w-[min(420px,calc(100vw-40px))] p-0 z-10000 pointer-events-auto"
            align="start"
          >
            <Command>
              <CommandInput
                placeholder="Buscar cliente..."
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  onClientManualInput(value);
                }}
              />
              <CommandList>
                <CommandEmpty>
                  <div className="py-2 text-center text-sm">
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full"
                      onClick={() => {
                        onClientManualInput(field.value);
                        setClientOpen(false);
                      }}
                    >
                      Usar "{field.value}" como cliente manual
                    </Button>
                  </div>
                </CommandEmpty>
                <CommandGroup>
                  {clients.map((client) => (
                    <CommandItem
                      key={client.id}
                      value={`${client.firstName} ${client.lastName}`}
                      onSelect={() => onClientSelect(client)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedClient?.id === client.id
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                      {client.firstName} {client.lastName}
                      {client.phone && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          - {client.phone}
                        </span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <FormMessage />
      </FormItem>
    )}
  />

  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {/* Campo de sucursal - Solo para administradores */}
    {isAdmin ? (
      <FormField
        control={form.control}
        name="branchId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Sucursal <span className="text-red-500">*</span>
            </FormLabel>
            <Select
              onValueChange={field.onChange}
              value={field.value}
            >
              <FormControl>
                <SelectTrigger className="rounded-full w-full">
                  <SelectValue placeholder="Selecciona una sucursal" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {branches
                  .filter((b) => b.active)
                  .map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
    ) : (
      /* Información de sucursal para usuarios no administradores */
      currentUserBranchId &&
      currentUserBranchId !== "none" && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">
            Sucursal Asignada
          </Label>
          <div className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm text-foreground">
            {(() => {
              const userBranch = branches.find(
                (b) => b.id === currentUserBranchId,
              );
              return userBranch
                ? userBranch.name
                : "Cargando sucursal...";
            })()}
          </div>
        </div>
      )
    )}

    <FormField
      control={form.control}
      name="phone"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Teléfono</FormLabel>
          <FormControl>
            <Input
              placeholder="Número de contacto"
              className="rounded-full"
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  </div>
</div>

    </>
  );
}
