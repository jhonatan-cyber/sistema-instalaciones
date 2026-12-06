"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { ImagePlus, QrCode, Save, UploadCloud } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

export function StorefrontSettings() {
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [currentQrUrl, setCurrentQrUrl] = useState("")
  const [qrFile, setQrFile] = useState<File | null>(null)
  const [socialLinks, setSocialLinks] = useState({
    facebookUrl: "",
    instagramUrl: "",
    tiktokUrl: "",
    youtubeUrl: "",
  })

  const previewUrl = useMemo(() => {
    if (qrFile) {
      return URL.createObjectURL(qrFile)
    }
    return currentQrUrl
  }, [qrFile, currentQrUrl])

  useEffect(() => {
    return () => {
      if (qrFile) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl, qrFile])

  useEffect(() => {
    if (!user?.id) return

    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      try {
        const response = await fetch("/api/settings/storefront", {
          cache: "no-store",
        })
        const payload = await response.json().catch(() => null)
        if (!response.ok) {
          throw new Error(payload?.error || "No se pudo cargar la configuracion")
        }

        if (!cancelled) {
          setCurrentQrUrl(payload?.data?.checkoutQrImageUrl || "")
          setSocialLinks({
            facebookUrl: payload?.data?.facebookUrl || "",
            instagramUrl: payload?.data?.instagramUrl || "",
            tiktokUrl: payload?.data?.tiktokUrl || "",
            youtubeUrl: payload?.data?.youtubeUrl || "",
          })
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "No se pudo cargar la configuracion")
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [user?.id])

  const handleSelectFile = (file: File | null) => {
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("Selecciona una imagen valida")
      return
    }

    setQrFile(file)
  }

  const handleSave = async () => {
    if (!user?.id) return

    if (!qrFile) {
      toast.error("Selecciona una imagen de QR antes de guardar")
      return
    }

    setIsSaving(true)
    try {
      const formData = new FormData()
      formData.append("qrImage", qrFile)

      const response = await fetch("/api/settings/storefront", {
        method: "PATCH",
        body: formData,
      })

      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error || "No se pudo guardar la imagen QR")
      }

      setCurrentQrUrl(payload?.data?.checkoutQrImageUrl || "")
      setQrFile(null)
      toast.success("QR actualizado y convertido a WEBP")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la imagen QR")
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveSocialLinks = async () => {
    if (!user?.id) return

    setIsSaving(true)
    try {
      const response = await fetch("/api/settings/storefront", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(socialLinks),
      })

      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error || "No se pudieron guardar los links de redes")
      }

      setSocialLinks({
        facebookUrl: payload?.data?.facebookUrl || "",
        instagramUrl: payload?.data?.instagramUrl || "",
        tiktokUrl: payload?.data?.tiktokUrl || "",
        youtubeUrl: payload?.data?.youtubeUrl || "",
      })
      toast.success("Links de redes sociales actualizados")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron guardar los links")
    } finally {
      setIsSaving(false)
    }
  }

  useEffect(() => {
    const onSaveAll = () => {
      if (qrFile) {
        void handleSave()
      }
      void handleSaveSocialLinks()
    }
    window.addEventListener("settings-save-all", onSaveAll)
    return () => window.removeEventListener("settings-save-all", onSaveAll)
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="h-5 w-5" />
          Storefront QR
        </CardTitle>
        <CardDescription>
          Sube o arrastra el QR de pago. El sistema lo guardara en public/img y lo convertira a WEBP.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="qr-upload">Imagen QR</Label>
          <label
            htmlFor="qr-upload"
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setIsDragging(false)
              handleSelectFile(event.dataTransfer.files?.[0] ?? null)
            }}
            className={`flex min-h-28 w-full cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition ${
              isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
            }`}
          >
            <div className="space-y-1">
              <p className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-foreground">
                <UploadCloud className="h-4 w-4" /> Arrastra tu imagen aqui
              </p>
              <p className="text-xs text-muted-foreground">
                o haz clic para seleccionar desde tu computadora
              </p>
            </div>
          </label>

          <input
            id="qr-upload"
            type="file"
            accept="image/*"
            className="hidden"
            disabled={isLoading || isSaving}
            onChange={(event) => handleSelectFile(event.target.files?.[0] ?? null)}
          />

          {qrFile ? (
            <p className="text-xs text-muted-foreground">Archivo seleccionado: {qrFile.name}</p>
          ) : null}
        </div>

        {previewUrl ? (
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 text-sm font-medium">
              <ImagePlus className="h-4 w-4" /> Previsualizacion
            </p>
            <div className="rounded-2xl border bg-card p-3">
              <Image
                src={previewUrl}
                alt="Vista previa del QR"
                width={1200}
                height={1600}
                className="mx-auto h-auto max-h-[420px] w-auto rounded-xl object-contain"
                unoptimized
              />
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Aun no hay QR configurado. El checkout mostrara "Proximamente".
          </p>
        )}

        <Button onClick={handleSave} disabled={isLoading || isSaving || !qrFile} className="rounded-full">
          <Save className="mr-2 h-4 w-4" />
          {isSaving ? "Guardando..." : "Guardar QR"}
        </Button>

        <div className="space-y-3 rounded-2xl border bg-card p-4">
          <h4 className="text-sm font-semibold">Redes sociales del storefront</h4>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="storefront-facebook-url">Facebook</Label>
              <Input
                id="storefront-facebook-url"
                value={socialLinks.facebookUrl}
                onChange={(event) => setSocialLinks((prev) => ({ ...prev, facebookUrl: event.target.value }))}
                placeholder="https://facebook.com/tu-pagina"
                disabled={isLoading || isSaving}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="storefront-instagram-url">Instagram</Label>
              <Input
                id="storefront-instagram-url"
                value={socialLinks.instagramUrl}
                onChange={(event) => setSocialLinks((prev) => ({ ...prev, instagramUrl: event.target.value }))}
                placeholder="https://instagram.com/tu-cuenta"
                disabled={isLoading || isSaving}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="storefront-tiktok-url">TikTok</Label>
              <Input
                id="storefront-tiktok-url"
                value={socialLinks.tiktokUrl}
                onChange={(event) => setSocialLinks((prev) => ({ ...prev, tiktokUrl: event.target.value }))}
                placeholder="https://tiktok.com/@tu-cuenta"
                disabled={isLoading || isSaving}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="storefront-youtube-url">YouTube</Label>
              <Input
                id="storefront-youtube-url"
                value={socialLinks.youtubeUrl}
                onChange={(event) => setSocialLinks((prev) => ({ ...prev, youtubeUrl: event.target.value }))}
                placeholder="https://youtube.com/@tu-canal"
                disabled={isLoading || isSaving}
              />
            </div>
          </div>

          <Button onClick={handleSaveSocialLinks} disabled={isLoading || isSaving} className="rounded-full">
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Guardando..." : "Guardar redes sociales"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
