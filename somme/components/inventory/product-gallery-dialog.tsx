"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { ModalLayout } from "@/components/ui/modal-layout";

export function ProductGalleryDialog({
  open,
  onOpenChange,
  title,
  images,
  index,
  onIndexChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  images: string[];
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const thumbnails = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.min(
    Math.max(index, 0),
    Math.max(images.length - 1, 0),
  );
  const move = (direction: number) => {
    if (images.length > 1)
      onIndexChange((activeIndex + direction + images.length) % images.length);
  };
  useEffect(() => {
    if (open)
      thumbnails.current[activeIndex]?.scrollIntoView?.({
        block: "nearest",
        inline: "nearest",
      });
  }, [activeIndex, open]);
  useEffect(() => {
    if (!open || images.length < 2) return;
    const navigate = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      onIndexChange((activeIndex + direction + images.length) % images.length);
    };
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [open, activeIndex, images.length, onIndexChange]);

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={title || "Fotos del producto"}
      description={
        images.length
          ? `Foto ${activeIndex + 1} de ${images.length}`
          : "Sin fotos"
      }
      maxWidth="5xl"
      height="auto"
      headerStyle="simple"
      scrollable={false}
      contentClassName="min-h-0 overflow-hidden"
      actions={[
        {
          label: "Cerrar",
          variant: "outline",
          onClick: () => onOpenChange(false),
        },
      ]}
    >
      <div className="space-y-3">
        <div className="relative overflow-hidden bg-muted/20">
          <ProductImage
            src={images[activeIndex]}
            alt={`${title}, foto ${activeIndex + 1}`}
            className="h-[max(120px,calc(85dvh_-_300px))] max-h-[600px] w-full object-contain p-2"
            fallbackClassName="h-[max(120px,calc(85dvh_-_300px))] max-h-[600px] w-full"
            showLoadingState={false}
          />
          {images.length > 1 && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute left-2 top-1/2 h-11 w-11 -translate-y-1/2 shadow-sm"
                aria-label="Ver imagen anterior"
                onClick={() => move(-1)}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute right-2 top-1/2 h-11 w-11 -translate-y-1/2 shadow-sm"
                aria-label="Ver imagen siguiente"
                onClick={() => move(1)}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div>
            <p className="mb-2 text-xs text-muted-foreground">
              Selecciona una foto · Desliza para ver todas
            </p>
            <div
              className="flex gap-3 overflow-x-auto px-1 py-2"
              aria-label="Todas las fotos del producto"
            >
              {images.map((image, photoIndex) => (
                <button
                  key={image}
                  type="button"
                  ref={(element) => {
                    thumbnails.current[photoIndex] = element;
                  }}
                  onClick={() => onIndexChange(photoIndex)}
                  aria-label={`Ver imagen ${photoIndex + 1} de ${title}`}
                  aria-pressed={activeIndex === photoIndex}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden border-2 bg-background p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeIndex === photoIndex ? "border-primary ring-2 ring-primary/20" : "border-transparent hover:border-muted-foreground/40"}`}
                >
                  <ProductImage
                    src={image}
                    alt={`${title}, miniatura ${photoIndex + 1}`}
                    className="h-12 w-12 object-contain"
                    fallbackClassName="h-12 w-12"
                    showLoadingState={false}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalLayout>
  );
}
