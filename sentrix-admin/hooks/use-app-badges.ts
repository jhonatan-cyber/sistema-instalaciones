




'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  incrementAppBadge,
  decrementAppBadge,
  setAppBadge,
  clearAppBadge,
  getAppBadgeCount,
  getAppBadgeState,
  isBadgesSupported,

} from '@/lib/app-badges'

export interface UseAppBadgesOptions {



  autoSync?: boolean




  initialCount?: number
}


















export function useAppBadges(options: UseAppBadgesOptions = {}) {
  const { autoSync = false, initialCount = 0 } = options

  const [count, setCount] = useState(initialCount)
  const [isSupported, setIsSupported] = useState(false)


  useEffect(() => {
    setIsSupported(isBadgesSupported())


    if (initialCount > 0) {
      setAppBadge(initialCount)
    }


    if (autoSync) {
      const currentCount = getAppBadgeCount()
      setCount(currentCount)
    }
  }, [initialCount, autoSync])

  const handleIncrement = useCallback(async () => {
    await incrementAppBadge()
    setCount((prev) => prev + 1)
  }, [])

  const handleDecrement = useCallback(async () => {
    await decrementAppBadge()
    setCount((prev) => Math.max(prev - 1, 0))
  }, [])

  const handleSet = useCallback(async (newCount: number) => {
    await setAppBadge(newCount)
    setCount(newCount)
  }, [])

  const handleClear = useCallback(async () => {
    await clearAppBadge()
    setCount(0)
  }, [])

  const getState = useCallback(() => {
    return getAppBadgeState()
  }, [])

  return {
    count,
    isSupported,
    increment: handleIncrement,
    decrement: handleDecrement,
    set: handleSet,
    clear: handleClear,
    getState,
  }
}













export function useSyncBadgeWithUnread(unreadCount: number) {
  useEffect(() => {
    const syncBadge = async () => {
      await setAppBadge(unreadCount)
    }

    syncBadge()
  }, [unreadCount])
}
