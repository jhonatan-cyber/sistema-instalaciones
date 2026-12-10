"use client";

import Image from "next/image";
import { Package } from "lucide-react";
import { useEffect, useState } from "react";

import { toPublicUploadPath, toUploadsApiPath } from "@/lib/upload-paths";

const DEFAULT_PRODUCT_IMAGE = "/img/products/product-default.svg";

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallbackClassName?: string;
  showLoadingState?: boolean;
}

export function ProductImage({ 
  src, 
  alt, 
  className = "", 
  containerClassName = "",
  fallbackClassName = "",
  showLoadingState = true,
}: ProductImageProps) {
  const [currentSrc, setCurrentSrc] = useState(toPublicUploadPath(src) ?? DEFAULT_PRODUCT_IMAGE);
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  useEffect(() => {
    setCurrentSrc(toPublicUploadPath(src) ?? DEFAULT_PRODUCT_IMAGE);
    setImageError(false);
    setImageLoading(showLoadingState ? Boolean(src) : false);
  }, [src, showLoadingState]);

  const handleImageError = () => {
    const fallbackSrc = currentSrc === DEFAULT_PRODUCT_IMAGE ? null : toUploadsApiPath(currentSrc);

    if (fallbackSrc && fallbackSrc !== currentSrc) {
      setCurrentSrc(fallbackSrc);
      setImageError(false);
      setImageLoading(showLoadingState);
      return;
    }

    if (currentSrc !== DEFAULT_PRODUCT_IMAGE) {
      setCurrentSrc(DEFAULT_PRODUCT_IMAGE);
      setImageError(false);
      setImageLoading(showLoadingState);
      return;
    }

    setImageError(true);
    setImageLoading(false);
  };

  const handleImageLoad = () => {
    setImageLoading(false);
    setImageError(false);
  };

  // Si no hay src o hubo error, mostrar fallback
  if (!currentSrc || imageError) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 ${containerClassName} ${fallbackClassName || className}`}>
        <div className="flex flex-col items-center justify-center text-gray-400">
          <Package className="w-1/3 h-1/3 mb-1" />
          <span className="text-xs font-medium">Sin imagen</span>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClassName || "relative"}>
      {showLoadingState && imageLoading && (
        <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 ${className}`}>
          <div className="flex flex-col items-center justify-center text-gray-400">
            <Package className="w-1/3 h-1/3 mb-1 animate-pulse" />
            <span className="text-xs font-medium">Cargando...</span>
          </div>
        </div>
      )}
      <Image
        src={currentSrc}
        alt={alt}
        width={400}
        height={400}
        className={className}
        onError={handleImageError}
        onLoad={handleImageLoad}
        style={{ display: showLoadingState && imageLoading ? 'none' : 'block' }}
      />
    </div>
  );
}
