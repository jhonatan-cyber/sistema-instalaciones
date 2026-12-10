"use client"

import { useEffect, useRef } from "react"
import { syncOrderOutbox } from "@/lib/order-outbox"
import { useToast } from "@/hooks/use-toast"







export function OrderOutboxSync() {
  const { toast } = useToast()
  const syncingRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      if (cancelled || syncingRef.current) return
      if (typeof window === "undefined") return
      if (document.visibilityState === "hidden") return

      syncingRef.current = true
      try {
        const result = await syncOrderOutbox()
        if (cancelled) return
        if (result.synced > 0) {
          toast({
            title: "Pedido enviado",
            description:
              result.synced === 1
                ? "Tu pedido se sincronizó con el dashboard."
                : `${result.synced} pedidos se sincronizaron con el dashboard.`,
          })
        }
      } catch {

      } finally {
        syncingRef.current = false
      }
    }

    void run()

    const handleOnline = () => void run()
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void run()
    }

    window.addEventListener("online", handleOnline)
    document.addEventListener("visibilitychange", handleVisibility)

    return () => {
      cancelled = true
      window.removeEventListener("online", handleOnline)
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [toast])

  return null
}