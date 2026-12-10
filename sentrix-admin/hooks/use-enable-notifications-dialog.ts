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


  globalShowDialog = showDialog

  return {
    isOpen,
    showDialog,
    hideDialog
  }
}


export function showEnableNotificationsDialog() {
  if (globalShowDialog) {
    globalShowDialog()
  }
}