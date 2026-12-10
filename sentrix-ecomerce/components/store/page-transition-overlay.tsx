"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"

const WIPE_DURATION = 600

export function PageTransitionOverlay() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const locationKey = `${pathname}?${searchParams.toString()}`
  const previousLocation = useRef(locationKey)
  const [activeLocation, setActiveLocation] = useState<string | null>(null)

  useLayoutEffect(() => {
    if (previousLocation.current === locationKey) return

    previousLocation.current = locationKey
    setActiveLocation(locationKey)

    const timeoutId = window.setTimeout(() => setActiveLocation(null), WIPE_DURATION)
    return () => window.clearTimeout(timeoutId)
  }, [locationKey])

  if (activeLocation === null) return null

  return (
    <div
      key={activeLocation}
      aria-hidden="true"
      className="sentrix-page-transition-panel"
    />
  )
}