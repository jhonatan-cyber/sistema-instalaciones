"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { Loader2, Megaphone, Plus, Trash2, Upload, ImageIcon } from "lucide-react"
import Image from "next/image"
import { usePermissions } from "@/hooks/use-permissions"
import { NoPermission } from "@/components/common/no-permission"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface AdItem {
  url: string
  alt: string
  filename: string
}

export default function AdsPage() {
  const { canEdit } = usePermissions()
  const { toast } = useToast()
  const [ads, setAds] = useState<AdItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<AdItem | null>(null)
  const [preview, setPreview] = useState<AdItem | null>(null)
  const [uploadKey, setUploadKey] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchAds = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/store/ads", { cache: "no-store" })
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      const items = ((data.data ?? []) as Array<{ url?: string; alt?: string }>).map((ad) => ({
        url: ad.url ?? "",
        alt: ad.alt ?? "",
        filename: ad.url?.split("/").pop() ?? "",
      }))
      setAds(items)
    } catch {
      setAds([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAds()
  }, [fetchAds])

  const handleUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const form = new FormData()
      form.append("file", file)

      const res = await fetch("/api/admin/ads", { method: "POST", body: form })
      if (!res.ok) {
        if (res.status === 401 && typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("session-expired"))
          return
        }
        const err = await res.json()
        throw new Error(err.error ?? "Upload failed")
      }

      await fetchAds()
      setUploadKey((k) => k + 1)
    } catch (err) {
      toast({
        title: "Error al subir",
        description: err instanceof Error ? err.message : "Error al subir",
        variant: "destructive",
      })
    } finally {
      setUploading(false)
    }
  }, [fetchAds, toast])

  const handleDelete = useCallback(async (filename: string) => {
    setDeleting(filename)
    try {
      const res = await fetch(`/api/admin/ads?filename=${encodeURIComponent(filename)}`, {
        method: "DELETE",
      })
      if (!res.ok) {
        if (res.status === 401 && typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("session-expired"))
          return
        }
        const err = await res.json()
        throw new Error(err.error ?? "Delete failed")
      }
      setAds((prev) => prev.filter((ad) => ad.filename !== filename))
      setPendingDelete((prev) => (prev?.filename === filename ? null : prev))
    } catch (err) {
      toast({
        title: "Error al eliminar",
        description: err instanceof Error ? err.message : "Error al eliminar",
        variant: "destructive",
      })
    } finally {
      setDeleting(null)
    }
  }, [toast])

  if (!canEdit("inventory")) {
    return <NoPermission module="Publicidad" />
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Megaphone className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground">Publicidad</h1>
              <p className="text-sm text-muted-foreground">
                Gestioná las imágenes que aparecen en la sección de publicidad del storefront
              </p>
            </div>
          </div>
        </div>

        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full rounded-full sm:w-auto"
        >
          {uploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Plus className="mr-2 h-4 w-4" />
          )}
          {uploading ? "Subiendo..." : "Agregar imagen"}
        </Button>
        <input
          key={uploadKey}
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          className="hidden"
          onChange={handleUpload}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        La imagen se redimensiona sin perder su proporción original.{" "}
        <span className="font-semibold text-foreground">Ancho máximo: 2560 px</span>.{" "}
        El banner del ecommerce se adapta automáticamente al alto de cada imagen, mostrándola completa sin recortes ni barras.
      </p>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : ads.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-border/60 py-20">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <ImageIcon className="h-8 w-8 text-muted-foreground" />
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">No hay publicidades</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Subí imágenes para que aparezcan en la sección de publicidad del storefront
            </p>
          </div>
          <Button onClick={() => fileInputRef.current?.click()} className="gap-2">
            <Upload className="h-4 w-4" />
            Subir primera imagen
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {ads.map((ad) => (
            <div
              key={ad.filename}
              className="group relative overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[4/3]">
                <Image src={ad.url} alt={ad.alt} fill className="object-cover" unoptimized />
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button size="sm" variant="secondary" onClick={() => setPreview(ad)}>
                    Ver
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setPendingDelete(ad)}
                    disabled={deleting === ad.filename}
                  >
                    {deleting === ad.filename ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Trash2 className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              </div>
              <p className="truncate px-3 py-2 text-xs text-muted-foreground">{ad.alt}</p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
        <DialogContent className="w-[95vw] max-w-6xl [&_[data-slot=dialog-close]]:bg-background/90 [&_[data-slot=dialog-close]]:text-foreground [&_[data-slot=dialog-close]]:opacity-100 [&_[data-slot=dialog-close]]:shadow-sm [&_[data-slot=dialog-close]]:border [&_[data-slot=dialog-close]]:border-border">
          <DialogHeader>
            <DialogTitle>{preview?.alt}</DialogTitle>
            <DialogDescription>{preview?.filename}</DialogDescription>
          </DialogHeader>
          {preview && (
            <div className="relative h-[80vh] w-full overflow-hidden rounded-xl bg-muted/30">
              <Image src={preview.url} alt={preview.alt} fill className="object-contain p-1" unoptimized />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>¿Eliminar publicidad?</DialogTitle>
            <DialogDescription>
              Esta acción elimina el registro y el archivo físico del servidor.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
            {pendingDelete?.filename}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)} disabled={!!deleting}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => pendingDelete && handleDelete(pendingDelete.filename)}
              disabled={!pendingDelete || deleting === pendingDelete?.filename}
            >
              {deleting === pendingDelete?.filename ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Eliminando...
                </>
              ) : (
                "Sí, eliminar"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
