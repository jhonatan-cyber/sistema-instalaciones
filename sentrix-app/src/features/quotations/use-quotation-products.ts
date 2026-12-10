import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { getProducts } from "../../lib/mobile-api"
import type { MobileProduct } from "../../types/mobile"
import {
  getNextQuotationProductPage,
  getQuotationProductOptions,
  quotationProductsPageSize,
} from "./quotation-products"

export function useQuotationProducts({
  isFormOpen,
  isProductPickerOpen,
  token,
}: {
  isFormOpen: boolean
  isProductPickerOpen: boolean
  token: string | null
}) {
  const [products, setProducts] = useState<MobileProduct[]>([])
  const [productPage, setProductPage] = useState(0)
  const [productTotalPages, setProductTotalPages] = useState(0)
  const [productSearch, setProductSearch] = useState("")
  const [productLookupError, setProductLookupError] = useState<string | null>(
    null,
  )
  const [productLoadMoreError, setProductLoadMoreError] = useState<
    string | null
  >(null)
  const [isSearchingProducts, setIsSearchingProducts] = useState(false)
  const [isLoadingMoreProducts, setIsLoadingMoreProducts] = useState(false)
  const productRequestIdRef = useRef(0)
  const isLoadingMoreProductsRef = useRef(false)

  const productOptions = useMemo(
    () => getQuotationProductOptions(products),
    [products],
  )

  const resetProductSearch = useCallback(() => {
    productRequestIdRef.current += 1
    isLoadingMoreProductsRef.current = false
    setProducts([])
    setProductPage(0)
    setProductTotalPages(0)
    setProductLoadMoreError(null)
    setProductLookupError(null)
    setIsSearchingProducts(true)
    setIsLoadingMoreProducts(false)
  }, [])

  const clearProductSearch = useCallback(() => {
    setProductSearch("")
    setProductLookupError(null)
  }, [])

  const changeProductSearch = useCallback(
    (search: string) => {
      resetProductSearch()
      setProductSearch(search)
    },
    [resetProductSearch],
  )

  const loadNextProductPage = useCallback(() => {
    if (
      !token ||
      !isProductPickerOpen ||
      isSearchingProducts ||
      isLoadingMoreProductsRef.current
    )
      return
    const nextPage = getNextQuotationProductPage(productPage, productTotalPages)
    if (nextPage === null) return

    const requestId = productRequestIdRef.current
    const search = productSearch.trim()
    isLoadingMoreProductsRef.current = true
    setIsLoadingMoreProducts(true)
    setProductLoadMoreError(null)

    void getProducts(token, {
      ...(search ? { search } : {}),
      limit: quotationProductsPageSize,
      page: nextPage,
    })
      .then((response) => {
        if (requestId !== productRequestIdRef.current) return
        setProducts((current) => [...current, ...response.data])
        setProductPage(nextPage)
        setProductTotalPages(response.pagination.totalPages)
      })
      .catch(() => {
        if (requestId === productRequestIdRef.current)
          setProductLoadMoreError("No se pudieron cargar más productos.")
      })
      .finally(() => {
        if (requestId !== productRequestIdRef.current) return
        isLoadingMoreProductsRef.current = false
        setIsLoadingMoreProducts(false)
      })
  }, [
    isProductPickerOpen,
    isSearchingProducts,
    productPage,
    productSearch,
    productTotalPages,
    token,
  ])

  useEffect(() => {
    if (!isFormOpen || !isProductPickerOpen || !token) return

    let active = true
    const requestId = ++productRequestIdRef.current
    isLoadingMoreProductsRef.current = false
    const search = productSearch.trim()
    const timeout = setTimeout(
      () => {
        void getProducts(token, {
          ...(search ? { search } : {}),
          limit: quotationProductsPageSize,
          page: 1,
        })
          .then((response) => {
            if (!active || requestId !== productRequestIdRef.current) return
            setProducts(response.data)
            setProductPage(1)
            setProductTotalPages(Math.max(1, response.pagination.totalPages))
            setProductLookupError(null)
          })
          .catch(() => {
            if (active && requestId === productRequestIdRef.current) {
              setProducts([])
              setProductLookupError(
                "No se pudo cargar el catálogo de productos.",
              )
            }
          })
          .finally(() => {
            if (active && requestId === productRequestIdRef.current)
              setIsSearchingProducts(false)
          })
      },
      productSearch.trim() ? 250 : 0,
    )

    return () => {
      active = false
      clearTimeout(timeout)
      if (requestId === productRequestIdRef.current)
        productRequestIdRef.current += 1
    }
  }, [isFormOpen, isProductPickerOpen, productSearch, token])

  return {
    changeProductSearch,
    clearProductSearch,
    isLoadingMoreProducts,
    isSearchingProducts,
    loadNextProductPage,
    productLoadMoreError,
    productLookupError,
    productOptions,
    productSearch,
  }
}
