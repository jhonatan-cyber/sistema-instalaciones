"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Download, X } from "lucide-react"

const DISMISSED_KEY = "pwa-install-dismissed"

function isDismissed(): boolean {
  try {
    return !!localStorage.getItem(DISMISSED_KEY)
  } catch {
    return false
  }
}

function markDismissed(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, "true")
  } catch {
    // Modo incógnito / localStorage no disponible
  }
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const dismissedRef = useRef(isDismissed())
  const revealAfterScrollRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    // Si ya fue descartado antes, no escuchar el evento
    if (dismissedRef.current) return

    const handler = (e: Event) => {
      // Doble guardia: si ya se descartó entre medio, ignorar
      if (dismissedRef.current || isDismissed()) return
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)

      const revealAfterScroll = () => {
        if (window.scrollY < window.innerHeight) return
        setShowPrompt(true)
        window.removeEventListener("scroll", revealAfterScroll)
        revealAfterScrollRef.current = null
      }

      if (window.scrollY >= window.innerHeight) {
        setShowPrompt(true)
      } else {
        revealAfterScrollRef.current = revealAfterScroll
        window.addEventListener("scroll", revealAfterScroll, { passive: true })
      }
    }

    window.addEventListener("beforeinstallprompt", handler)

    return () => {
      window.removeEventListener("beforeinstallprompt", handler)
      if (revealAfterScrollRef.current) {
        window.removeEventListener("scroll", revealAfterScrollRef.current)
      }
    }
  }, [])

  const stopWaitingForScroll = () => {
    if (!revealAfterScrollRef.current) return
    window.removeEventListener("scroll", revealAfterScrollRef.current)
    revealAfterScrollRef.current = null
  }

  const dismiss = () => {
    dismissedRef.current = true
    markDismissed()
    stopWaitingForScroll()
    setShowPrompt(false)
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return

    deferredPrompt.prompt()
    const result = await deferredPrompt.userChoice

    if (result.outcome === "accepted") {
      console.log("PWA instalada")
    }

    dismissedRef.current = true
    markDismissed()
    stopWaitingForScroll()
    setDeferredPrompt(null)
    setShowPrompt(false)
  }

  if (!showPrompt) return null

  return (
    <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-4 right-4 z-[80] mx-auto max-w-sm animate-in slide-in-from-bottom-4 lg:bottom-4">
      <div className="rounded-xl border border-border bg-card p-4 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Download className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">Instalar SENTRIX</p>
              <p className="text-xs text-muted-foreground">Accedé rápido desde tu pantalla de inicio</p>
            </div>
          </div>
          <button onClick={dismiss} className="shrink-0" aria-label="Ahora no">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <Button onClick={dismiss} variant="outline" size="sm" className="flex-1 rounded-lg">
            Ahora no
          </Button>
          <Button onClick={handleInstall} size="sm" className="flex-1 rounded-lg">
            Instalar
          </Button>
        </div>
      </div>
    </div>
  )
}
