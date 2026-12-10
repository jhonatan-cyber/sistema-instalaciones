"use client"

import { useState, type CSSProperties } from "react"
import Image, { type ImageProps } from "next/image"
import { Camera } from "lucide-react"
import { cn } from "@/lib/utils"
import { DEFAULT_PRODUCT_IMAGE } from "@/lib/product-images"

const fallbackImageStyle: CSSProperties = {
  backgroundImage: `url("${DEFAULT_PRODUCT_IMAGE}")`,
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
  backgroundSize: "contain",
}

type StoreImageProps = Omit<ImageProps, "src" | "alt"> & {
  src: string | null | undefined
  alt: string
  fallbackText?: string
  fallbackClassName?: string
  fallbackTextClassName?: string
  showFallbackIcon?: boolean
  onImageError?: () => void
}

export function StoreImage({
  src,
  alt,
  fallbackText = "Sin imagen",
  fallbackClassName,
  fallbackTextClassName,
  showFallbackIcon = true,
  onImageError,
  className,
  priority = false,
  ...props
}: StoreImageProps) {
  const [imageState, setImageState] = useState(() => ({
    source: src,
    hasError: false,
    fallbackError: false,
    isLoading: true,
  }))
  const currentState = imageState.source === src
    ? imageState
    : { source: src, hasError: false, fallbackError: false, isLoading: true }
  const imageSrc = !src || currentState.hasError ? DEFAULT_PRODUCT_IMAGE : src

  const handleLoad = () => {
    setImageState({ ...currentState, isLoading: false })
  }

  const handleError = () => {
    setImageState({
      ...currentState,
      ...(imageSrc === DEFAULT_PRODUCT_IMAGE ? { fallbackError: true } : { hasError: true }),
      isLoading: false,
    })
    if (imageSrc === DEFAULT_PRODUCT_IMAGE) {
      return
    }
    onImageError?.()
  }

  if (currentState.fallbackError) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-muted text-muted-foreground",
          fallbackClassName,
        )}
      >
        <div className="text-center">
          {showFallbackIcon ? <Camera className="mx-auto h-10 w-10 text-neutral-400" /> : null}
          <p className={cn("mt-2 text-sm font-medium", fallbackTextClassName)}>{fallbackText}</p>
        </div>
      </div>
    )
  }

  if (currentState.hasError) {
    return (
      <div
        className={cn("h-full w-full bg-muted", fallbackClassName)}
        style={fallbackImageStyle}
      />
    )
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={currentState.isLoading ? fallbackImageStyle : undefined}
    >
      <Image
        {...props}
        src={imageSrc}
        alt={alt}
        priority={priority}
        className={cn(className, currentState.isLoading && "opacity-0")}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        onLoad={handleLoad}
        onError={handleError}
      />
    </div>
  )
}
