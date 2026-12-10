






import "server-only"

import { buildStoreApiUrl } from "./store-api-root"
import type { ResolveStoreApiRootOptions } from "./store-api-root"







const REMOTE_STORE_OPTIONS: ResolveStoreApiRootOptions = {
  clientFallback: false,
  throwIfMissing: true,
}

export function getRemoteStoreOrdersUrl(orderId?: string) {
  const path = orderId ? `/orders/${encodeURIComponent(orderId)}` : "/orders"
  return buildStoreApiUrl(path, REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreQuoteRequestsUrl() {
  return buildStoreApiUrl("/quote-requests", REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreProductsUrl(search?: string) {
  return buildStoreApiUrl("/products", REMOTE_STORE_OPTIONS, search)
}

export function getRemoteStoreProductDetailUrl(productId: string) {
  return buildStoreApiUrl(`/products/${encodeURIComponent(productId)}`, REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreOnSaleProductsUrl() {
  return buildStoreApiUrl("/products/on-sale", REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreCategoriesUrl() {
  return buildStoreApiUrl("/categories", REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreBrandsUrl() {
  return buildStoreApiUrl("/brands", REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreSlidesUrl() {
  return buildStoreApiUrl("/slides", REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreAdsUrl() {
  return buildStoreApiUrl("/ads", REMOTE_STORE_OPTIONS)
}

export function getRemoteStoreSettingsUrl() {
  return buildStoreApiUrl("/settings", REMOTE_STORE_OPTIONS)
}
