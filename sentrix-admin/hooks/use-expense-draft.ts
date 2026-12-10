"use client"

import { useCallback, useEffect, useRef, useState } from "react"

// ─── Constants ───────────────────────────────────────────────────────────────

const DRAFT_KEY_PREFIX = "somme-expense-draft"
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const DEBOUNCE_MS = 1500

// ─── Draft shape ─────────────────────────────────────────────────────────────

export interface ExpenseDraftData {
  date: string
  time: string
  description: string
  amount: number
  category: string
  responsibleUserId: string
  branchId: string
  notes: string
}

export interface ExpenseDraft {
  data: ExpenseDraftData
  savedAt: number
  userId: string
  label?: string
}

// ─── Pure helpers (exported for testing) ─────────────────────────────────────

export function getDraftStorageKey(userId: string): string {
  return `${DRAFT_KEY_PREFIX}-${userId}`
}

export function isDraftValid(draft: ExpenseDraft | null): boolean {
  if (!draft || !draft.data) return false
  if (Date.now() - draft.savedAt > DRAFT_TTL_MS) return false
  return true
}

/**
 * Determine whether the form data is "dirty enough" to persist as a draft.
 * Skips saving when the form is essentially empty (default state).
 */
export function isDraftWorthSaving(data: ExpenseDraftData): boolean {
  // Must have a non-empty description or a positive amount
  const hasDescription = !!data.description && data.description.trim().length >= 3
  const hasAmount = typeof data.amount === "number" && data.amount > 0
  return hasDescription || hasAmount
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export interface UseExpenseDraftOptions {
  userId: string | undefined | null
  /** Whether we're editing an existing expense (drafts are only for new ones) */
  isEditing: boolean
}

export interface UseExpenseDraftReturn {
  hasDraft: boolean
  draft: ExpenseDraft | null
  /** Manually trigger loading a draft from storage */
  loadDraft: () => void
  /** Signal to the consumer that restore was requested */
  restoreDraft: () => void
  discardDraft: () => void
  saveDraft: (data: ExpenseDraftData) => void
  clearDraft: () => void
  /** Incremented each time restore is requested (consumer watches this) */
  _restoreSignal: number
}

export function useExpenseDraft({
  userId,
  isEditing,
}: UseExpenseDraftOptions): UseExpenseDraftReturn {
  const [draft, setDraft] = useState<ExpenseDraft | null>(null)
  const [hasDraft, setHasDraft] = useState(false)
  const [restoreSignal, setRestoreSignal] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestDataRef = useRef<ExpenseDraftData | null>(null)

  const storageKey = userId ? getDraftStorageKey(userId) : null

  // ─── Load draft (call manually when dialog opens) ────────────────────────

  const loadDraft = useCallback(() => {
    if (isEditing || !storageKey) return

    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) {
        setDraft(null)
        setHasDraft(false)
        return
      }

      const parsed: ExpenseDraft = JSON.parse(raw)
      if (isDraftValid(parsed)) {
        setDraft(parsed)
        setHasDraft(true)
      } else {
        localStorage.removeItem(storageKey)
        setDraft(null)
        setHasDraft(false)
      }
    } catch {
      localStorage.removeItem(storageKey)
      setDraft(null)
      setHasDraft(false)
    }
  }, [storageKey, isEditing])

  // ─── Save with debounce ──────────────────────────────────────────────────

  const saveDraft = useCallback(
    (data: ExpenseDraftData) => {
      if (isEditing || !storageKey) return
      if (!isDraftWorthSaving(data)) return

      latestDataRef.current = data

      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }

      debounceRef.current = setTimeout(() => {
        const currentData = latestDataRef.current
        if (!currentData || !isDraftWorthSaving(currentData)) return

        const draftToSave: ExpenseDraft = {
          data: currentData,
          savedAt: Date.now(),
          userId: userId!,
          label: currentData.description || undefined,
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

  // ─── Clear (alias for discard) ───────────────────────────────────────────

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
    loadDraft,
    _restoreSignal: restoreSignal,
  } as UseExpenseDraftReturn & { loadDraft: () => void }
}
