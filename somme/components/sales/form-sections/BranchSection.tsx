"use client"

import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Building2 } from "lucide-react"
import { useSaleFormContext } from "../use-sale-form-context"

export function BranchSection() {
    const {
        form,
        branches,
        openCashBranchIds,
        isAdmin,
        isManualClient,
        user,
    } = useSaleFormContext()

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Origen y Contacto
                </h3>
            </div>

            <div
                className={`grid gap-4 ${isManualClient
                    ? "grid-cols-1"
                    : "grid-cols-1 md:grid-cols-2"
                    }`}
            >
                {/* Select de sucursal - Solo para administradores */}
                {isAdmin && (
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
                                            .filter((b) => openCashBranchIds.includes(b.id))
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
                )}

                {/* Información de sucursal para usuarios no administradores */}
                {!isAdmin &&
                    user?.branchId &&
                    user.branchId !== "none" && (
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">
                                Sucursal asignada
                            </Label>
                            <div className="p-1 h-10 flex items-center px-4 bg-muted/50 border border-border text-foreground rounded-full">
                                {(() => {
                                    const userBranch = branches.find(
                                        (b) => b.id === user!.branchId
                                    );
                                    return userBranch
                                        ? userBranch.name
                                        : "Sucursal no encontrada";
                                })()}
                            </div>
                        </div>
                    )}

                {/* El campo phone solo se muestra si no es cliente manual, 
                   ya que en manual el teléfono está arriba */}
                {!isManualClient && (
                    <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Teléfono de contacto</FormLabel>
                                <FormControl>
                                    <Input
                                        placeholder="Número de contacto para esta venta"
                                        className="rounded-full"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
            </div>
        </div>
    )
}
