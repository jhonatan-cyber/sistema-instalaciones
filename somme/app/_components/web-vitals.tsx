'use client'
import { logger } from "@/lib/server/logger";

import { useCallback } from "react"
import { useReportWebVitals } from "next/web-vitals"
type MetricEntryWithElement = PerformanceEntry & {
  element?: Element
}

type TimingEntry = MetricEntryWithElement & {
  renderTime?: number
  loadTime?: number
  size?: number
}

type WebVitalsMetric = {
  id: string
  name: string
  value: number
  rating: string
  entries?: PerformanceEntry[]
  navigationType?: string
}

declare global {
  interface Window {
    __webVitalsLast?: unknown
    __webVitalsLCP?: unknown
  }
}

const isEnabled = process.env.NEXT_PUBLIC_WEB_VITALS_LOG === "true"

export function WebVitals() {
  const handleWebVitals = useCallback((metric: WebVitalsMetric) => {
    if (!isEnabled) return

    const entry = metric.entries?.[0] as TimingEntry | undefined
    const element = entry?.element
    const entrySummary = entry
      ? {
          entryType: entry.entryType,
          name: entry.name,
          startTime: entry.startTime,
          duration: entry.duration,
          renderTime: entry.renderTime,
          loadTime: entry.loadTime,
          size: entry.size,
        }
      : undefined
    const elementSummary = element
      ? {
          tag: element.tagName,
          id: element.id,
          className: typeof element.className === "string" ? element.className : undefined,
        }
      : undefined

    const payload = {
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      id: metric.id,
      navigationType: metric.navigationType,
      element: elementSummary,
      entry: entrySummary,
    }

    if (typeof window !== "undefined") {
      window.__webVitalsLast = payload
      if (payload.name === "LCP") {
        window.__webVitalsLCP = payload
      }
    }

    logger.info("[WebVitals]", JSON.stringify(payload))
  }, [])

  useReportWebVitals(handleWebVitals)

  return null
}
