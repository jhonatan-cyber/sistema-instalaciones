"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { SaleFormData } from "@/components/sales/use-sale-form-logic"

// ─── Constants ───────────────────────────────────────────────────────────────

const DRAFT_KEY_PREFIX = "somme-sale-draft"
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const DEBOUNCE_MS = 1500

// ─── Draft shape ─────────────────────────────────────────────────────────────

export interface SaleDraft {
  /** Serialized form data (excludes functions, nested react-hook-form internals) */
  data: SaleFormData
  /** Timestamp when the draft was saved */
  savedAt: number
  /** User ID who created the draft */
  userId: string
  /** Optional label for display (e.g. client name) */
  label?: string
}

// ─── Pure helpers (exported for testing) ─────────────────────────────────────

export function getDraftStorageKey(userId: string): string {
  return `${DRAFT_KEY_PREFIX}-${userId}`
}

export function isDraftValid(draft: SaleDraft | null): boolean {
  if (!draft || !draft.data) return false
  if (Date.now() - draft.savedAt > DRAFT_TTL_MS) return false
  return true
}

/**
 * Determine whether the form data is "dirty enough" to persist as a draft.
 * Skips saving when the form is essentially empty (default state).
 */
export function isDraftWorthSaving(data: SaleFormData): boolean {
  // Has at least one product with a real productId
  const hasProduct = data.items.some((item) => item.productId && item.productName)
  if (!hasProduct) return false

  // Has a client or manual client info
  const hasClient = data.isManualClient
    ? !!(data.clientName && data.clientName.trim())
    : !!data.clientId

  return hasClient || hasProduct
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export interface UseSaleDraftOptions {
  userId: string | undefined | null
  /** Whether we're editing an existing sale (drafts are only for new sales) */
  isEditing: boolean
}

export interface UseSaleDraftReturn {
  /** Whether a draft was found and is valid */
  hasDraft: boolean
  /** The saved draft data, if any */
  draft: SaleDraft | null
  /** Restore the draft into the form */
  restoreDraft: () => void
  /** Discard the draft without restoring */
  discardDraft: () => void
  /** Call to save current form data (debounced internally) */
  saveDraft: (data: SaleFormData) => void
  /** Force-clear the draft from storage */
  clearDraft: () => void
}

export function useSaleDraft({
  userId,
  isEditing,
}: UseSaleDraftOptions): UseSaleDraftReturn {
  const [draft, setDraft] = useState<SaleDraft | null>(null)
  const [hasDraft, setHasDraft] = useState(false)
  const [restoreSignal, setRestoreSignal] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestDataRef = useRef<SaleFormData | null>(null)

  const storageKey = userId ? getDraftStorageKey(userId) : null

  // ─── Load draft on mount ─────────────────────────────────────────────────

  useEffect(() => {
    if (isEditing || !storageKey) return

    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return

      const parsed: SaleDraft = JSON.parse(raw)
      if (isDraftValid(parsed)) {
        setDraft(parsed)
        setHasDraft(true)
      } else {
        // Expired — clean up
        localStorage.removeItem(storageKey)
      }
    } catch {
      // Corrupted data — remove
      localStorage.removeItem(storageKey)
    }
  }, [storageKey, isEditing])

  // ─── Save with debounce ──────────────────────────────────────────────────

  const saveDraft = useCallback(
    (data: SaleFormData) => {
      if (isEditing || !storageKey) return
      if (!isDraftWorthSaving(data)) return

      latestDataRef.current = data

      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }

      debounceRef.current = setTimeout(() => {
        const currentData = latestDataRef.current
        if (!currentData || !isDraftWorthSaving(currentData)) return

        const draftToSave: SaleDraft = {
          data: currentData,
          savedAt: Date.now(),
          userId: userId!,
          label: currentData.clientName || undefined,
        }

        try {
          localStorage.setItem(storageKey, JSON.stringify(draftToSave))
          setDraft(draftToSave)
          setHasDraft(true)
        } catch {
          // Storage full or not available — silently ignore
        }
      }, DEBOUNCE_MS)
    },
    [storageKey, isEditing, userId],
  )

  // ─── Restore ─────────────────────────────────────────────────────────────

  const restoreDraft = useCallback(() => {
    setRestoreSignal((n) => n + 1)
  }, [])

  // ─── Discard ─────────────────────────────────────────────────────────────

  const discardDraft = useCallback(() => {
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey)
      } catch {
        // ignore
      }
    }
    setDraft(null)
    setHasDraft(false)
  }, [storageKey])

  // ─── Clear (after successful submit) ─────────────────────────────────────

  const clearDraft = useCallback(() => {
    discardDraft()
  }, [discardDraft])

  // ─── Cleanup debounce on unmount ──────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])

  return {
    hasDraft,
    draft,
    restoreDraft,
    discardDraft,
    saveDraft,
    clearDraft,
    // Expose internal restore signal for the consumer to watch
    _restoreSignal: restoreSignal,
  } as UseSaleDraftReturn & { _restoreSignal: number }
}
