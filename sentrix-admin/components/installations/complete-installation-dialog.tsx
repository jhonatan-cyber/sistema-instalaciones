"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Package,
  Minus,
  Plus,
  CheckCircle,
  
  Truck,
  Camera,
  Upload,
  X,
} from "lucide-react";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { Sale } from "@/lib/types";
import { logger } from "@/lib/server/logger";

interface VehicleProduct {
  id: string;
  productId: string;
  vehicleId: string;
  stock: number;
  product: {
    id: string;
    name: string;
    code: string;
    price: number;
  };
}

interface SelectedProduct {
  productId: string;
  name: string;
  code: string;
  availableQuantity: number;
  selectedQuantity: number;
}

interface CompleteInstallationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  installation: (Partial<Sale> & { installationId?: string | null }) | null;
  onComplete: (data: {
    products: SelectedProduct[];
    notes: string;
    warrantyPhoto?: File;
  }) => void;
  isLoading?: boolean;
}

export function CompleteInstallationDialog({
  open,
  onOpenChange,
  installation,
  onComplete,
  isLoading = false,
}: CompleteInstallationDialogProps) {
  const [vehicleProducts, setVehicleProducts] = useState<VehicleProduct[]>([]);
  const [productQuantities, setProductQuantities] = useState<{
    [productId: string]: number;
  }>({});
  const [notes, setNotes] = useState("");
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [warrantyPhoto, setWarrantyPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const [notesEnabled, setNotesEnabled] = useState(false);

  // Detectar si es dispositivo móvil
  const isMobile = () => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  };

  // Cargar productos del vehículo cuando se abre el modal
  useEffect(() => {
    if (
      open &&
      installation &&
      (installation.installationId || installation.id)
    ) {
      loadVehicleProducts();
    }
  }, [open, installation?.installationId, installation?.id]);

  // Resetear cantidades cuando se abre el modal
  useEffect(() => {
    if (open) {
      setProductQuantities({});
      setNotes("");
      setWarrantyPhoto(null);
      setPhotoPreview(null);
      setNotesEnabled(!isMobile()); // En desktop habilitar inmediatamente, en móvil no
      
      // Evitar focus automático en móvil
      if (isMobile()) {
        // En móvil, prevenir cualquier focus automático
        setTimeout(() => {
          // Quitar focus de cualquier elemento activo
          if (document.activeElement && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        }, 100);
      }
    }
  }, [open]);

  // Habilitar edición de notas en móvil
  const enableNotesEditing = () => {
    setNotesEnabled(true);
    setTimeout(() => {
      if (notesRef.current) {
        notesRef.current.focus();
      }
    }, 100);
  };

  // Prevenir focus automático en el textarea en móvil
  const handleTextareaFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    if (isMobile() && !notesEnabled) {
      e.target.blur();
    }
  };

  const loadVehicleProducts = async () => {
    if (!installation) return;
    try {
      setIsLoadingProducts(true);
      const products = await apiFetchJson<VehicleProduct[]>(
        `/api/installations/${installation.installationId || installation.id}/vehicle-products`,
      );
      setVehicleProducts(products.filter((p) => p.stock > 0));
    } catch (error) {
      logger.error("Error loading vehicle products:", error);
      toast.error("Error al cargar productos del vehículo");
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleQuantityChange = (
    productId: string,
    quantity: number,
    maxQuantity: number,
  ) => {
    const newQuantity = Math.max(0, Math.min(quantity, maxQuantity));
    setProductQuantities((prev) => ({
      ...prev,
      [productId]: newQuantity,
    }));
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Por favor selecciona un archivo de imagen válido");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("La imagen debe ser menor a 5MB");
        return;
      }

      setWarrantyPhoto(file);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCameraCapture = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const removePhoto = () => {
    setWarrantyPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleComplete = () => {
    // Filtrar solo productos con cantidad > 0
    const selectedProducts = vehicleProducts
      .filter(
        (vehicleProduct) =>
          (productQuantities[vehicleProduct.productId] || 0) > 0,
      )
      .map((vehicleProduct) => ({
        productId: vehicleProduct.productId,
        name: vehicleProduct.product.name,
        code: vehicleProduct.product.code,
        availableQuantity: vehicleProduct.stock,
        selectedQuantity: productQuantities[vehicleProduct.productId] || 0,
      }));

    // Validaciones específicas por tipo de servicio
    const isTechnicalService = installation?.serviceType === "technical_visit";

    if (!isTechnicalService && selectedProducts.length === 0) {
      toast.error("Debe seleccionar al menos un producto");
      return;
    }

    if (isTechnicalService && !notes.trim()) {
      toast.error("Las notas son obligatorias para servicios técnicos");
      return;
    }

    logger.info("Completing installation with:", {
      products: selectedProducts,
      notes: notes.trim(),
      warrantyPhoto: warrantyPhoto
        ? {
            name: warrantyPhoto.name,
            size: warrantyPhoto.size,
            type: warrantyPhoto.type,
          }
        : null,
      serviceType: installation?.serviceType,
    });

    onComplete({
      products: selectedProducts,
      notes: notes.trim(),
      warrantyPhoto: warrantyPhoto || undefined,
    });
  };

  const getTotalProducts = () => {
    return Object.values(productQuantities).reduce(
      (total, quantity) => total + quantity,
      0,
    );
  };

  if (!installation) return null;

  const isDisabled =
    isLoading ||
    (installation?.serviceType !== "technical_visit" &&
      getTotalProducts() === 0) ||
    (installation?.serviceType === "technical_visit" && 
      (!notes.trim() || (isMobile() && !notesEnabled && !notes.trim())));

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={
        installation?.serviceType === "technical_visit"
          ? "Finalizar Servicio Técnico"
          : "Finalizar Instalación"
      }
      description={
        installation?.serviceType === "technical_visit"
          ? `Complete el servicio técnico del vehículo ${installation.vehicle?.placa}`
          : `Seleccione los productos utilizados del vehículo ${installation.vehicle?.placa}`
      }
      icon={<CheckCircle className="h-5 w-5" />}
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      closeOnClickOutside={!isLoading}
      closeOnEscape={!isLoading}
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          disabled: isLoading,
          className: "min-w-[120px] rounded-full w-full sm:w-auto",
          variant: "outline",
        },
        {
          label: isLoading
            ? installation?.serviceType === "technical_visit"
              ? "Finalizando..."
              : "Finalizando..."
            : installation?.serviceType === "technical_visit"
              ? "Finalizar Servicio Técnico"
              : "Finalizar Instalación",
          onClick: handleComplete,
          loading: isLoading,
          disabled: isDisabled,
          className:
            "min-w-[120px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-full w-full sm:w-auto",
        },
      ]}
    >
      <div className="space-y-6">
        {/* Badge del vehículo */}
        <div className="flex justify-center">
          <Badge
            variant="outline"
            className="bg-emerald-50 text-emerald-700 border-emerald-200"
          >
            <Truck className="h-3 w-3 mr-1" />
            {installation.vehicle?.marca} {installation.vehicle?.modelo} -{" "}
            {installation.vehicle?.placa}
          </Badge>
        </div>

        {/* Información de la instalación */}
        <section className="bg-muted/30 p-4 rounded-lg border">
          <h3 className="font-semibold text-sm mb-2">
            Información de la Instalación
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-muted-foreground">Cliente:</span>
              <span className="ml-2 font-medium">
                {installation.clientName}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Dirección:</span>
              <span className="ml-2 font-medium">
                {installation.clientAddress}
              </span>
            </div>
          </div>
        </section>

        {/* Lista de productos del vehículo */}
        <section>
          <h3 className="flex items-center gap-2 font-semibold text-primary mb-4 border-b pb-2">
            <Package className="h-4 w-4" />
            {installation?.serviceType === "technical_visit"
              ? "Productos/Repuestos Utilizados (opcional)"
              : "Productos Disponibles en el Vehículo"}
          </h3>

          {isLoadingProducts ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-2 text-sm text-muted-foreground">
                Cargando productos...
              </span>
            </div>
          ) : vehicleProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center border rounded-lg bg-muted/20">
              <Package className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium text-muted-foreground mb-1">
                Sin productos disponibles
              </p>
              <p className="text-xs text-muted-foreground">
                {installation?.serviceType === "technical_visit"
                  ? "El vehículo no tiene productos en stock. Puede completar el servicio sin productos."
                  : "El vehículo no tiene productos en stock"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {vehicleProducts.map((vehicleProduct) => {
                const currentQuantity =
                  productQuantities[vehicleProduct.productId] || 0;

                return (
                  <div
                    key={vehicleProduct.id}
                    className={`border rounded-lg p-4 transition-all ${
                      currentQuantity > 0
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm truncate">
                          {vehicleProduct.product.name}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Código: {vehicleProduct.product.code}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Disponible: {vehicleProduct.stock} unidades
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() =>
                            handleQuantityChange(
                              vehicleProduct.productId,
                              currentQuantity - 1,
                              vehicleProduct.stock,
                            )
                          }
                          disabled={currentQuantity <= 0}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>

                        <Input
                          type="number"
                          min="0"
                          max={vehicleProduct.stock}
                          value={currentQuantity}
                          onChange={(e) =>
                            handleQuantityChange(
                              vehicleProduct.productId,
                              parseInt(e.target.value) || 0,
                              vehicleProduct.stock,
                            )
                          }
                          className="w-16 h-8 text-center text-sm"
                        />

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() =>
                            handleQuantityChange(
                              vehicleProduct.productId,
                              currentQuantity + 1,
                              vehicleProduct.stock,
                            )
                          }
                          disabled={currentQuantity >= vehicleProduct.stock}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Resumen de productos seleccionados */}
        {getTotalProducts() > 0 && (
          <section className="bg-primary/5 border border-primary/20 rounded-lg p-4">
            <h3 className="font-semibold text-sm mb-3">
              Resumen de Productos Seleccionados
            </h3>
            <div className="space-y-2 mb-3">
              {vehicleProducts
                .filter(
                  (vehicleProduct) =>
                    (productQuantities[vehicleProduct.productId] || 0) > 0,
                )
                .map((vehicleProduct) => {
                  const quantity =
                    productQuantities[vehicleProduct.productId] || 0;
                  return (
                    <div
                      key={vehicleProduct.productId}
                      className="flex justify-between items-center text-sm"
                    >
                      <span>
                        {vehicleProduct.product.name} x{quantity}
                      </span>
                      <span className="font-medium text-muted-foreground">
                        {quantity} unidad{quantity !== 1 ? "es" : ""}
                      </span>
                    </div>
                  );
                })}
            </div>
            <div className="border-t border-primary/20 pt-2">
              <div className="flex justify-between items-center font-semibold">
                <span>Total productos:</span>
                <span className="text-primary">
                  {getTotalProducts()} unidades
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Notas adicionales */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="notes" className="text-sm font-medium">
              {installation?.serviceType === "technical_visit"
                ? "Notas del servicio técnico (obligatorio)"
                : "Notas de la instalación (opcional)"}
            </Label>
            {isMobile() && !notesEnabled && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={enableNotesEditing}
                className="text-xs px-2 py-1 h-auto"
              >
                Agregar notas
              </Button>
            )}
          </div>
          
          {(!isMobile() || notesEnabled) ? (
            <>
              <Textarea
                ref={notesRef}
                id="notes"
                placeholder={
                  installation?.serviceType === "technical_visit"
                    ? "Describa el trabajo realizado, diagnóstico, repuestos utilizados, etc..."
                    : "Observaciones, detalles adicionales, etc..."
                }
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onFocus={handleTextareaFocus}
                className={`mt-2 ${installation?.serviceType === "technical_visit" && !notes.trim() ? "border-red-300 focus:border-red-500" : ""}`}
                rows={3}
                required={installation?.serviceType === "technical_visit"}
                autoFocus={false} // Evitar focus automático
              />
              {installation?.serviceType === "technical_visit" && !notes.trim() && (
                <p className="text-red-500 text-xs mt-1">
                  Las notas son obligatorias para servicios técnicos
                </p>
              )}
            </>
          ) : (
            <div className="mt-2 p-3 border border-dashed border-gray-300 rounded-lg text-center">
              <p className="text-sm text-muted-foreground mb-2">
                {installation?.serviceType === "technical_visit"
                  ? "Toca 'Agregar notas' para describir el servicio técnico"
                  : "Toca 'Agregar notas' para incluir observaciones"}
              </p>
            </div>
          )}
        </section>

        {/* Foto de garantía de instalación */}
        <section>
          <Label className="text-sm font-medium">
            {installation?.serviceType === "technical_visit"
              ? "Foto del Servicio Técnico (opcional)"
              : "Foto de Garantía de Instalación"}
          </Label>
          <p className="text-xs text-muted-foreground mb-3">
            {installation?.serviceType === "technical_visit"
              ? `Sube una foto como evidencia del servicio técnico realizado para ${installation.clientName}`
              : `Sube una foto como evidencia de la instalación completada para ${installation.clientName}`}
          </p>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment" // Use rear camera on mobile
            onChange={handlePhotoChange}
            className="hidden"
          />

          {!photoPreview ? (
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6">
              <div className="text-center">
                <div className="flex justify-center gap-3 mb-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCameraCapture}
                    className="flex items-center gap-2 rounded-full"
                  >
                    <Camera className="h-4 w-4" />
                    <span className="hidden sm:inline">Tomar Foto</span>
                    <span className="sm:hidden">Cámara</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.removeAttribute("capture");
                        fileInputRef.current.click();
                      }
                    }}
                    className="flex items-center gap-2 rounded-full"
                  >
                    <Upload className="h-4 w-4" />
                    <span className="hidden sm:inline">Subir Archivo</span>
                    <span className="sm:hidden">Archivo</span>
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Toma una foto con la cámara o selecciona un archivo
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Máximo 5MB • JPG, PNG, WEBP
                </p>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div className="border rounded-lg p-2 bg-gray-50 dark:bg-gray-800">
                <Image
                  src={photoPreview}
                  alt="Vista previa de garantía"
                  width={800}
                  height={384}
                  unoptimized
                  className="w-full h-48 object-cover rounded"
                />
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={removePhoto}
                className="absolute top-2 right-2 h-8 w-8 p-0 rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
              <div className="mt-2 text-center">
                <p className="text-sm font-medium">
                  Garantía de Instalación - {installation.clientName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {warrantyPhoto?.name} (
                  {((warrantyPhoto?.size || 0) / 1024 / 1024).toFixed(2)} MB)
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </ModalLayout>
  );
}
