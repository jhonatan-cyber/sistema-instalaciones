"use client"

import { useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { StoreImage } from "@/components/store/store-image"

interface ProductGalleryProps {
  name: string
  imageUrl: string | null
  images?: string[]
}

export function ProductGallery({ name, imageUrl, images = [] }: ProductGalleryProps) {
  const [failedImages, setFailedImages] = useState<string[]>([])

  const galleryImages = useMemo(() => {
    const merged = [imageUrl, ...images]
      .filter((v): v is string => Boolean(v))
      .map((value) => value.trim())
      .filter(Boolean)
    return Array.from(new Set(merged)).filter((img) => !failedImages.includes(img))
  }, [failedImages, imageUrl, images])

  const hasImages = galleryImages.length > 0
  const hasMultiple = galleryImages.length > 1
  const [selectedIndex, setSelectedIndex] = useState(0)
  const activeIndex = galleryImages.length ? Math.min(selectedIndex, galleryImages.length - 1) : 0
  const activeImage = hasImages ? galleryImages[activeIndex] : null
  const touchStartX = useRef<number | null>(null)
  const touchEndX = useRef<number | null>(null)

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? 0
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0]?.clientX ?? 0
  }

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return
    const diff = touchStartX.current - touchEndX.current
    const threshold = 50
    if (diff > threshold) {
      goNext()
    } else if (diff < -threshold) {
      goPrev()
    }
    touchStartX.current = null
    touchEndX.current = null
  }

  const markFailed = (img: string) =>
    setFailedImages((prev) => (prev.includes(img) ? prev : [...prev, img]))

  const goPrev = () => {
    const newIndex = activeIndex === 0 ? galleryImages.length - 1 : activeIndex - 1
    setSelectedIndex(newIndex)
  }

  const goNext = () => {
    const newIndex = activeIndex === galleryImages.length - 1 ? 0 : activeIndex + 1
    setSelectedIndex(newIndex)
  }

  const thumbnailsRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const dragStartX = useRef(0)
  const scrollStartX = useRef(0)

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true
    dragStartX.current = e.clientX
    scrollStartX.current = thumbnailsRef.current?.scrollLeft ?? 0
    if (thumbnailsRef.current) thumbnailsRef.current.style.cursor = 'grabbing'
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !thumbnailsRef.current) return
    const diff = e.clientX - dragStartX.current
    thumbnailsRef.current.scrollLeft = scrollStartX.current - diff
  }

  const handleMouseUp = () => {
    isDragging.current = false
    if (thumbnailsRef.current) thumbnailsRef.current.style.cursor = 'grab'
  }

  const handleThumbnailClick = (index: number) => {
    setSelectedIndex(index)
  }

  return (
    <div data-tour="product-gallery" className="flex flex-col gap-3 sm:gap-4">
      {/* Main image */}
      <div
        className="relative -mx-4 w-screen overflow-hidden border-y border-border/60 bg-muted/20 sm:mx-0 sm:w-full sm:rounded-xl sm:border"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {activeImage ? (
          <div className="relative h-[56vw] min-h-[230px] max-h-[420px] w-full sm:h-[420px] sm:max-h-[520px] lg:h-[500px] lg:max-h-[620px]">
            <StoreImage
              src={activeImage}
              alt={name}
              fill
              loading="eager"
              className="object-contain sm:rounded-xl"
              fallbackText="Sin imagen"
              fallbackClassName="bg-muted"
              onImageError={() => markFailed(activeImage)}
            />
          </div>
        ) : (
          <div className="relative aspect-[4/3] overflow-hidden">
            <StoreImage src={null} alt={name} fill className="object-contain" />
          </div>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-2 top-1/2 z-50 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted active:scale-95 sm:left-4 sm:h-11 sm:w-11"
              aria-label="Imagen anterior"
            >
              <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute right-2 top-1/2 z-50 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted active:scale-95 sm:right-4 sm:h-11 sm:w-11"
              aria-label="Imagen siguiente"
            >
              <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
            
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border bg-background/95 px-3 py-1.5 text-sm font-semibold text-foreground">
              <span>{activeIndex + 1}</span>
              <span className="text-white/50">/</span>
              <span>{galleryImages.length}</span>
            </div>
          </>
        )}

      </div>

      {/* Thumbnails */}
      {hasMultiple && (
        <div 
          ref={thumbnailsRef}
          className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide"
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
            cursor: 'grab',
            userSelect: 'none',
          } as React.CSSProperties}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {galleryImages.map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              onClick={() => handleThumbnailClick(i)}
              className={`relative aspect-square h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                activeIndex === i
                  ? "border-primary"
                  : "border-border/70 active:border-primary/60"
              }`}
            >
              <StoreImage
                src={img}
                alt={`${name} ${i + 1}`}
                fill
                className="pointer-events-none object-cover"
                fallbackText=""
                showFallbackIcon={false}
                fallbackClassName="bg-muted"
                onImageError={() => markFailed(img)}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
