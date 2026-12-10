"use client"

import { useEffect, useRef, useState, type SyntheticEvent } from "react"
import { toPublicUploadPath, toUploadsApiPath } from "@/lib/upload-paths"

export interface SuggestedProductImage {
  id: string
  imageUrl: string
  thumbnailUrl: string
  title: string
  sourcePage: string
  sourceDomain: string
  query: string
  width?: number | null
  height?: number | null
  trustScore: number
  qualityScore: number
  relevanceScore: number
  totalScore: number
  matchLabel: "high" | "medium" | "low"
  reasons: string[]
}

export interface ProductAssetOption {
  name: string
  path: string
}

export function resolveRenderedImageSrc(
  src: string | null | undefined,
  uploadedPhotoPreviews: Record<string, string>,
) {
  if (!src) return null
  return uploadedPhotoPreviews[src] ?? toPublicUploadPath(src) ?? src
}

export function handleRenderedImageError(
  event: SyntheticEvent<HTMLImageElement>,
  originalSrc: string | null | undefined,
  uploadedPhotoPreviews: Record<string, string>,
) {
  if (!originalSrc) return
  const previewFallback = uploadedPhotoPreviews[originalSrc]
  if (previewFallback && event.currentTarget.src !== previewFallback) {
    event.currentTarget.src = previewFallback
    return
  }
  const uploadApiFallback = toUploadsApiPath(toPublicUploadPath(originalSrc))
  if (uploadApiFallback && event.currentTarget.src !== uploadApiFallback) {
    event.currentTarget.src = uploadApiFallback
  }
}

export function DescriptionListEditor({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string | undefined) => void
}) {
  const [items, setItems] = useState<string[]>(() =>
    value ? value.split("\n").filter((line) => line.trim()).map((line) => line.toUpperCase()) : [],
  )
  const previousValue = useRef(value)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (previousValue.current === value) return
    previousValue.current = value
    setItems(value ? value.split("\n").filter((line) => line.trim()).map((line) => line.toUpperCase()) : [])
  }, [value])

  const update = (nextItems: string[]) => {
    const normalized = nextItems.map((item) => item.toUpperCase())
    setItems(normalized)
    onChange(normalized.filter((item) => item.trim()).join("\n") || undefined)
  }

  return (
    <div className="min-h-[60px] space-y-2 rounded-lg border bg-muted/20 p-3">
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className="shrink-0 text-sm text-muted-foreground" aria-hidden="true">•</span>
          <input
            ref={(element) => { inputRefs.current[index] = element }}
            className="min-w-0 flex-1 border-b border-transparent bg-transparent py-1 text-sm outline-none transition-colors focus:border-border"
            value={item}
            aria-label={`Característica ${index + 1}`}
            placeholder={`Característica ${index + 1}`}
            onChange={(event) => {
              const next = [...items]
              next[index] = event.target.value
              update(next)
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                const next = [...items]
                next.splice(index + 1, 0, "")
                update(next)
                requestAnimationFrame(() => inputRefs.current[index + 1]?.focus())
              } else if (event.key === "Backspace" && item === "" && items.length > 1) {
                event.preventDefault()
                update(items.filter((_, itemIndex) => itemIndex !== index))
                requestAnimationFrame(() => inputRefs.current[Math.max(0, index - 1)]?.focus())
              }
            }}
          />
          <button
            type="button"
            onClick={() => update(items.filter((_, itemIndex) => itemIndex !== index))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Eliminar característica ${index + 1}`}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => {
          const next = [...items, ""]
          setItems(next)
          requestAnimationFrame(() => inputRefs.current[next.length - 1]?.focus())
        }}
        className="mt-1 flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span aria-hidden="true">＋</span>
        Agregar ítem
      </button>
    </div>
  )
}
