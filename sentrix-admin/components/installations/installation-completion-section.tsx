"use client";

import Image from "next/image";
import {
  Calendar,
  Camera,
  CheckCircle,
  Clock,
  MessageSquare,
  Package,
  User,
} from "lucide-react";
import type { Sale } from "@/lib/types";
import { logger } from "@/lib/server/logger";
import { isInstallationTerminal } from "./installation-status";

type UsedProductView = {
  productId: string;
  name?: string;
  quantity: number;
  code?: string;
};

interface InstallationCompletionSectionProps {
  sale: Sale;
}

function getInstallationPhotoUrls(sale: Sale): string[] {
  const visitPhotos =
    sale.serviceType === "technical_visit"
      ? [
          ...(sale.completionNotes?.matchAll(
            /\/api\/uploads\/files\/warranties\/[a-zA-Z0-9._-]+/g,
          ) ?? []),
        ].map(([url]) => url)
      : [];

  return [
    ...new Set(
      [sale.warrantyPhotoUrl, ...visitPhotos].filter((url): url is string =>
        Boolean(url),
      ),
    ),
  ];
}

export function InstallationCompletionSection({
  sale,
}: InstallationCompletionSectionProps) {
  if (!isInstallationTerminal(sale.installationStatus)) return null;

  const usedProducts = Array.isArray(sale.usedProducts)
    ? (sale.usedProducts as UsedProductView[])
    : [];
  const photoUrls = getInstallationPhotoUrls(sale);

  logger.info("Rendering products section - sale.usedProducts", {
    usedProducts: sale.usedProducts,
  });
  logger.info("Rendering products section - Array.isArray(sale.usedProducts)", {
    isArray: Array.isArray(sale.usedProducts),
  });
  logger.info("Rendering products section - sale.usedProducts?.length", {
    length: sale.usedProducts?.length,
  });
  if (usedProducts.length === 0) {
    logger.info("Not showing products section - conditions not met");
  } else {
    logger.info("Showing products section", {
      productCount: usedProducts.length,
    });
  }

  return (
    <section className="space-y-3 sm:space-y-4">
      <h3 className="flex items-center gap-2 font-semibold text-emerald-600 border-b pb-2 text-sm sm:text-base">
        <CheckCircle className="h-4 w-4" />
        {sale.serviceType === "technical_visit"
          ? "Servicio Técnico Completado"
          : "Instalación Completada"}
      </h3>
      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
              <User className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                Iniciado por:
              </span>
              <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                {sale.startedBy
                  ? `${sale.startedBy.firstName} ${sale.startedBy.lastName}`
                  : "Usuario no disponible"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
              <Clock className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                Fecha y hora de inicio:
              </span>
              <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                {sale.startedAt
                  ? new Date(sale.startedAt).toLocaleString("es-ES", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Fecha no disponible"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                Finalizado por:
              </span>
              <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                {sale.completedBy
                  ? `${sale.completedBy.firstName} ${sale.completedBy.lastName}`
                  : "Usuario no disponible"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
              <Calendar className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                Fecha y hora de finalización:
              </span>
              <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                {sale.completedAt
                  ? new Date(sale.completedAt).toLocaleString("es-ES", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Fecha no disponible"}
              </span>
            </div>
          </div>
        </div>

        {usedProducts.length > 0 && (
          <div className="border-t border-emerald-200 dark:border-emerald-800 pt-4">
            <h4 className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300 mb-3 text-sm">
              <Package className="h-4 w-4" />
              {sale.serviceType === "technical_visit"
                ? "Productos/Repuestos Utilizados"
                : "Productos Utilizados"}
            </h4>
            <div className="space-y-2">
              {usedProducts.map((product, index) => {
                logger.info("Rendering product", { product });
                return (
                  <div
                    key={index}
                    className="flex justify-between items-center bg-white/50 dark:bg-gray-800/50 p-2 rounded border border-emerald-100 dark:border-emerald-800"
                  >
                    <div className="flex-1">
                      <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                        {product.name || `Producto ID: ${product.productId}`}
                      </span>
                      {product.code && (
                        <span className="text-xs text-muted-foreground ml-2">
                          ({product.code})
                        </span>
                      )}
                    </div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm">
                      {product.quantity} unidad
                      {product.quantity !== 1 ? "es" : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {photoUrls.length > 0 && (
          <div className="border-t border-emerald-200 dark:border-emerald-800 pt-4">
            <h4 className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300 mb-3 text-sm">
              <Camera className="h-4 w-4" />
              {sale.serviceType === "technical_visit"
                ? "Fotos de la Visita"
                : "Foto de Garantía"}
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {photoUrls.map((photoUrl, index) => (
                <div
                  key={`${photoUrl}-${index}`}
                  className="bg-white/50 dark:bg-gray-800/50 p-3 rounded border border-emerald-100 dark:border-emerald-800"
                >
                  <Image
                    src={photoUrl}
                    alt={
                      sale.serviceType === "technical_visit"
                        ? `Foto ${index + 1} de visita técnica - ${sale.clientName}`
                        : `Garantía de instalación - ${sale.clientName}`
                    }
                    width={0}
                    height={0}
                    sizes="(max-width: 640px) 100vw, 448px"
                    className="w-full max-w-md mx-auto rounded-lg shadow-sm"
                    onClick={() => window.open(photoUrl, "_blank")}
                    style={{
                      cursor: "pointer",
                      width: "100%",
                      height: "auto",
                    }}
                  />
                  <p className="text-center text-xs text-muted-foreground mt-2">
                    Haz clic para ver en tamaño completo
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {sale.completionNotes && (
          <div className="border-t border-emerald-200 dark:border-emerald-800 pt-4">
            <h4 className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300 mb-2 text-sm">
              <MessageSquare className="h-4 w-4" />
              {sale.serviceType === "technical_visit"
                ? "Notas del Servicio"
                : "Notas de Finalización"}
            </h4>
            <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded border border-emerald-100 dark:border-emerald-800 text-sm text-gray-900 dark:text-gray-100">
              {sale.completionNotes}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}