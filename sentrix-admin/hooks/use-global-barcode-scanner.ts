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
      // Ignorar si ya está buscando
      if (isSearchingRef.current) return

      // Ignorar si el usuario está escribiendo en un input/textarea/select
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

      // Si está en un campo de entrada distinto al textarea de seriales, ignorar
      if (isInputField && !isSerialTextarea) {
        return
      }

      // Si presiona Enter, buscar con el código acumulado
      if (e.key === 'Enter' && barcodeBuffer.length > 0) {
        e.preventDefault()
        searchProductAndNavigate(barcodeBuffer)
        setBarcodeBuffer("")
        return
      }

      // Acumular caracteres alfanuméricos
      if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
        // Limpiar el timer anterior
        if (barcodeTimerRef.current) {
          clearTimeout(barcodeTimerRef.current)
        }

        // Agregar el carácter al buffer
        const newBuffer = barcodeBuffer + e.key
        setBarcodeBuffer(newBuffer)

        // Resetear el buffer después de 100ms de inactividad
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
      
      // Verificar si el formulario de ventas está visible (modal o página /sales/new)
      const salesModalOpen =
        document.querySelector('[data-modal="sale-form"]') !== null ||
        (pathname?.includes('/sales/new') && document.querySelector('#sale-form') !== null)
      
      if (salesModalOpen) {
        // Si el modal de ventas está abierto, buscar productos agrupados (fichas)
        params.append('grouped', 'true')
        params.append('limit', '5')
      } else {
        params.append('limit', '1')
      }
      
      const response = await apiFetchJson<{ data: Product[] }>(`/api/products?${params.toString()}`)
      const data = response.data
      const results = Array.isArray(data) ? data : []
      
      if (results.length > 0) {
        // Si el modal de ventas está abierto, agregar al carrito
        if (salesModalOpen) {
          toast.dismiss('barcode-search')
          
          // El primer resultado es la ficha más relevante
          const ficha = results[0]
          
          // Disparar evento personalizado con la ficha comercial
          window.dispatchEvent(new CustomEvent('barcode-add-to-cart', { 
            detail: { ficha, code } 
          }))
        } else {
          // Para inventario u otros módulos, usar el primer producto como antes
          const product = results[0]
          
          toast.dismiss('barcode-search')
          toast.success(`Producto encontrado: ${product.name}`)
          
          // Guardar en sessionStorage para que la página de inventario lo procese
          sessionStorage.setItem('productSearch', code)
          if (product.categoryId) {
            sessionStorage.setItem('productCategoryId', product.categoryId)
          }
          
          // Si ya estamos en inventario, disparar un evento personalizado para actualizar
          if (pathname?.includes('/inventory')) {
            // Disparar evento personalizado
            window.dispatchEvent(new CustomEvent('barcode-scanned', { 
              detail: { code, categoryId: product.categoryId } 
            }))
          } else {
            // Navegar a inventario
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
