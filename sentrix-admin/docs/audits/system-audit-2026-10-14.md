# Auditoría del sistema — 14 de octubre de 2026

Este documento conserva la evidencia de la revisión inicial. Las correcciones posteriores se detallan al final, en «Resolución de los hallazgos».

Se revisó el código actual, incluidos los cambios locales de precios y búsqueda. Se ejecutaron la compilación de producción, lint, la suite general, pruebas de integración y comprobaciones de API sin sesión. Las operaciones de reproducción de ventas se realizaron exclusivamente en `somme_test`.

La compilación y las pruebas existentes no garantizan la seguridad ni la integridad de todos los casos. Se encontraron errores reproducibles que no están cubiertos por esas pruebas. Esta revisión no modificó la lógica de la aplicación.

## Hallazgos prioritarios

### 1. Crítico: recuperación de contraseña sin verificar identidad

[Ruta de recuperación](D:/DEV/somme.com/somme/app/api/auth/reset-password-ci/route.ts:20).

La petición exige únicamente un correo y `confirm: true`. Busca al usuario y reemplaza su contraseña por un hash de su CI; no verifica sesión, contraseña anterior, token de recuperación ni acceso al correo. Conocer el correo permite restablecer la contraseña de otra persona. El límite de solicitudes reduce la frecuencia, pero no comprueba identidad. Tampoco invalida las sesiones existentes.

Evidencia: revisión del flujo completo hasta `prisma.user.update` en la línea 71. No se invocó esta operación contra usuarios reales.

Corrección recomendada: token aleatorio de un solo uso, con vencimiento y entrega al correo verificado; invalidar sesiones al completar la recuperación.

### 2. Crítico: modificación de roles y operaciones internas sin autorización

[Edición de roles](D:/DEV/somme.com/somme/app/api/roles/[id]/route.ts:48), [recepción de compras](D:/DEV/somme.com/somme/app/api/purchases/[id]/receive/route.ts:13), [estado de usuarios](D:/DEV/somme.com/somme/app/api/users/[id]/toggle-status/route.ts:6).

Estos controladores llegan a sus operaciones de escritura sin comprobar sesión o permiso. La edición de roles permite modificar permisos, con riesgo de elevar privilegios. La recepción de compras modifica existencias y registra auditoría con el comprador almacenado, sin identificar al solicitante real.

Evidencia: revisión de controladores y adaptadores hasta los repositorios. La consulta de un rol existente respondió HTTP 200 sin cookies ni cabecera de autorización. Las escrituras vulnerables no se ejecutaron en los datos de trabajo.

Corrección recomendada: exigir permisos por operación en el servidor, validar sucursal cuando corresponda y registrar al usuario autenticado como actor.

### 3. Alto: exposición de datos internos sin iniciar sesión

[Comisiones](D:/DEV/somme.com/somme/app/api/commissions/route.ts:13), [planillas](D:/DEV/somme.com/somme/app/api/payrolls/route.ts:12), [detalle de producto](D:/DEV/somme.com/somme/app/api/products/[id]/route.ts:9), [detalle de cliente](D:/DEV/somme.com/somme/app/api/clients/[id]/route.ts:11).

Las consultas de comisiones, planillas y detalles de productos y clientes existentes respondieron HTTP 200 sin sesión. En cambio, los listados `/api/products` y `/api/clients` respondieron 401: proteger el listado no protege el detalle. El producto incluye precio de compra y el cliente contiene datos personales.

Corrección recomendada: cubrir tanto listados como detalles con autenticación y permisos, y limitar campos y sucursales según el rol.

### 4. Alto: la comprobación de sesión de la tienda siempre deja pasar

[Configuración de la tienda](D:/DEV/somme.com/somme/app/api/settings/storefront/route.ts:31).

`ensureAuthorized` es una función asíncrona, pero GET y PATCH ejecutan `if (!ensureAuthorized(request))` sin `await`. Una promesa es un valor verdadero; el controlador continúa incluso cuando la sesión no existe. Esto alcanza la edición de enlaces y del QR de pago.

Evidencia: GET devolvió HTTP 200 sin sesión; el mismo patrón está en PATCH, línea 50. No se modificó el QR ni los enlaces durante la auditoría.

Corrección recomendada: esperar la comprobación y exigir un permiso de administración para editar.

### 5. Alto: ventas que dejan stock negativo

[Descuento de existencias](D:/DEV/somme.com/somme/modules/sales/infrastructure/prisma/prisma-create-sale-repository.ts:173), [ajuste de stock](D:/DEV/somme.com/somme/modules/products-catalog/infrastructure/prisma/stock-movements.ts:14).

El servidor comprueba que el producto exista, pero no que su stock alcance. Aplica un incremento negativo sin condición sobre el stock disponible. El límite del formulario puede eludirse con una petición directa; tampoco cubre ventas simultáneas.

Reproducción en PostgreSQL de pruebas: stock inicial 1, cantidad vendida 2, venta completada y stock final −1. En la base de trabajo se contaron 0 productos con stock negativo al momento de la revisión.

Corrección recomendada: descuento atómico condicionado a stock suficiente, agregando cantidades cuando se repita un producto, dentro de la transacción.

### 6. Alto: total de venta y pagos inconsistentes

[Persistencia del total](D:/DEV/somme.com/somme/modules/sales/infrastructure/prisma/prisma-create-sale-repository.ts:127), [validador de creación](D:/DEV/somme.com/somme/modules/sales/domain/create-sale.ts:79), [normalización de pagos](D:/DEV/somme.com/somme/modules/sales/domain/payments.ts:97).

La creación persiste el subtotal y total recibidos sin recalcularlos desde las líneas. La normalización de pagos no comprueba que su suma coincida con el total; existe un validador de pagos, pero el flujo de creación no lo usa.

Reproducción en la base de pruebas: líneas por Bs 200, subtotal/total Bs 1, pago e ingreso de caja Bs 0,01, venta completada. Esto permite diferencias entre productos vendidos, ingreso registrado y reportes.

Corrección recomendada: recalcular y validar importes en el servidor, con precisión monetaria, y comprobar la suma de pagos antes de persistir.

### 7. Alto: venta con productos de otra sucursal

[Consulta de productos de la venta](D:/DEV/somme.com/somme/modules/sales/infrastructure/prisma/prisma-create-sale-repository.ts:67).

Se buscan productos por ID, sin exigir que pertenezcan a la sucursal de la venta. La ruta comprueba el acceso del vendedor a la sucursal elegida, pero no la pertenencia de cada producto a esa sucursal.

Reproducción en `somme_test`: venta en la sucursal A con un producto de la sucursal B; la venta se completó y descontó stock de B.

Corrección recomendada: validar sucursal, estado activo y disponibilidad de cada producto en el servidor.

### 8. Medio: validación de productos más débil en el servidor

[Validación de creación y actualización](D:/DEV/somme.com/somme/modules/products/domain/product.ts:31).

La creación solo comprueba el tipo numérico de `salePrice`; acepta valores negativos. La actualización únicamente comprueba que el cuerpo sea un objeto. La validación Zod utilizada en el formulario es más estricta, pero no está integrada en estas operaciones del servidor.

Evidencia: comprobaciones directas aceptaron precio de venta −10 y una actualización con stock −10 y precio −20. No se guardaron estos valores en la base de trabajo.

Corrección recomendada: compartir validación del servidor y formulario; validar números finitos, cantidades enteras, rangos y fechas.

### 9. Medio: precios distintos en el catálogo de cotización pública

[Catálogo para cotizar](D:/DEV/somme.com/somme/app/api/store/quote-products/route.ts:23).

Este endpoint llama directamente al mapper que devuelve `salePrice`. Omite el multiplicador que ahora aplica la API principal de la tienda y que se usa al guardar solicitudes de cotización. Por ejemplo, con precio de instalador 100 y factor 1,2, devuelve 100 mientras la solicitud se guarda con 120.

Evidencia: revisión del endpoint, mapper y creación de solicitudes. No se envió una cotización real.

Corrección recomendada: usar una única transformación de precios para todas las salidas y operaciones públicas.

### 10. Medio: permiso de precios que no existe en los roles

[API de precios](D:/DEV/somme.com/somme/app/api/settings/pricing/route.ts:38), [catálogo de permisos](D:/DEV/somme.com/somme/modules/roles/domain/permissions.ts:15).

La nueva API exige `settings:edit`, pero `settings` no figura entre los módulos válidos. Los administradores pasan por la excepción global de permisos; otros roles no pueden recibir este permiso desde el catálogo normal. Esto impide delegar la configuración de precios.

Evidencia: `parsePermission("settings:edit")` devolvió `null`. Este problema pertenece al cambio reciente de precios.

Corrección recomendada: definir el permiso en el catálogo y la interfaz de roles o usar un permiso existente acorde a la responsabilidad.

### 11. Medio: «Guardar Todo» informa éxito sin confirmar el guardado

[Configuraciones](<D:/DEV/somme.com/somme/app/(protected)/settings/page.tsx:47>).

El botón emite un evento, espera 1,2 segundos y muestra éxito. No recibe los resultados de las solicitudes; los errores de los componentes no se propagan a este bloque. Además, las pestañas no activas normalmente no están montadas y no reciben el evento.

Evidencia: revisión del flujo de guardado. Puede informar éxito aunque falle una petición o no participe un módulo.

Corrección recomendada: coordinar promesas de guardado y mostrar éxito únicamente al completar los cambios; permitir guardar cada sección de forma explícita.

## Verificaciones y límites

- Lint global: 0 errores, 3 advertencias.
- `npx next build`: compilación de producción, TypeScript y generación de 123 páginas completados. Advertencia de Turbopack por trazado de archivos en la exportación de productos.
- `npm run build`: falló durante `prisma generate` con EPERM al reemplazar la DLL del motor de Prisma cargada por el servidor de desarrollo en Windows. La compilación de Next por separado sí terminó; falta repetir el comando completo con el motor liberado.
- Integración: 7 archivos y 34 pruebas aprobados contra `somme_test`; las 23 migraciones se aplicaron en esa base nueva.
- Suite general: 290 archivos; 1.474 pruebas aprobadas y 2 fallidas por superar 10 segundos. Los fallos pertenecen a `cash-record-details-dialog.test.tsx` (error de descarga) y `sales-mobile-view.test.tsx` (menú de acciones). Al repetir ambos archivos con un trabajador, sus 17 pruebas pasaron, incluidos los dos casos fallidos. No se reprodujo un fallo funcional en ellos; la ejecución conjunta presenta sensibilidad a la carga. No se repitió toda la suite después.
- Lecturas de API sin sesión y comprobaciones de validadores: confirmadas. Reproducción de ventas: confirmada en la base aislada.
- No se hicieron escrituras de prueba en los datos de trabajo, restablecimientos reales de contraseñas ni pruebas destructivas sobre cuentas o roles.
- No se verificaron todos los recorridos de interfaz con distintos usuarios, ni pagos externos, correos, infraestructura de producción o funcionamiento offline. Esta revisión no certifica ausencia de otros errores.

## Orden recomendado de corrección

1. Cerrar recuperación de contraseñas y API sin permisos, empezando por roles y QR de pago.
2. Validar stock, sucursal, totales y pagos en las ventas; agregar pruebas de los casos reproducidos.
3. Unificar validación de productos y precios públicos.
4. Corregir permisos de configuración y confirmación del guardado.

## Resolución de los hallazgos

Se implementaron correcciones para los 11 hallazgos:

| Hallazgo                             | Corrección                                                                                                                                                                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recuperación por correo/CI           | El endpoint público está retirado (HTTP 410). El login indica solicitar recuperación administrativa. Usuarios permite establecer una contraseña nueva, valida su fortaleza y revoca sesiones al guardarla. Cambiar el CI ya no cambia la contraseña. |
| Roles y operaciones sin autorización | Las rutas internas identificadas requieren permisos antes de ejecutar sus operaciones. También se protegieron la invalidación de sesiones y los diagnósticos internos.                                                                               |
| Datos internos expuestos             | Las consultas requieren sesión y permisos. Los precios de compra se omiten para usuarios que no son administradores.                                                                                                                                 |
| Configuración de la tienda           | Se espera la comprobación de sesión y se exige `settings:edit` para cambios. Las actualizaciones parciales conservan los valores omitidos, incluido el QR.                                                                                           |
| Stock negativo                       | Los descuentos son atómicos y están condicionados a existencias suficientes. Se verificó rollback y competencia entre ventas simultáneas.                                                                                                            |
| Totales y pagos                      | Se calculan y validan importes con aritmética decimal, tanto al crear como al editar. Los subtotales de líneas se recalculan; los pagos guardados y el ledger permanecen consistentes con el total.                                                  |
| Productos de otra sucursal           | Se verifica la pertenencia y el estado activo del producto. Las rutas de ventas y compras verifican la sucursal del usuario sin continuar cuando falla la verificación. El cuerpo de la petición no puede sustituir el ID de venta de la URL.        |
| Validación de productos              | Creación y actualización comparten esquema en el servidor: precios finitos y válidos, stock entero no negativo y fechas válidas.                                                                                                                     |
| Precio público para cotizar          | Usa la misma transformación de precio de cliente que la tienda, con el multiplicador global vigente. Solo publica productos activos.                                                                                                                 |
| Permiso inexistente                  | `settings:view` y `settings:edit` están definidos y disponibles en el formulario de roles.                                                                                                                                                           |
| Guardado global engañoso             | Se retiró «Guardar Todo». Cada sección confirma su propia operación mediante su botón de guardado.                                                                                                                                                   |

Además se corrigieron textos dañados por codificación y se retiraron las advertencias de lint identificadas. No se cambiaron las contraseñas existentes ni se ejecutaron ventas de prueba en la base de trabajo.

La recuperación automática mediante correo no está implementada porque este proyecto no tiene configurado un proveedor de entrega. El flujo administrativo queda disponible en Usuarios → Editar → Nueva contraseña.

Validación final: 1.572 pruebas en 296 archivos aprobadas; 40 pruebas de integración en 7 archivos aprobadas contra la base aislada; las dos pruebas de estadísticas y exportación se repitieron tras los últimos ajustes y aprobaron. La compilación de producción, incluida la comprobación de TypeScript, terminó correctamente. Persiste una advertencia de trazado de archivos de Turbopack en la exportación, sin impedir la compilación.

## Seguimiento de cobertura — 10 de diciembre de 2026

Se revisaron las barreras de autorización y sucursal de los hallazgos 1–7 y las
pruebas que protegen los invariantes de ventas. `app/api/security-boundaries.test.ts`
cubre rechazo anónimo y sin permiso en rutas internas, la retirada del reset
público y los permisos de storefront; `lib/server/branch-access.test.ts` cubre
roles, sucursal asignada, recurso de otra sucursal y errores de verificación.
La prueba también detectó que `getBranchScope` podía confiar en un `userRole`
discordante entregado por el llamador. Se cambió para derivar el rol y alcance
solo del registro vigente de Prisma y se añadió una regresión para ese caso.

Las pruebas de integración de creación de ventas contienen regresiones para stock
insuficiente, productos repetidos, producto de otra sucursal, total/pago
manipulados, producto inactivo, concurrencia y rollback. No se volvieron a
ejecutar aquí: el setup trunca tablas en `somme_test`, y no se confirmó que esa
base local fuera desechable. Las pruebas unitarias de autorización, sucursal y
dominio de ventas sí se ejecutaron; esto no equivale a una auditoría de todos los
endpoints ni a una certificación de producción.
