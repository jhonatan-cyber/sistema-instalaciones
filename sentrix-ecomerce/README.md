# SENTRIX Storefront

Frontend de comercio electrónico de SENTRIX (Next.js 16 App Router, React 19, TypeScript, Tailwind, Bun).

## Scripts

```bash
bun install --frozen-lockfile
bun run dev          # desarrollo en http://localhost:5001
bun run build        # build de producción
bun run start        # servidor de producción en http://localhost:5001
bun run test         # suite unitaria/integración (Vitest)
bun run lint         # ESLint
bun run type-check   # TypeScript
```

## Modos de acceso al backend

- **API directa:** si `NEXT_PUBLIC_STORE_API_URL` está definida, el navegador
  consume el dashboard directamente (`/api/store/*` del storefront no se usa).
- **Proxy del storefront:** si la variable está vacía, el navegador usa
  `/api/store/...` y la función Next.js hace el forwarding al dashboard.

El proxy de creación de pedidos (`app/api/store/orders/route.ts`) aplica un
límite de 8 MB por cuerpo y un límite de 20 pedidos por IP cada 10 minutos
(429 con `Retry-After`). En modo API directa esas protecciones no se ejecutan:
la carga debe quedar en el backend (o en un proxy común) para tenerlas.

## Seguimiento de pedidos

El cliente introduce el **código público de 8 caracteres** que recibe en la
confirmación de pedido (`ABC12345`). La API acepta tanto ese código como el
UUID interno del pedido: `getOrder` busca primero por id y, si no existe, por
`code`. Así el flujo de `/tracking` no depende de exponer el UUID.

## Pedido offline (outbox)

Si el checkout no puede contactar el backend (red caída, timeout, 5xx), el pedido
se persiste en un outbox IndexedDB (`somme-order-outbox`) con su
`Idempotency-Key` y se reintenta al cargar la app, al recuperar conexión o al
volver a la pestaña. La UI muestra un estado "Pedido en cola" con reintento
manual. Sin IndexedDB se usa localStorage como respaldo para payloads pequeños
(1 MB máximo); el voucher QR viaja con el pedido cuando el outbox es IndexedDB.

Cada reintento reutiliza la misma clave de idempotencia, por lo que un envío
llegado pero con respuesta perdida no duplica el pedido.

## Tests

```bash
bun run test
bun run test:coverage
```

Los tests cubren el outbox (cola, backoff, idempotencia, fallo permanente), el
fallo del checkout (estado pendiente), la búsqueda por código en el backend y
los límites 413/429 del proxy.