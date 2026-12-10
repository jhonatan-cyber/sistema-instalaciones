// ── Contrato de cache del catálogo (segundos de revalidate) ───────────────
// Períodos centralizados: el catálogo público es dato estable que puede
// servirse desde cache ISR; los pedidos (getOrderById) son dato dinámico
// por-cliente y se excluyen de cache a propósito.
export const PROMO_REVALIDATE = 0 // precios promocionales siempre frescos
export const QUOTE_REVALIDATE = 0 // cotizaciones siempre con precios actuales
export const SEARCH_REVALIDATE = 0 // búsquedas siempre con precios actuales
export const CATALOG_REVALIDATE = 0 // catálogo sin caché de precios
export const DETAIL_REVALIDATE = 0 // detalle sin caché de precios
export const SETTINGS_REVALIDATE = 0 // configuración fresca
export const STATIC_REVALIDATE = 0 // categorías y marcas sin caché
export const ORDER_LOOKUP_CACHE = "no-store" as const // órdenes: dato dinámico por-cliente
