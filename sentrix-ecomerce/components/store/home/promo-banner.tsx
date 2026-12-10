"use client"

import { useEffect, useRef, useState } from "react"
import { AdCarousel } from "./ad-carousel"
import { buildStoreApiUrl, fetchStoreRemote } from "@/lib/store-api-root"

interface AdSlide {
  url: string
  alt: string
}

interface PromoBannerProps {
  ads?: AdSlide[]
}

function areAdsEqual(a: AdSlide[], b: AdSlide[]) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i]?.url !== b[i]?.url || a[i]?.alt !== b[i]?.alt) return false
  }
  return true
}

export function PromoBanner({ ads = [] }: PromoBannerProps) {
  return <PromoBannerContent key={JSON.stringify(ads)} ads={ads} />
}

function PromoBannerContent({ ads = [] }: PromoBannerProps) {
  const [liveAds, setLiveAds] = useState<AdSlide[]>(ads)
  const refreshInFlightRef = useRef(false)

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_PUSHER_KEY
    const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "us2"
    if (!key) return

    let cancelled = false
    let cleanup = () => {}

    const refreshAds = async () => {
      if (refreshInFlightRef.current) return
      refreshInFlightRef.current = true
      try {
        const adsUrl = buildStoreApiUrl("/ads")
        const res = await fetchStoreRemote(adsUrl)
        if (!res.ok) return
        const payload = (await res.json()) as { data?: AdSlide[] }
        if (!cancelled && Array.isArray(payload.data)) {
          setLiveAds((prev) => (areAdsEqual(prev, payload.data ?? []) ? prev : (payload.data ?? [])))
        }
      } catch (error) {
        console.error(`[PromoBanner] Error fetching ads:`, error)
      } finally {
        refreshInFlightRef.current = false
      }
    }

    ;(async () => {
      const PusherModule = await import("pusher-js")
      if (cancelled) return
      const Pusher = PusherModule.default
      const pusher = new Pusher(key, { cluster })
      const channel = pusher.subscribe("storefront-ads-channel")
      const syncChannel = pusher.subscribe("storefront-sync-channel")
      const handler = () => void refreshAds()
      const syncHandler = (payload: { resource?: string }) => {
        if (payload?.resource === "ads") void refreshAds()
      }
      channel.bind("ads-updated", handler)
      syncChannel.bind("storefront-content-updated", syncHandler)

      cleanup = () => {
        channel.unbind("ads-updated", handler)
        syncChannel.unbind("storefront-content-updated", syncHandler)
        pusher.unsubscribe("storefront-ads-channel")
        pusher.unsubscribe("storefront-sync-channel")
        pusher.disconnect()
      }
    })()

    return () => {
      cancelled = true
      cleanup()
    }
  }, [])

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const adsUrl = buildStoreApiUrl("/ads")
        const res = await fetchStoreRemote(adsUrl)
        if (!res.ok) return
        const payload = (await res.json()) as { data?: AdSlide[] }
        if (Array.isArray(payload.data)) {
          setLiveAds((prev) => (areAdsEqual(prev, payload.data ?? []) ? prev : (payload.data ?? [])))
        }
      } catch (error) {
        console.error(`[PromoBanner] Interval refresh error:`, error)
      }
    }, 20000)

    return () => clearInterval(interval)
  }, [])

  if (liveAds.length === 0) return null

  return (
    <section className="w-full pt-8">
      <AdCarousel ads={liveAds} />
    </section>
  )
}

