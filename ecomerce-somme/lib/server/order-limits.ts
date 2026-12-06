/**
 * Límites del proxy de creación de pedidos.
 *
 * El body debe admitir un voucher QR de hasta 5 MB (base64 ~6.7 MB) más el
 * JSON del pedido; 8 MB deja margen sin permitir cargas arbitrarias.
 */
export const ORDER_BODY_MAX_BYTES = 8 * 1024 * 1024

export const ORDER_RATE_WINDOW_MS = 10 * 60 * 1000
export const ORDER_RATE_BLOCK_MS = 10 * 60 * 1000
export const ORDER_RATE_MAX_ATTEMPTS = 20