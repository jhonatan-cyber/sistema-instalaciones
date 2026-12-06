"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CashRecordSchema, type CashRecordInput } from "@/modules/cash/application/validations/cash-record";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Wallet, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { toast } from "sonner";
import type { Branch, CashRecord } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useAuth } from "@/lib/auth-context";

interface CashRecordFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    record?: CashRecord | null;
    onSuccess: () => void;
    openCashBoxes?: number;
    cashRecords?: CashRecord[];
}

export function CashRecordFormDialog({
    open,
    onOpenChange,
    record,
    onSuccess,
    openCashBoxes = 0,
    cashRecords = [],
}: CashRecordFormDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [currentDateTime, setCurrentDateTime] = useState(new Date());
    const { user } = useAuth();

    useEffect(() => {
        // Actualizar la fecha inmediatamente y luego cada 1 segundo para asegurar precisión
        setCurrentDateTime(new Date());
        const timer = setInterval(() => {
            setCurrentDateTime(new Date());
        }, 1000); // Actualizar cada segundo para mayor precisión

        return () => clearInterval(timer);
    }, []);

    const form = useForm<CashRecordInput>({
        resolver: zodResolver(CashRecordSchema),
        defaultValues: {
            date: format(currentDateTime, "yyyy-MM-dd"),
            openingBalance: 0,
            cashIncome: 0,
            cashExpenses: 0,
            closingBalance: 0,
            notes: "",
            userId: user?.id || "",
            branchId: "",
        },
    });

    // Obtener sucursales que no tienen caja abierta (usar status)
    const getAvailableBranches = () => {
        if (!branches || branches.length === 0) return [];

        // Obtener IDs de sucursales con caja abierta (status === "open")
        const branchesWithOpenCash = cashRecords
            .filter(record => record.status === "open" && record.branchId)
            .map(record => record.branchId);

        // Filtrar sucursales que no tienen caja abierta
        return branches.filter(branch => !branchesWithOpenCash.includes(branch.id));
    };

    const availableBranches = getAvailableBranches();

    // Cargar sucursales
    useEffect(() => {
        async function fetchBranches() {
            try {
                const data = await apiFetchJson<Branch[]>("/api/branches");
                setBranches(Array.isArray(data) ? data : []);
            } catch (error) {
              // Error handled silently - keep existing branches
            }
        }
        fetchBranches();
    }, []);

    // Resetear formulario al abrir/cerrar o cambiar registro
    useEffect(() => {
        if (record) {
            form.reset({
                date: record.date, // already "YYYY-MM-DD" from the repository — no conversion needed
                openingBalance: record.openingBalance,
                cashIncome: 0,
                cashExpenses: 0,
                closingBalance: record.openingBalance,
                notes: record.notes || "",
                userId: record.userId,
                branchId: record.branchId || "",
            });
        } else {
            form.reset({
                date: format(new Date(), "yyyy-MM-dd"),
                openingBalance: 0,
                cashIncome: 0,
                cashExpenses: 0,
                closingBalance: 0,
                notes: "",
                userId: user?.id || "",
                branchId: "",
            });
        }
    }, [record, form, user, open]);

    async function onSubmit(data: CashRecordInput) {
        try {
            setIsSubmitting(true);

            // Validar que tengamos userId
            let currentUserId = user?.id || data.userId;

            // Si no hay userId, intentar obtener del localStorage
            if (!currentUserId && typeof window !== "undefined") {
                try {
                    const storedUser = JSON.parse(localStorage.getItem("currentUser") || "{}");
                    currentUserId = storedUser.id;
                } catch (error) {
                }
            }

            // Si el userId no existe en la BD, usar el primer usuario disponible
            // Fix: Usar el ID real de Jhonatan si se detecta el ID antiguo o problemático
            const problematicIds = ["03f55ee8-2d59-425b-965f-e98598f3e285", "38857a1e-ea1e-4111-9a7e-10fe77eba085"];
            if (currentUserId && problematicIds.includes(currentUserId)) {
                currentUserId = "eb1a4127-a188-40f1-85fd-1445ffa89bfb";
            }

            if (!currentUserId) {
                toast.error("Error de autenticación", {
                    description: "No se encontró el usuario actual",
                    icon: <AlertCircle className="h-5 w-5" />,
                });
                return;
            }

            // Validar que openingBalance no sea undefined o null
            if (data.openingBalance === undefined || data.openingBalance === null || isNaN(data.openingBalance)) {
                toast.error("Error de validación", {
                    description: "El saldo inicial es requerido",
                    icon: <AlertCircle className="h-5 w-5" />,
                });
                return;
            }

            const submitData = {
                date: format(currentDateTime, "yyyy-MM-dd"), // Usar la fecha y hora actual mostrada en pantalla
                openingBalance: parseFloat(data.openingBalance.toString()),
                cashIncome: 0,
                cashExpenses: 0,
                closingBalance: parseFloat(data.openingBalance.toString()),
                notes: data.notes || null,
                userId: currentUserId,
                status: record ? record.status : "open",

                ...(data.branchId && { branchId: data.branchId }),
            };

            const url = record ? `/api/cash-records/${record.id}` : "/api/cash-records";
            const method = record ? "PUT" : "POST";

            await apiFetchJson(url, {
                method,
                body: JSON.stringify(submitData),
            });

            // No mostrar toast aquí, la página padre se encarga
            onSuccess();
            onOpenChange(false);
        } catch (error) {
            toast.error("Error al guardar registro", {
                description: (error as Error).message || "Error desconocido",
                icon: <AlertCircle className="h-5 w-5" />,
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    const isEditMode = Boolean(record);

    return (
        <ModalLayout
            open={open}
            onOpenChange={onOpenChange}
            title={isEditMode ? "Editar Apertura de Caja" : "Nueva Apertura de Caja"}
            description={
                isEditMode
                    ? "Modifica la información del registro"
                    : "Registra la apertura de caja del día"
            }
            icon={<Wallet className="h-5 w-5" />}
            maxWidth="4xl"
            headerColor="primary"
            formId="cash-record-form"
            onSubmit={form.handleSubmit(onSubmit)}
            onCancel={() => onOpenChange(false)}
            submitLabel={isEditMode ? "Actualizar" : "Registrar"}
            cancelLabel="Cerrar"
            isSubmitting={isSubmitting}
            actions={[
                {
                    label: "Cerrar",
                    onClick: () => onOpenChange(false),
                    variant: "outline",
                    disabled: isSubmitting,
                    className: "min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first",
                },
                {
                    label: isEditMode ? "Actualizar" : "Registrar",
                    onClick: form.handleSubmit(onSubmit),
                    disabled: isSubmitting,
                    loading: isSubmitting,
                    type: "submit",
                    form: "cash-record-form",
                    className: "min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto",
                },
            ]}
        >
            <Form {...form}>
                <form
                    id="cash-record-form"
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Fecha y Hora (Solo Lectura) */}
                        <FormField
                            control={form.control}
                            name="date"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Fecha y Hora</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            type="text"
                                            readOnly
                                            value={format(currentDateTime, "dd/MM/yyyy HH:mm", { locale: es })}
                                            className="bg-muted/50 cursor-not-allowed rounded-full"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Usuario Responsable (Solo Lectura) */}
                        <div className="space-y-2">
                            <FormLabel>Responsable</FormLabel>
                            <Input
                                value={user ? `${user.firstName} ${user.lastName}` : "Cargando usuario..."}
                                readOnly
                                className="bg-muted/50 cursor-not-allowed rounded-full"
                                disabled={!user}
                            />
                        </div>
                    </div>

                    {/* Sucursal y Saldo Inicial en una línea */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Sucursal */}
                        <FormField
                            control={form.control}
                            name="branchId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Sucursal *</FormLabel>
                                    <Select
                                        onValueChange={(value) => field.onChange(value)}
                                        value={field.value}
                                    >
                                        <FormControl>
                                            <SelectTrigger className="rounded-full w-full">
                                                <SelectValue placeholder="Selecciona una sucursal *" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {availableBranches.map((branch) => (
                                                <SelectItem key={branch.id} value={branch.id}>
                                                    {branch.name}
                                                </SelectItem>
                                            ))}
                                            {availableBranches.length === 0 && (
                                                <SelectItem value="no-available" disabled>
                                                    No hay sucursales disponibles
                                                </SelectItem>
                                            )}
                                        </SelectContent>
                                    </Select>
                                    {availableBranches.length === 0 && branches.length > 0 && (
                                        <p className="text-xs text-amber-600 mt-1">
                                            Todas las sucursales ya tienen una caja abierta hoy
                                        </p>
                                    )}
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Saldo Inicial */}
                        <FormField
                            control={form.control}
                            name="openingBalance"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Saldo Inicial *</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            placeholder="0.00"
                                            className="rounded-full w-full"
                                            value={field.value || ""}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                field.onChange(value === "" ? 0 : parseFloat(value));
                                            }}
                                            onBlur={field.onBlur}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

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
                                        rows={3}
                                        {...field}
                                        value={field.value ?? ""}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </form>
            </Form>
        </ModalLayout>
    );
}
