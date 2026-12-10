"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles, Download, ExternalLink } from "lucide-react";
import {
  type SuggestedProductImage,
} from "./product-form-support";

export interface ProductAiImageSuggestionsProps {
  isSuggestingImages: boolean;
  isImportingSuggestedImages: boolean;
  suggestedImageQueries: string[];
  suggestedImages: SuggestedProductImage[];
  selectedSuggestedImageUrls: Set<string>;
  onSuggestImages: () => void | Promise<void>;
  onToggleSuggestedImage: (url: string) => void;
  onImportSelected: () => void | Promise<void>;
}

export function ProductAiImageSuggestions({
  isSuggestingImages,
  isImportingSuggestedImages,
  suggestedImageQueries,
  suggestedImages,
  selectedSuggestedImageUrls,
  onSuggestImages,
  onToggleSuggestedImage,
  onImportSelected,
}: ProductAiImageSuggestionsProps) {
  return (
  <div className="rounded-xl border bg-card p-3 space-y-3">
    <div className="flex items-start justify-between gap-3 flex-wrap">
      <div>
        <p className="text-sm font-semibold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-purple-500" />
          Sugerencias de imagen con IA
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Busca imagenes reales del producto y te deja
          importar desde 1 imagen al catalogo.
        </p>
      </div>
      <Button
                                type="button"
                                variant="outline"
                                className="rounded-full"
                                onClick={onSuggestImages}
                                disabled={isSuggestingImages || isImportingSuggestedImages}
                            >
        {isSuggestingImages ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Buscando...
          </>
        ) : (
          <>
            <Sparkles className="mr-2 h-4 w-4" />
            Sugerir imágenes
          </>
        )}
      </Button>
    </div>

    {suggestedImageQueries.length > 0 ? (
      <div className="flex flex-wrap gap-2">
        {suggestedImageQueries.map((query) => (
          <span key={query} className="rounded-full border px-2.5 py-1 text-[11px] text-muted-foreground">
            {query}
          </span>
        ))}
      </div>
    ) : null}

    {suggestedImages.length > 0 ? (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-muted-foreground">
            {selectedSuggestedImageUrls.size}{" "}
            seleccionada(s). Elige al menos 1 para
            importarlas.
          </p>
          <Button
            type="button"
            className="rounded-full"
            onClick={onImportSelected}
            disabled={
              isImportingSuggestedImages ||
              selectedSuggestedImageUrls.size < 1
            }
          >
            {isImportingSuggestedImages ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Importando...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Importar seleccionadas
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {suggestedImages.map((item) => {
            const selected = selectedSuggestedImageUrls.has(item.imageUrl)
            return (
              <div
                                                key={item.id}
                                                className={`rounded-lg border p-2 space-y-2 cursor-pointer transition-colors ${selected ? "border-primary ring-1 ring-primary/30 bg-primary/5" : "border-border hover:border-primary/40"}`}
                                                onClick={() => onToggleSuggestedImage(item.imageUrl)}
                                            >
                <div className="aspect-square rounded-md overflow-hidden bg-muted">
                  <Image
                                                        src={item.thumbnailUrl}
                                                        alt={item.title}
                                                        width={320}
                                                        height={320}
                                                        className="h-full w-full object-cover"
                                                    />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium line-clamp-2 min-h-[2.5rem]">
                    {item.title}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground truncate">
                      {item.sourceDomain}
                    </span>
                    <a
                                                            href={item.sourcePage}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            onClick={(event) => event.stopPropagation()}
                                                            className="text-muted-foreground hover:text-foreground"
                                                            aria-label={`Abrir fuente de ${item.title}`}
                                                        >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                                            item.matchLabel === "high"
                                                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                                : item.matchLabel === "medium"
                                                                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                                                                    : "bg-slate-100 text-slate-600 border border-slate-200"
                                                        }`}>
                      Match {item.matchLabel}
                    </span>
                    <span className="rounded-full px-2 py-0.5 text-[10px] border bg-muted/40 text-muted-foreground">
                      Score {item.totalScore}
                    </span>
                  </div>
                  {item.reasons.length > 0 && (
                    <p className="text-[10px] text-muted-foreground line-clamp-2">
                      {item.reasons.join(" · ")}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-muted-foreground truncate">
                      {item.query}
                    </span>
                    <span className={`text-[10px] font-medium ${selected ? "text-primary" : "text-muted-foreground"}`}>
                      {selected ? "Seleccionada" : "Elegir"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ) : null}
  </div>
  )
}
