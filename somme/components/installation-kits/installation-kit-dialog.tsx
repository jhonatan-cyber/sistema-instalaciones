"use client";

import { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { InstallationKitSchema, InstallationKitInput } from "@/modules/installation-kits/application/validations/installation-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  Plus,
  X,
  Package,
  Wrench,
  Shield,
  Info,
  CheckCircle,
  AlertCircle,
  Search,
  Check,
  ChevronsUpDown,
  DollarSign,
} from "lucide-react";

import { toast } from "sonner";
import {
  useCreateInstallationKit,
  useUpdateInstallationKit,
} from "@/hooks/use-installation-kits";
import { useProducts } from "@/hooks/use-products-query";
import { formatCurrency } from "@/lib/format-utils";
import { cn } from "@/lib/utils";
import { Product } from "@/lib/types";
import { useDebounce } from "@/hooks/use-debounce";
import { logger } from "@/lib/server/logger";

interface InstallationKitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kit?: Partial<InstallationKitInput>;
  onSuccess?: () => void;
}

export function InstallationKitDialog({
  open,
  onOpenChange,
  kit,
  onSuccess,
}: InstallationKitDialogProps) {
  // Estado para productos y búsqueda
  const [productSearch, setProductSearch] = useState("");
  const debouncedSearch = useDebounce(productSearch, 500);
  const [popoverOpen, setPopoverOpen] = useState<Record<number, boolean>>({});

  // Función de normalización
  const normalizeComponents = (
    comps: unknown[],
  ): { name: string; quantity: number; productId?: string }[] => {
    if (!comps || !Array.isArray(comps)) return [{ name: "", quantity: 1 }];
    return comps.map((c) => {
      if (typeof c === "string") return { name: c, quantity: 1 };
      if (typeof c === "object" && c !== null) {
        const comp = c as { name?: string; quantity?: number; productId?: string };
        return {
          name: comp.name || "",
          quantity: comp.quantity || 1,
          productId: comp.productId || undefined,
        };
      }
      return { name: "", quantity: 1 };
    });
  };

  const [components, setComponents] = useState<
    { name: string; quantity: number; productId?: string }[]
  >(normalizeComponents(kit?.components || []));
  const [features, setFeatures] = useState<string[]>(kit?.features || []);

  // Fetch de productos (usando branchId: "all" para mayor claridad en el hook)
  const { data: productsData, isLoading: isLoadingProducts } = useProducts({
    search: debouncedSearch,
    limit: 50,
    branchId: "all",
  });
  const products = productsData?.data || [];

  const createKitMutation = useCreateInstallationKit();
  const updateKitMutation = useUpdateInstallationKit();

  const isPending = createKitMutation.isPending || updateKitMutation.isPending;

  const form = useForm<InstallationKitInput>({
    resolver: zodResolver(InstallationKitSchema),
    defaultValues: {
      id: kit?.id,
      name: kit?.name || "",
      description: kit?.description || "",
      price: kit?.price || 0,
      components: normalizeComponents(kit?.components || []),
      features: kit?.features || [],
      warranty: kit?.warranty || "1",
      installationIncluded: kit?.installationIncluded ?? true,
      status: "active",
    },
    mode: "onChange",
  });

  const {
    watch,
    formState: { errors, isValid, isDirty },
  } = form;
  const watchedValues = watch();

  // Calcular estadísticas
  const stats = {
    totalComponents: components.filter((c) => c.name.trim() !== "").length,
    totalFeatures: features.filter((f) => f.trim() !== "").length,
    totalItems: components.reduce(
      (sum, c) => sum + (Number(c.quantity) || 0),
      0,
    ),
  };

  const addComponent = () => {
    const newComponents = [...components, { name: "", quantity: 1 }];
    setComponents(newComponents);
    form.setValue("components", newComponents, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const removeComponent = (index: number) => {
    if (components.length > 1) {
      const newComponents = components.filter((_, i) => i !== index);
      setComponents(newComponents);
      form.setValue("components", newComponents, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  };

  const updateComponent = (
    index: number,
    updates: Partial<{ name: string; quantity: number; productId?: string }>,
  ) => {
    const newComponents = [...components];
    const currentItem = newComponents[index];

    // Asegurar que el ítem base sea un objeto antes de actualizar
    const baseItem =
      typeof currentItem === "string"
        ? { name: currentItem, quantity: 1 }
        : { ...currentItem };

    newComponents[index] = { ...baseItem, ...updates };

    // Si se actualizó el nombre manualmente, limpiar el productId si no viene en el update
    if (updates.name && updates.productId === undefined) {
      newComponents[index].productId = undefined;
    }

    setComponents(newComponents);
    form.setValue("components", newComponents, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const addFeature = () => {
    const newFeatures = [...features, ""];
    setFeatures(newFeatures);
    form.setValue("features", newFeatures, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const removeFeature = (index: number) => {
    const newFeatures = features.filter((_, i) => i !== index);
    setFeatures(newFeatures);
    form.setValue("features", newFeatures, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const updateFeature = (index: number, value: string) => {
    const newFeatures = [...features];
    newFeatures[index] = value;
    setFeatures(newFeatures);
    form.setValue("features", newFeatures, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleProductSelect = (index: number, product: Product) => {
    updateComponent(index, {
      name: product.name,
      productId: product.id,
    });
    setPopoverOpen((prev) => ({ ...prev, [index]: false }));
  };

  const onSubmit = async (data: InstallationKitInput) => {
    try {
      const filteredData: InstallationKitInput = {
        ...data,
        status: "active", // Forzar activo
        components: data.components.filter((c) => c.name.trim() !== ""),
        features: data.features?.filter((f) => f.trim() !== "") || [],
      };

if (kit?.id) {
        await updateKitMutation.mutateAsync({
          id: kit.id,
          data: filteredData,
        });
        toast.success("Kit de instalación actualizado correctamente");
      } else {
        await createKitMutation.mutateAsync(filteredData);
        toast.success("Kit de instalación creado correctamente");
      }

      onSuccess?.();
      onOpenChange(false);
      form.reset();
    } catch (error) {
      logger.error("Error saving kit:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al guardar el kit de instalación",
      );
    }
  };

  useEffect(() => {
    if (kit) {
      const normalized = normalizeComponents(kit.components || []);
      form.reset({
        ...kit,
        components: normalized,
        features: kit.features || [],
        status: "active",
      });
      setComponents(normalized);
      setFeatures(kit.features || []);
    } else {
      form.reset({
        name: "",
        description: "",
        price: 0,
        components: [{ name: "", quantity: 1 }],
        features: [],
        warranty: "1",
        installationIncluded: true,
        status: "active",
      });
      setComponents([{ name: "", quantity: 1 }]);
      setFeatures([]);
    }
  }, [kit, form]);

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={kit?.id ? "Editar Kit de Instalación" : "Nuevo Kit de Instalación"}
      description="Configura los componentes y el precio promocional del kit"
      icon={<Package className="h-6 w-6 text-primary" />}
      maxWidth="5xl"
      height="xl"
      scrollable={true}
      maxScrollHeight="95vh"
      headerStyle="default"
      headerColor="primary"
      footerStyle="centered"
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          className: "rounded-full",
          disabled: isPending,
        },
        {
          label: kit?.id ? "Actualizar Kit" : "Crear Kit",
          onClick: () => form.handleSubmit(onSubmit)(),
          type: "submit",
          disabled: !isValid || isPending,
          loading: isPending,
          className: "rounded-full",
        },
      ]}
      formId="installation-kit-form"
    >
      <div className="flex flex-col xl:flex-row gap-6">
        {/* Formulario */}
        <div className="w-full xl:w-3/5 overflow-y-auto pb-10">
          <Form {...form}>
            <form
              id="installation-kit-form"
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6"
            >
              {/* Información Básica */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre del Kit</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ej: KIT DAHUA - 4 CÁMARAS"
                            {...field}
                            className="rounded-lg h-11"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Precio (Bs)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0.00"
                            step="0.01"
                            {...field}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) =>
                              field.onChange(parseFloat(e.target.value) || 0)
                            }
                            className="rounded-lg h-11 font-semibold"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="warranty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Garantía (años)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            {...field}
                            className="rounded-lg h-11 w-24"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="installationIncluded"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel>Instalación Incluida</FormLabel>
                          <FormDescription className="text-xs">
                            Mano de obra profesional
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Componentes */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold">Componentes del Kit</h3>
                  <Badge variant="secondary">{stats.totalItems} ítems</Badge>
                </div>
                <div className="space-y-2">
                  {components.map((component, index) => (
                    <div
                      key={index}
                      className="flex gap-3 items-end bg-muted/30 p-3 rounded-lg border group relative"
                    >
                      {/* Producto */}
                      <div className="flex-1 min-w-0">
                        <Popover
                          open={popoverOpen[index]}
                          onOpenChange={(val) => {
                            setPopoverOpen((prev) => ({
                              ...prev,
                              [index]: val,
                            }));
                            if (val) setProductSearch(component.name || "");
                          }}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              type="button"
                              className={cn(
                                "w-full justify-between h-10 text-left",
                                !component.name && "text-muted-foreground",
                                component.productId && "border-green-500",
                              )}
                            >
                              <span className="truncate">
                                {component.name || "Seleccionar producto..."}
                              </span>
                              <ChevronsUpDown className="h-4 w-4 shrink-0" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent
                            className="w-[calc(100vw-2rem)] md:w-[400px] p-0"
                            align="start"
                          >
                            <Command shouldFilter={false} className="rounded-lg">
                              <div className="flex items-center border-b px-3">
                                <Search className="h-4 w-4 mr-2" />
                                <CommandInput
                                  placeholder="Buscar producto..."
                                  value={productSearch}
                                  onValueChange={(val) => {
                                    setProductSearch(val);
                                    updateComponent(index, { name: val });
                                  }}
                                  className="border-0 focus:ring-0"
                                />
                              </div>
                              <CommandList className="max-h-[300px]">
                                {isLoadingProducts && (
                                  <div className="p-4 text-center text-sm text-muted-foreground">
                                    Cargando...
                                  </div>
                                )}
                                {!isLoadingProducts && products.length === 0 && (
                                  <div className="p-4 text-center text-sm text-muted-foreground">
                                    No se encontraron productos
                                  </div>
                                )}
                                {products.map((p: Product) => (
                                  <CommandItem
                                    key={p.id}
                                    value={p.name}
                                    onSelect={() =>
                                      handleProductSelect(index, p)
                                    }
                                    className="flex items-center gap-3 p-2"
                                  >
                                    <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-xs font-semibold">
                                      {p.stock}
                                    </div>
                                    <div className="flex-1">
                                      <p className="font-medium text-sm">{p.name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {p.code} • Bs {p.salePrice}
                                      </p>
                                    </div>
                                    <Check
                                      className={cn(
                                        "h-4 w-4",
                                        component.productId === p.id
                                          ? "opacity-100 text-green-500"
                                          : "opacity-0",
                                      )}
                                    />
                                  </CommandItem>
                                ))}
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>

                      {/* Cantidad */}
                      <div className="w-20">
                        <Input
                          type="number"
                          min={1}
                          value={component.quantity}
                          onChange={(e) =>
                            updateComponent(index, {
                              quantity: parseInt(e.target.value) || 1,
                            })
                          }
                          className="h-10 text-center"
                        />
                      </div>

                      {/* Eliminar */}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeComponent(index)}
                        className="h-10 w-10 shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}

                  {/* Botón agregar */}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addComponent}
                    className="w-full justify-center gap-2 h-11"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar Componente
                  </Button>
                </div>
              </div>

              {/* Características adicionales */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Beneficios Extra</h3>
                <div className="space-y-2">
                  {features.map((feature, index) => (
                    <Input
                      key={index}
                      placeholder="Ej: Acceso remoto desde móvil"
                      value={feature}
                      onChange={(e) => updateFeature(index, e.target.value)}
                      className="rounded-lg h-10"
                    />
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addFeature}
                    className="w-full justify-center gap-2 h-10"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar Beneficio
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        </div>

        {/* Previsualización - 40% */}
        <div className="w-full xl:w-2/5 xl:pl-0 xl:border-l border-border">
          <div className="sticky top-0 space-y-4">
            {/* Mini preview del kit */}
            <div className="bg-muted/30 rounded-xl p-4">
              <h4 className="text-sm font-semibold mb-3">Vista Previa</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nombre:</span>
                  <span className="font-medium truncate max-w-[150px]">
                    {watchedValues.name || "Sin nombre"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Precio:</span>
                  <span className="font-bold text-primary">
                    Bs {watchedValues.price || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Componentes:</span>
                  <span>{stats.totalItems} ítems</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Garantía:</span>
                  <span>{watchedValues.warranty} años</span>
                </div>
              </div>
            </div>

            {stats.totalItems > 0 && (
              <div className="bg-muted/30 rounded-xl p-4">
                <h4 className="text-xs font-semibold mb-2">Componentes</h4>
                <div className="space-y-1 max-h-[150px] overflow-y-auto">
                  {components
                    .filter((c) => c.name)
                    .map((c, i) => (
                      <div key={i} className="flex justify-between text-xs">
                        <span className="truncate">{c.name}</span>
                        <span className="font-medium">x{c.quantity}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Beneficios */}
            {features.filter(f => f.trim()).length > 0 && (
              <div className="bg-muted/30 rounded-xl p-4">
                <h4 className="text-xs font-semibold mb-2">Beneficios</h4>
                <div className="space-y-1">
                  {features.filter(f => f.trim()).map((f, i) => (
                    <div key={i} className="text-xs flex items-start gap-1">
                      <span className="text-primary">•</span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Instalación incluida */}
            {watchedValues.installationIncluded && (
              <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-xl p-3 text-xs text-green-800 dark:text-green-200">
                + Instalación profesional incluida
              </div>
            )}

            {!isValid && (
              <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-sm text-amber-800 dark:text-amber-200">
                Agrega un nombre y al menos un componente
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}
