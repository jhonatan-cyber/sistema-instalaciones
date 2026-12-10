import { useState, useEffect } from "react"

export interface NotificationStatus {
  isSupported: boolean
  permission: NotificationPermission | null
  hasSubscription: boolean
  isActive: boolean
}

export function useNotificationStatus() {
  const [status, setStatus] = useState<NotificationStatus>({
    isSupported: false,
    permission: null,
    hasSubscription: false,
    isActive: false
  })

  const checkStatus = async () => {

    if (typeof window === "undefined" || !("Notification" in window)) {
      setStatus({
        isSupported: false,
        permission: null,
        hasSubscription: false,
        isActive: false
      })
      return
    }

    const permission = Notification.permission
    let hasSubscription = false


    const hasSubscribedBefore = localStorage.getItem('notifications-subscribed') === 'true'


    if (permission === "granted" && "serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready
        const subscription = await registration.pushManager.getSubscription()
        hasSubscription = !!subscription
      } catch  {

        hasSubscription = hasSubscribedBefore
      }
    }

    const isActive = permission === "granted" && (hasSubscription || hasSubscribedBefore)

    setStatus({
      isSupported: true,
      permission,
      hasSubscription,
      isActive
    })
  }

  useEffect(() => {
    checkStatus()


    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'notifications-subscribed') {
        checkStatus()
      }
    }

    window.addEventListener('storage', handleStorageChange)


    const interval = setInterval(checkStatus, 30000)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [])

  return {
    status,
    refresh: checkStatus
  }
}