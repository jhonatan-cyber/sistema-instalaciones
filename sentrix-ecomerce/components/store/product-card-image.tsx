"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react"
import Image from "next/image"
import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DEFAULT_PRODUCT_IMAGE } from "@/lib/product-images"

interface ProductCardImageProps {
  images: string[]
  name: string
  priority?: boolean
  brandLogo?: string | null
  inStock?: boolean
  lowStock?: boolean
  discountPercent?: number | null
  onSale?: boolean
  isNew?: boolean
}

const fallbackImageStyle: CSSProperties = {
  backgroundImage: `url("${DEFAULT_PRODUCT_IMAGE}")`,
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
  backgroundSize: "contain",
}

function SlideImage({ src, name, priority }: { src: string; name: string; priority: boolean }) {
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [imageState, setImageState] = useState(() => ({
    source: src,
    imageSrc: src,
    error: false,
    fallbackError: false,
  }))
  const currentState = imageState.source === src
    ? imageState
    : { source: src, imageSrc: src, error: false, fallbackError: false }
  const currentImageSrc = currentState.imageSrc
  const handleError = useCallback(() => {
    imageRef.current?.removeAttribute("data-image-loaded")
    setImageState({
      source: src,
      imageSrc: DEFAULT_PRODUCT_IMAGE,
      error: true,
      fallbackError: currentImageSrc === DEFAULT_PRODUCT_IMAGE,
    })
  }, [src, currentImageSrc])

  useEffect(() => {
    const image = imageRef.current
    if (!image) return

    const expectedSource = new URL(currentImageSrc, window.location.href).href
    const checkForMissedError = () => {
      if (!image.complete || image.src !== expectedSource) return
      if (image.naturalWidth > 0) {
        image.dataset.imageLoaded = "true"
        return
      }
      handleError()
    }

    image.addEventListener("error", handleError)
    const timeout = window.setTimeout(checkForMissedError, 0)

    return () => {
      image.removeEventListener("error", handleError)
      window.clearTimeout(timeout)
    }
  }, [currentImageSrc, handleError])

  if (currentState.error) {
    return (
      <div className="flex h-full w-full items-center justify-center" style={fallbackImageStyle}>
        {currentState.fallbackError ? (
          <span className="text-xs font-medium text-muted-foreground">Imagen no disponible</span>
        ) : null}
      </div>
    )
  }

  return (
    <Image
      ref={imageRef}
      src={currentState.imageSrc}
      alt={name}
      fill
      sizes="(min-width: 1536px) 18vw, (min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 768px) 40vw, (min-width: 480px) 48vw, 96vw"
      className="object-contain opacity-0 data-[image-loaded=true]:opacity-100"
      unoptimized
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      onError={handleError}
      onLoad={(event) => {
        event.currentTarget.dataset.imageLoaded = "true"
      }}
    />
  )
}

export function ProductCardImage({
  images,
  name,
  priority = false,
  brandLogo,
  inStock,
  lowStock,
  discountPercent,
  onSale,
  isNew,
}: ProductCardImageProps) {
  const hasMultiple = images.length > 1
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, dragFree: false })
  const [showArrows, setShowArrows] = useState(false)
  const [logoError, setLogoError] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const subscribeToSlides = useCallback((onStoreChange: () => void) => {
    if (!emblaApi) return () => {}
    emblaApi.on("select", onStoreChange)
    return () => emblaApi.off("select", onStoreChange)
  }, [emblaApi])
  const getActiveIndex = useCallback(() => emblaApi?.selectedScrollSnap() ?? 0, [emblaApi])
  const activeIndex = useSyncExternalStore(subscribeToSlides, getActiveIndex, () => 0)

  const stopAutoPlay = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const startAutoPlay = useCallback(() => {
    if (!hasMultiple || !emblaApi) return
    stopAutoPlay()
    intervalRef.current = setInterval(() => {
      if (emblaApi.canScrollNext()) emblaApi.scrollNext()
      else emblaApi.scrollTo(0)
    }, 3500)
  }, [hasMultiple, emblaApi, stopAutoPlay])

  useEffect(() => () => stopAutoPlay(), [stopAutoPlay])

  const renderBadges = () => (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2 sm:p-2.5">
      {brandLogo && !logoError ? (
        <div className="pointer-events-auto overflow-hidden rounded-md bg-white px-1.5 py-1 sm:px-2 sm:py-1">
          <Image
            src={brandLogo}
            alt="Marca"
            width={56}
            height={20}
            className="h-4 w-auto object-contain"
            unoptimized
            onError={() => setLogoError(true)}
          />
        </div>
      ) : (
        <span />
      )}

      {isNew ? (
        <span className="rounded-sm bg-neutral-900 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          Nuevo
        </span>
      ) : !inStock ? (
        <span className="rounded-sm bg-neutral-900 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          Agotado
        </span>
      ) : onSale && discountPercent && inStock ? (
        <span className="rounded-sm bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
          -{discountPercent}%
        </span>
      ) : lowStock ? (
        <span className="rounded-sm bg-amber-700 px-1.5 py-1 text-xs font-semibold uppercase tracking-wide text-white sm:px-2">
          <span className="hidden sm:inline">Últimas unidades</span>
          <span className="sm:hidden">¡Últimas!</span>
        </span>
      ) : null}
    </div>
  )

  const renderDots = () => {
    if (!hasMultiple) return null
    return (
      <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
        {images.slice(0, 5).map((_, i) => (
          <span
            key={i}
            className={`rounded-full transition-all ${
              i === activeIndex ? "h-1.5 w-3 bg-white" : "h-1.5 w-1.5 bg-white/50"
            }`}
          />
        ))}
        {images.length > 5 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-background/90 px-1 text-xs font-semibold text-foreground">
            +{images.length - 5}
          </span>
        )}
      </div>
    )
  }

  const renderArrows = () => {
    if (!hasMultiple || !showArrows) return null
    return (
      <>
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); emblaApi?.scrollPrev() }}
          className="pointer-events-auto absolute left-1 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-volt text-black shadow-sm transition hover:brightness-95 sm:h-8 sm:w-8"
          aria-label="Imagen anterior"
        >
          <ChevronLeft className="h-4 w-4 text-black" />
        </button>
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); emblaApi?.scrollNext() }}
          className="pointer-events-auto absolute right-1 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-volt text-black shadow-sm transition hover:brightness-95 sm:h-8 sm:w-8"
          aria-label="Imagen siguiente"
        >
          <ChevronRight className="h-4 w-4 text-black" />
        </button>
      </>
    )
  }

  // Multiple images: carousel
  if (hasMultiple) {
    return (
      <div
        className="relative aspect-square w-full overflow-hidden bg-muted"
        onMouseEnter={() => { setShowArrows(true); startAutoPlay() }}
        onMouseLeave={() => { setShowArrows(false); stopAutoPlay() }}
      >
        <div ref={emblaRef} className="h-full w-full overflow-hidden">
          <div className="flex h-full touch-pan-y">
            {images.map((src, i) => (
              <div
                key={`${name}-${i}`}
                className="relative h-full w-full min-w-0 shrink-0 grow-0 basis-full"
              >
                <SlideImage src={src} name={name} priority={priority && i === 0} />
              </div>
            ))}
          </div>
        </div>
        {renderBadges()}
        {renderArrows()}
        {renderDots()}
      </div>
    )
  }

  // Single image
  const primaryImage = images[0] ?? DEFAULT_PRODUCT_IMAGE
  return (
    <div
      className="relative aspect-square w-full overflow-hidden bg-muted"
      style={images.length === 0 ? fallbackImageStyle : undefined}
    >
      <SlideImage src={primaryImage} name={name} priority={priority} />
      {renderBadges()}
    </div>
  )
}
