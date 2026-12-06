"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExpenseSchema, type ExpenseInput } from "@/modules/expenses/application/validations/expense";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useRef } from "react";
import { Receipt, Loader2, CheckCircle2, AlertCircle, FileText, Trash2 } from "lucide-react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { toast } from "sonner";
import type { Expense, Branch } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { db } from "@/lib/pwa-db";
import { getNetworkManager } from "@/lib/network-manager";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth-context";
import { logger } from "@/lib/server/logger"
import { useExpenseDraft, type ExpenseDraftData } from "@/hooks/use-expense-draft";

function formatTimeAgo(timestamp: number): string {
    const seconds = Math.floor((Date.now() - timestamp) / 1000)
    if (seconds < 60) return "hace un momento"
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `hace ${minutes} min`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `hace ${hours}h`
    return "hace más de 24h"
}

interface ExpenseFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    expense?: Expense | null;
    onSuccess: () => void;
}

const EXPENSE_CATEGORIES = [
    "Servicios",
    "Alquiler",
    "Salarios",
    "Suministros",
    "Mantenimiento",
    "Transporte",
    "Marketing",
    "Tecnología",
    "Otros",
];

export function ExpenseFormDialog({
    open,
    onOpenChange,
    expense,
    onSuccess,
}: ExpenseFormDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [branches, setBranches] = useState<Branch[]>([]);
    const { user } = useAuth();

    const draftHook = useExpenseDraft({
        userId: user?.id,
        isEditing: !!expense,
    })

    // Use ref to access latest draft hook without re-subscribing the effect
    const draftHookRef = useRef(draftHook)
    draftHookRef.current = draftHook
    
    const isAdmin = user?.role?.toLowerCase() === "admin" || user?.role?.toLowerCase() === "administrador";
    const userBranchId = user?.branchId || "";

    const form = useForm<ExpenseInput>({
        resolver: zodResolver(ExpenseSchema),
        defaultValues: {
            date: format(new Date(), "yyyy-MM-dd"),
            time: format(new Date(), "HH:mm"),
            description: "",
            amount: 0,
            category: "",
            responsibleUserId: user?.id || "",
            branchId: isAdmin ? "" : userBranchId,
            notes: "",
        },
    });

    // Check for draft when dialog opens for a new expense
    useEffect(() => {
        if (open && !expense) {
            draftHook.loadDraft()
        }
    }, [open, expense])

    // Auto-save form state while dialog is open (debounced)
    useEffect(() => {
        if (!open || !!expense) return
        const subscription = form.watch((value) => {
            draftHookRef.current.saveDraft(value as ExpenseDraftData)
        })
        return () => subscription.unsubscribe()
    }, [open, expense, form])

    // Restore draft when user clicks "Restaurar"
    useEffect(() => {
        if (draftHook._restoreSignal <= 0 || !draftHook.draft) return
        const d = draftHook.draft
        form.reset(d.data)
        toast.success("Borrador restaurado", {
            description: d.label
                ? `Gasto: ${d.label}`
                : "Se recuperó el borrador previo",
        })
    }, [draftHook._restoreSignal])

    useEffect(() => {
        if (open) {
            fetchBranches();
        }
    }, [open]);

    async function fetchBranches() {
        try {
            const data = await apiFetchJson<Branch[]>("/api/branches");
            setBranches(Array.isArray(data) ? data.filter(b => b.active) : []);
        } catch (error) {
            logger.error("Error al cargar sucursales:", error);
        }
    }

    useEffect(() => {
        if (!open) return;

        if (expense) {
            // Extract YYYY-MM-DD and HH:mm in Bolivia local time (UTC-4)
            // to avoid the 1-day UTC→local shift and locale-specific formatting.
            const dt = new Date(expense.date)
            const expenseDateBolivia = new Intl.DateTimeFormat("sv-SE", {
                timeZone: "America/La_Paz",
                year: "numeric", month: "2-digit", day: "2-digit",
            }).format(dt)
            const expenseTimeBolivia = new Intl.DateTimeFormat("en-GB", {
                timeZone: "America/La_Paz",
                hour: "2-digit", minute: "2-digit", hour12: false,
            }).format(dt)
            form.reset({
                date: expenseDateBolivia,
                time: expenseTimeBolivia,
                description: expense.description,
                amount: expense.amount,
                category: expense.category,
                responsibleUserId: expense.responsibleUserId,
                branchId: expense.branchId || (isAdmin ? "" : userBranchId),
                notes: expense.notes || "",
            });
            return;
        }

        form.reset({
            date: format(new Date(), "yyyy-MM-dd"),
            time: format(new Date(), "HH:mm"),
            description: "",
            amount: 0,
            category: "",
            responsibleUserId: user?.id || "",
            branchId: isAdmin ? "" : userBranchId,
            notes: "",
        });
    }, [expense?.id, open, user?.id, isAdmin, userBranchId]);

    async function onSubmit(data: ExpenseInput) {
        try {
            setIsSubmitting(true);

            // Combinar fecha y hora (sin toISOString para no desplazar el día por zona horaria)
            const submitData = {
                ...data,
                date: `${data.date}T${data.time || "00:00"}:00`,
                responsibleUserId: user?.id || data.responsibleUserId,
                branchId: isAdmin ? data.branchId : userBranchId,
            };

            const url = expense ? `/api/expenses/${expense.id}` : "/api/expenses";
            const method = expense ? "PUT" : "POST";

            try {
                const result = await apiFetchJson<{ cashRecordUpdated?: boolean }>(url, {
                    method,
                    body: JSON.stringify(submitData),
                });

                const cashMessage = result.cashRecordUpdated
                    ? " y registrado en caja"
                    : " (sin caja abierta en esta sucursal)";

                toast.success(
                    expense
                        ? "Gasto actualizado exitosamente"
                        : "Gasto creado exitosamente",
                    {
                        description: data.description + cashMessage,
                        icon: <CheckCircle2 className="h-5 w-5" />,
                    }
                );

                onSuccess();
                onOpenChange(false);
                form.reset();
                // Clear draft after successful submission
                if (!expense) draftHook.clearDraft()
            } catch (fetchError) {
                // Network failure → queue offline
                const isNetworkError =
                    fetchError instanceof Error &&
                    (fetchError.message.includes("Failed to fetch") ||
                     fetchError.message.includes("NetworkError") ||
                     fetchError.message.includes("timeout") ||
                     fetchError.message.includes("abort") ||
                     fetchError.message.includes("Tiempo de espera"));

                if (isNetworkError && !getNetworkManager().getStatus().isOnline) {
                    const offlineId = `expense-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
                    await db.syncQueue.put({
                        id: offlineId,
                        type: "expense",
                        data: { ...submitData, _offlineEndpoint: url, _offlineMethod: method },
                        timestamp: Date.now(),
                        retries: 0,
                        maxRetries: 3,
                    });
                    toast.info("Sin conexión — el gasto se sincronizará cuando vuelva la red", {
                        duration: 5000,
                    });
                    onSuccess();
                    onOpenChange(false);
                    form.reset();
                    if (!expense) draftHook.clearDraft()
                } else {
                    throw fetchError;
                }
            }
        } catch (error) {
            toast.error("Error al guardar gasto", {
                description: error instanceof Error ? error.message : "Error desconocido",
                icon: <AlertCircle className="h-5 w-5" />,
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    const isEditMode = Boolean(expense);
    const formId = "expense-dialog-form";

    return (
        <ModalLayout
            open={open}
            onOpenChange={onOpenChange}
            title={isEditMode ? "Editar Gasto" : "Nuevo Gasto"}
            description={
                isEditMode
                    ? "Modifica la información del gasto"
                    : "Completa el formulario para registrar un nuevo gasto"
            }
            icon={<Receipt className="h-5 w-5" />}
            maxWidth="2xl"
            headerColor="danger"
            formId={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            onCancel={() => onOpenChange(false)}
            submitLabel={isEditMode ? "Actualizar" : "Crear"}
            cancelLabel="Cancelar"
            isSubmitting={isSubmitting}
            actions={[
                {
                    label: "Cancelar",
                    onClick: () => { if (!expense) draftHook.discardDraft(); onOpenChange(false) },
                    variant: "outline",
                    disabled: isSubmitting,
                    className: "min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first",
                },
                {
                    label: isEditMode ? "Actualizar" : "Crear",
                    onClick: form.handleSubmit(onSubmit),
                    disabled: isSubmitting,
                    loading: isSubmitting,
                    type: "submit",
                    form: formId,
                    className: "min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto",
                },
            ]}
        >
            <Form {...form}>
                <form
                    id={formId}
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                >
                    <div className="space-y-4">
                        {/* Draft restoration banner */}
                        {draftHook.hasDraft && draftHook.draft && !expense && (
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                                        Borrador encontrado
                                    </p>
                                    <p className="text-xs text-amber-600 dark:text-amber-400">
                                        {draftHook.draft.label || "Gasto anterior"}{" · Guardado hace "}
                                        {formatTimeAgo(draftHook.draft.savedAt)}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => draftHook.discardDraft()}
                                        className="rounded-full text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50"
                                    >
                                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                                        Descartar
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => draftHook.restoreDraft()}
                                        className="rounded-full bg-amber-600 hover:bg-amber-700 text-white"
                                    >
                                        <FileText className="h-3.5 w-3.5 mr-1" />
                                        Restaurar
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Campos principales en grid de 3 columnas */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <FormField
                                control={form.control}
                                name="date"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Fecha *</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="date"
                                                className="rounded-full h-9"
                                                {...field}
                                                value={
                                                    field.value instanceof Date
                                                        ? format(field.value, "yyyy-MM-dd")
                                                        : field.value
                                                }
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="time"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Hora *</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="time"
                                                className="rounded-full h-9"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Monto *</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="0.00"
                                                className="rounded-full h-9"
                                                onFocus={(e) => {
                                                    if (!isEditMode && (field.value === 0 || field.value == null || String(field.value) === "")) {
                                                        e.target.select();
                                                    }
                                                }}
                                                value={!field.value || Number(field.value) === 0 ? "" : field.value}
                                                onChange={(event) => {
                                                    const nextValue = event.target.value;
                                                    field.onChange(nextValue === "" ? "" : Number(nextValue));
                                                }}
                                                onBlur={field.onBlur}
                                                name={field.name}
                                                ref={field.ref}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Categoría *</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                            value={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger className="rounded-full h-9 w-full">
                                                    <SelectValue placeholder="Categoría" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {EXPENSE_CATEGORIES.map((category) => (
                                                    <SelectItem key={category} value={category}>
                                                        {category}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {/* Sucursal - Solo visible para administradores */}
                            {isAdmin ? (
                                <FormField
                                    control={form.control}
                                    name="branchId"
                                    render={({ field }) => (
                                        <FormItem className="sm:col-span-3">
                                            <FormLabel className="text-xs">Sucursal *</FormLabel>
                                            <Select
                                                onValueChange={field.onChange}
                                                defaultValue={field.value}
                                                value={field.value}
                                            >
                                                <FormControl>
                                                    <SelectTrigger className="rounded-full h-9 w-full">
                                                        <SelectValue placeholder="Seleccionar sucursal" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {branches.map((branch) => (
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
                                <div className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-lg flex items-center h-9 sm:col-span-3">
                                    <strong className="mr-2">Sucursal:</strong> {branches.find(b => b.id === userBranchId)?.name || "Sucursal predeterminada"}
                                </div>
                            )}
                        </div>

                        {/* Descripción - Full width */}
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Descripción *</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Describe detalladamente el gasto..."
                                            className="resize-none rounded-lg"
                                            rows={3}
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Notas - Full width */}
                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notas</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Notas adicionales (opcional)"
                                            className="resize-none rounded-lg"
                                            rows={2}
                                            {...field}
                                            value={field.value ?? ""}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                </form>
            </Form>
        </ModalLayout>
    );
}
