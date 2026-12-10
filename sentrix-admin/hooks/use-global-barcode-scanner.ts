"use client"
import { logger } from "@/lib/server/logger";

import { useEffect, useRef, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import type { Product } from "@/lib/types"
export function useGlobalBarcodeScanner() {
  const router = useRouter()
  const pathname = usePathname()
  const [barcodeBuffer, setBarcodeBuffer] = useState("")
  const barcodeTimerRef = useRef<NodeJS.Timeout | null>(null)
  const isSearchingRef = useRef(false)

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {

      if (isSearchingRef.current) return


      const target = e.target as HTMLElement
      const isInputField =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      const isSerialTextarea =
        target instanceof HTMLTextAreaElement &&
        target.dataset.barcodeTarget === 'serial-numbers'

      if (isSerialTextarea && e.key === 'Enter') {
        e.preventDefault()
        const currentValue = target.value || ""
        const trimmed = currentValue.trimEnd()
        if (trimmed.length > 0 && !trimmed.endsWith(",")) {
          const newValue = `${trimmed},`
          target.value = newValue
          target.dispatchEvent(new Event('input', { bubbles: true }))
          target.dispatchEvent(new Event('change', { bubbles: true }))
        }
        setBarcodeBuffer("")
        return
      }


      if (isInputField && !isSerialTextarea) {
        return
      }


      if (e.key === 'Enter' && barcodeBuffer.length > 0) {
        e.preventDefault()
        searchProductAndNavigate(barcodeBuffer)
        setBarcodeBuffer("")
        return
      }


      if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {

        if (barcodeTimerRef.current) {
          clearTimeout(barcodeTimerRef.current)
        }


        const newBuffer = barcodeBuffer + e.key
        setBarcodeBuffer(newBuffer)


        barcodeTimerRef.current = setTimeout(() => {
          setBarcodeBuffer("")
        }, 100)
      }
    }

    window.addEventListener('keydown', handleKeyPress)

    return () => {
      window.removeEventListener('keydown', handleKeyPress)
      if (barcodeTimerRef.current) {
        clearTimeout(barcodeTimerRef.current)
      }
    }
  }, [barcodeBuffer])

  async function searchProductAndNavigate(code: string) {
    if (isSearchingRef.current) return

    try {
      isSearchingRef.current = true
      toast.loading(`Buscando producto: ${code}...`, { id: 'barcode-search' })

      const params = new URLSearchParams()
      params.append('search', code)


      const salesModalOpen =
        document.querySelector('[data-modal="sale-form"]') !== null ||
        (pathname?.includes('/sales/new') && document.querySelector('#sale-form') !== null)

      if (salesModalOpen) {

        params.append('grouped', 'true')
        params.append('limit', '5')
      } else {
        params.append('limit', '1')
      }

      const response = await apiFetchJson<{ data: Product[] }>(`/api/products?${params.toString()}`)
      const data = response.data
      const results = Array.isArray(data) ? data : []

      if (results.length > 0) {

        if (salesModalOpen) {
          toast.dismiss('barcode-search')


          const ficha = results[0]


          window.dispatchEvent(new CustomEvent('barcode-add-to-cart', {
            detail: { ficha, code }
          }))
        } else {

          const product = results[0]

          toast.dismiss('barcode-search')
          toast.success(`Producto encontrado: ${product.name}`)


          sessionStorage.setItem('productSearch', code)
          if (product.categoryId) {
            sessionStorage.setItem('productCategoryId', product.categoryId)
          }


          if (pathname?.includes('/inventory')) {

            window.dispatchEvent(new CustomEvent('barcode-scanned', {
              detail: { code, categoryId: product.categoryId }
            }))
          } else {

            router.push('/inventory')
          }
        }
      } else {
        toast.dismiss('barcode-search')
        toast.error(`No se encontró ningún producto con el código: ${code}`)
      }
    } catch (error) {
      toast.dismiss('barcode-search')
      toast.error('Error al buscar el producto')
      logger.error('Error searching product:', error)
    } finally {
      isSearchingRef.current = false
    }
  }
}
