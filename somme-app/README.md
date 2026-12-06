# SOMME Mobile

Aplicación para Android, iOS y web construida con Expo, React Native y TypeScript.

## Desarrollo local

1. Asegúrate de que el ERP esté ejecutándose y accesible en el equipo.
2. Ejecuta `bun install`.
3. Ejecuta `bun run start` y abre la app en Expo Go o en el simulador disponible. El lanzador detecta la IP LAN actual del equipo y actualiza `EXPO_PUBLIC_API_URL` en `.env` antes de iniciar Expo; al cambiar de Wi-Fi, reinicia Expo para actualizarla.

El teléfono debe estar en una red que pueda alcanzar el equipo. Si el backend está en otro servidor, puedes indicar su dirección con `SOMME_API_URL` antes de iniciar Expo. Para probar en navegador ejecuta `bun run web`. En producción, configura `EXPO_PUBLIC_API_URL` con el origen HTTPS del backend en el entorno de build y agrega el origen de la web a `MOBILE_WEB_ORIGINS` en el backend (orígenes separados por coma). En desarrollo se permiten los orígenes `localhost` y el mismo hostname del API.

`EXPO_PUBLIC_API_URL` se incorpora al bundle móvil y no debe contener secretos.

## Verificaciones

- `bun run typecheck`
- `bun run lint`
- `bun run test` (o `bun run test:watch` durante el desarrollo)
- `bunx expo install --check`
- `bunx expo export --platform android`
- `bunx expo export --platform ios`

## Builds de distribución

Los perfiles `preview` y `production` están definidos en `eas.json`. Antes de ejecutar `bunx eas-cli build --profile preview` o `bunx eas-cli build --profile production`, vincula el proyecto a una cuenta EAS y configura credenciales y variables de backend para cada entorno; no se incluyen credenciales de firma ni publicación.

Los archivos de icono de `assets/images` todavía son los del template Expo y deben reemplazarse por el arte final de SOMME antes de distribuir la app.