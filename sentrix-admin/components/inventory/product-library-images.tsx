"use client";

import Image from "next/image";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Star, FolderOpen } from "lucide-react";
import {
  handleRenderedImageError,
  resolveRenderedImageSrc,
  type ProductAssetOption,
} from "./product-form-support";

export interface ProductLibraryImagesProps {
  isLoadingLibrary: boolean;
  associatedLibraryAssets: ProductAssetOption[];
  currentPhotos: string[];
  currentPrimaryPhoto: string | null;
  uploadedPhotoPreviews: Record<string, string>;
}

export function ProductLibraryImages({
  isLoadingLibrary,
  associatedLibraryAssets,
  currentPhotos,
  currentPrimaryPhoto,
  uploadedPhotoPreviews,
}: ProductLibraryImagesProps) {
  return (
  <div className="rounded-xl border bg-card p-3 space-y-3">
    <div className="flex items-start justify-between gap-3 flex-wrap">
      <div>
        <p className="text-sm font-semibold flex items-center gap-2">
          <FolderOpen className="h-4 w-4 text-amber-500" />
          Imagenes asociadas en carpeta local
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Muestra solo las imagenes de este producto que
          existen en `public/img/products`.
        </p>
      </div>
    </div>

    {isLoadingLibrary ? (
      <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Cargando imagenes locales...
      </div>
    ) : associatedLibraryAssets.length === 0 ? (
      <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Este producto no tiene imagenes asociadas
        disponibles en `public/img/products`.
      </div>
    ) : (
      <ScrollArea className="max-h-72">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pr-3">
          {associatedLibraryAssets.map((asset) => {
            const isSelected = currentPhotos.includes(asset.path)
            return (
              <div
                                                key={asset.path}
                                                className={`rounded-lg border p-2 space-y-2 transition-colors ${
                                                    isSelected
                                                        ? "border-primary ring-1 ring-primary/30 bg-primary/5"
                                                        : "border-border"
                                                }`}
                                            >
                <div className="aspect-square rounded-md overflow-hidden bg-muted flex items-center justify-center">
                  <Image
                                                        src={resolveRenderedImageSrc(asset.path, uploadedPhotoPreviews) ?? asset.path}
                                                        alt={asset.name}
                                                        width={320}
                                                        height={320}
                                                        unoptimized={(resolveRenderedImageSrc(asset.path, uploadedPhotoPreviews) ?? asset.path).startsWith("blob:")}
                                                        className="w-full h-full object-cover"
                                                        onError={(event) =>
                                                            handleRenderedImageError(event, asset.path, uploadedPhotoPreviews)
                                                        }
                                                    />
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] text-muted-foreground truncate">
                    {asset.name}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground truncate">
                      {isSelected
                        ? "Asociada al producto"
                        : "Disponible"}
                    </span>
                    {currentPrimaryPhoto === asset.path && (
                                                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                                        )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    )}
  </div>
  )
}
