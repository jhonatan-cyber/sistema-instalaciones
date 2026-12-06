'use client'

import { useCallback, useEffect, useState } from 'react'
import { fileSystemManager, FileSaveOptions, FileSystemState } from '@/lib/file-system'

export function useFileSave() {
  const [state, setState] = useState<FileSystemState>(() => fileSystemManager.getState())
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    setState(fileSystemManager.getState())
  }, [])

  const saveFile = useCallback(async (content: Blob | string, options?: FileSaveOptions) => {
    setError(null)
    setIsSaving(true)
    try {
      await fileSystemManager.saveFile(content, options)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
    } finally {
      setIsSaving(false)
    }
  }, [])

  const saveText = useCallback(async (text: string, options?: FileSaveOptions) => {
    await saveFile(text, { ...options, mimeType: options?.mimeType || 'text/plain' })
  }, [saveFile])

  return {
    ...state,
    isSaving,
    error,
    saveFile,
    saveText,
  }
}
