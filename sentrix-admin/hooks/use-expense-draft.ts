"use client"

import { useCallback, useEffect, useRef, useState } from "react"



const DRAFT_KEY_PREFIX = "somme-expense-draft"
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000
const DEBOUNCE_MS = 1500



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



export function getDraftStorageKey(userId: string): string {
  return `${DRAFT_KEY_PREFIX}-${userId}`
}

export function isDraftValid(draft: ExpenseDraft | null): boolean {
  if (!draft || !draft.data) return false
  if (Date.now() - draft.savedAt > DRAFT_TTL_MS) return false
  return true
}





export function isDraftWorthSaving(data: ExpenseDraftData): boolean {

  const hasDescription = !!data.description && data.description.trim().length >= 3
  const hasAmount = typeof data.amount === "number" && data.amount > 0
  return hasDescription || hasAmount
}



export interface UseExpenseDraftOptions {
  userId: string | undefined | null

  isEditing: boolean
}

export interface UseExpenseDraftReturn {
  hasDraft: boolean
  draft: ExpenseDraft | null

  loadDraft: () => void

  restoreDraft: () => void
  discardDraft: () => void
  saveDraft: (data: ExpenseDraftData) => void
  clearDraft: () => void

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

        }
      }, DEBOUNCE_MS)
    },
    [storageKey, isEditing, userId],
  )



  const restoreDraft = useCallback(() => {
    setRestoreSignal((n) => n + 1)
  }, [])



  const discardDraft = useCallback(() => {
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey)
      } catch {

      }
    }
    setDraft(null)
    setHasDraft(false)
  }, [storageKey])



  const clearDraft = useCallback(() => {
    discardDraft()
  }, [discardDraft])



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
