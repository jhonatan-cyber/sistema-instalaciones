"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { SaleFormData } from "@/components/sales/use-sale-form-logic"



const DRAFT_KEY_PREFIX = "somme-sale-draft"
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000
const DEBOUNCE_MS = 1500



export interface SaleDraft {

  data: SaleFormData

  savedAt: number

  userId: string

  label?: string
}



export function getDraftStorageKey(userId: string): string {
  return `${DRAFT_KEY_PREFIX}-${userId}`
}

export function isDraftValid(draft: SaleDraft | null): boolean {
  if (!draft || !draft.data) return false
  if (Date.now() - draft.savedAt > DRAFT_TTL_MS) return false
  return true
}





export function isDraftWorthSaving(data: SaleFormData): boolean {

  const hasProduct = data.items.some((item) => item.productId && item.productName)
  if (!hasProduct) return false


  const hasClient = data.isManualClient
    ? !!(data.clientName && data.clientName.trim())
    : !!data.clientId

  return hasClient || hasProduct
}



export interface UseSaleDraftOptions {
  userId: string | undefined | null

  isEditing: boolean
}

export interface UseSaleDraftReturn {

  hasDraft: boolean

  draft: SaleDraft | null

  restoreDraft: () => void

  discardDraft: () => void

  saveDraft: (data: SaleFormData) => void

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

        localStorage.removeItem(storageKey)
      }
    } catch {

      localStorage.removeItem(storageKey)
    }
  }, [storageKey, isEditing])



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

    _restoreSignal: restoreSignal,
  } as UseSaleDraftReturn & { _restoreSignal: number }
}
