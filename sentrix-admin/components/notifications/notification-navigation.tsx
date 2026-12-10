"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"





export function NotificationNavigation() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading } = useAuth()


  useEffect(() => {
    if (isLoading) return

    const redirectParam = searchParams.get('redirect')
    if (redirectParam && user) {


      const timer = setTimeout(() => {
        router.push(redirectParam)
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [searchParams, user, isLoading, router])


  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return
    }

    const handleMessage = (event: MessageEvent) => {



      if (event.data?.type === 'NOTIFICATION_NAVIGATE' && event.data?.url) {

        router.push(event.data.url)
      }
    }


    navigator.serviceWorker.addEventListener('message', handleMessage)



    return () => {
      navigator.serviceWorker.removeEventListener('message', handleMessage)
    }
  }, [router])

  return null
}
