"use client"

import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import {
    Check,
    ChevronsUpDown,
    UserRound,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { capitalizeWords } from "@/lib/format-utils"
import { useSaleFormContext } from "../use-sale-form-context"

export function ClientSection() {
    const {
        form,
        clients,
        isManualClient,
        setIsManualClient,
        selectedClient,
        clientOpen,
        setClientOpen,
        handleClientSelect,
    } = useSaleFormContext()

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-2 pb-2 border-b">
                <div className="flex items-center gap-2">
                    <UserRound className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        Cliente
                    </h3>
                </div>
                <div className="flex items-center space-x-2 bg-muted/50 px-3 py-1.5 rounded-full border">
                    <Switch
                        id="manual-client"
                        checked={isManualClient}
                        onCheckedChange={(checked) => {
                            setIsManualClient(checked)
                            form.setValue("isManualClient", checked)
                            if (checked) {
                                form.setValue("clientId", "")
                            }
                        }}
                    />
                    <Label htmlFor="manual-client" className="text-xs cursor-pointer select-none">
                        Cliente no registrado
                    </Label>
                </div>
            </div>

            {!isManualClient ? (
                <div className="grid grid-cols-1 gap-4">
                    <FormField
                        control={form.control}
                        name="clientId"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel>
                                    Buscar Cliente <span className="text-red-500">*</span>
                                </FormLabel>
                                <Popover open={clientOpen} onOpenChange={setClientOpen}>
                                    <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button
                                                variant="outline"
                                                role="combobox"
                                                className={cn(
                                                    "w-full justify-between rounded-full h-10 px-4",
                                                    !field.value && "text-muted-foreground"
                                                )}
                                            >
                                                {field.value
                                                    ? `${selectedClient?.firstName} ${selectedClient?.lastName}`
                                                    : "Seleccionar cliente..."}
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </FormControl>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[min(400px,calc(100vw-40px))] p-0" align="start">
                                        <Command>
                                            <CommandInput placeholder="Nombre, apellido, CI..." />
                                            <CommandList>
                                                <CommandEmpty>No se encontró el cliente.</CommandEmpty>
                                                <CommandGroup>
                                                    {clients
                                                        .filter((c) => c.active)
                                                        .map((client) => (
                                                            <CommandItem
                                                                key={client.id}
                                                                value={`${client.firstName} ${client.lastName} ${client.ci || ""}`}
                                                                onSelect={() => handleClientSelect(client)}
                                                                className="flex items-center justify-between py-2"
                                                            >
                                                                <div className="flex flex-col">
                                                                    <span className="font-medium">
                                                                        {client.firstName} {client.lastName}
                                                                    </span>
                                                                    <span className="text-xs text-muted-foreground">
                                                                        CI: {client.ci || "N/A"} · {client.phone || "Sin tel."}
                                                                    </span>
                                                                </div>
                                                                <Check
                                                                    className={cn(
                                                                        "ml-auto h-4 w-4",
                                                                        field.value === client.id ? "opacity-100" : "opacity-0"
                                                                    )}
                                                                />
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
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <FormField
                        control={form.control}
                        name="clientName"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nombre Completo</FormLabel>
                                <FormControl>
                                    <Input
                                        placeholder="Nombre del cliente"
                                        className="rounded-full"
                                        {...field}
                                        onChange={(e) => {
                                            field.onChange(capitalizeWords(e.target.value))
                                        }}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="clientCi"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>CI / NIT</FormLabel>
                                <FormControl>
                                    <Input
                                        placeholder="Documento de identidad"
                                        className="rounded-full"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="clientPhone"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Teléfono</FormLabel>
                                <FormControl>
                                    <Input
                                        placeholder="Número de contacto"
                                        className="rounded-full"
                                        {...field}
                                        onChange={(e) => {
                                            field.onChange(e.target.value)
                                            form.setValue("phone", e.target.value)
                                        }}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="clientAddress"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Dirección</FormLabel>
                                <FormControl>
                                    <Input
                                        placeholder="Dirección de entrega o instalación"
                                        className="rounded-full"
                                        {...field}
                                        onChange={(e) => {
                                            field.onChange(capitalizeWords(e.target.value))
                                        }}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
            )}
        </div>
    )
}
