'use client'

import { useCallback, useEffect, useState } from 'react'
import { fileSystemManager, FilePickOptions, FileSystemState } from '@/lib/file-system'

export function useFilePicker() {
  const [state, setState] = useState<FileSystemState>(() => fileSystemManager.getState())
  const [files, setFiles] = useState<File[]>([])
  const [lastFile, setLastFile] = useState<File | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null)

  useEffect(() => {
    setState(fileSystemManager.getState())
  }, [])

  const pickFile = useCallback(async (options?: FilePickOptions) => {
    setError(null)
    try {
      const file = await fileSystemManager.pickFile(options)
      setLastFile(file)
      if (file) setFiles([file])
      return file
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
      return null
    }
  }, [])

  const pickFiles = useCallback(async (options?: FilePickOptions) => {
    setError(null)
    try {
      const picked = await fileSystemManager.pickFiles(options)
      setFiles(picked)
      setLastFile(picked[0] || null)
      return picked
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
      return []
    }
  }, [])

  const pickDirectory = useCallback(async () => {
    setError(null)
    try {
      const handle = await fileSystemManager.pickDirectory()
      setDirectoryHandle(handle)
      return handle
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
      return null
    }
  }, [])

  const reset = useCallback(() => {
    setFiles([])
    setLastFile(null)
    setDirectoryHandle(null)
    setError(null)
  }, [])

  return {
    ...state,
    files,
    lastFile,
    directoryHandle,
    error,
    pickFile,
    pickFiles,
    pickDirectory,
    reset,
  }
}
