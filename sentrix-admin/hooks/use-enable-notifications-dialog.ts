import { useState, useCallback } from "react"

let globalShowDialog: (() => void) | null = null

export function useEnableNotificationsDialog() {
  const [isOpen, setIsOpen] = useState(false)

  const showDialog = useCallback(() => {
    setIsOpen(true)
  }, [])

  const hideDialog = useCallback(() => {
    setIsOpen(false)
  }, [])

  // Register global function
  globalShowDialog = showDialog

  return {
    isOpen,
    showDialog,
    hideDialog
  }
}

// Global function to show dialog from anywhere
export function showEnableNotificationsDialog() {
  if (globalShowDialog) {
    globalShowDialog()
  }
}