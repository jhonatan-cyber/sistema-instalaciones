import { useEffect, useState } from "react"
import type { UseFormSetValue } from "react-hook-form"
import { rewriteImageUrl } from "@/lib/api"
import { buildStoreApiUrl, fetchStoreRemote } from "@/lib/store-api-root"
import { useToast } from "@/hooks/use-toast"
import type { CheckoutFormValues, StoreBranch } from "@/lib/checkout-types"

export function useCheckoutOptions(
  deliveryMethod: CheckoutFormValues["deliveryMethod"],
  setValue: UseFormSetValue<CheckoutFormValues>,
) {
  const [branches, setBranches] = useState<StoreBranch[]>([])
  const [isLoadingBranches, setIsLoadingBranches] = useState(true)
  const [checkoutQrImageUrl, setCheckoutQrImageUrl] = useState<string | null>(
    null,
  )
  const { toast } = useToast()

  useEffect(() => {
    if (deliveryMethod !== "pickup") {
      setValue("branchId", "")
      return
    }

    let isMounted = true

    void fetchStoreRemote(buildStoreApiUrl("/branches"))
      .then(async (response) => {
        const payload = await response.json().catch(() => null)

        if (!response.ok) {
          throw new Error(
            typeof payload?.error === "string"
              ? payload.error
              : "No se pudieron cargar las sucursales",
          )
        }

        return Array.isArray(payload?.data)
          ? (payload.data as StoreBranch[])
          : []
      })
      .then((data) => {
        if (!isMounted) return
        setBranches(data)
      })
      .catch((error) => {
        if (!isMounted) return
        setBranches([])
        toast({
          title: "No se pudieron cargar las sucursales",
          description:
            error instanceof Error ? error.message : "Intentá nuevamente.",
          variant: "destructive",
        })
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingBranches(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [deliveryMethod, setValue, toast])

  useEffect(() => {
    let isMounted = true

    void fetchStoreRemote(buildStoreApiUrl("/settings"))
      .then(async (response) => {
        const payload = await response.json().catch(() => null)
        if (!response.ok) return null
        const configuredUrl = payload?.data?.checkoutQrImageUrl
        if (typeof configuredUrl !== "string" || !configuredUrl.trim())
          return null
        return rewriteImageUrl(configuredUrl.trim())
      })
      .then((configuredUrl) => {
        if (!isMounted || !configuredUrl) return
        setCheckoutQrImageUrl(configuredUrl)
      })
      .catch(() => {
        // Keep null when there is no configured QR.
      })

    return () => {
      isMounted = false
    }
  }, [])

  return { branches, isLoadingBranches, checkoutQrImageUrl }
}
