# SENTRIX Mobile

Aplicación para Android, iOS y web construida con Expo, React Native y TypeScript.

## Desarrollo local

1. Asegúrate de que el ERP esté ejecutándose y accesible en el equipo.
2. Ejecuta `bun install`.
3. Ejecuta `bun run start` para iniciar Expo. El lanzador detecta la IP LAN actual del equipo y actualiza `EXPO_PUBLIC_API_URL` en `.env` antes de iniciar Expo; al cambiar de Wi-Fi, reinicia Expo para actualizarla. Usa el puerto `5000`, el puerto local de Somme. En Expo Go, la app usa SQLite en memoria para permitir el desarrollo sin SQLCipher; los datos offline se pierden al cerrar la app. Para probar el almacenamiento cifrado persistente, instala un build nativo actualizado siguiendo las instrucciones de abajo.

El teléfono debe estar en una red que pueda alcanzar el equipo. En el APK, abre **Servidor local** en la pantalla de inicio de sesión e ingresa el origen del ERP, por ejemplo `http://192.168.1.20:5000` (sin `/api`). El valor se guarda en SecureStore y puedes cambiarlo al conectarte a otra red; cierra sesión para volver a la pantalla de login y editarlo. Solo se aceptan IP privadas IPv4. Usa HTTP únicamente en redes Wi-Fi confiables porque el tráfico no está cifrado. Para desarrollo puedes indicar `SOMME_API_URL` antes de iniciar Expo. Para probar en navegador ejecuta `bun run web`.

En despliegues con un backend público, configura `EXPO_PUBLIC_API_URL` con su origen HTTPS en el entorno de build y agrega el origen web a `MOBILE_WEB_ORIGINS` en el backend (orígenes separados por coma). En desarrollo se permiten los orígenes `localhost` y el mismo hostname del API.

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

Para generar un build actualizado con SQLCipher, ejecuta `bunx eas-cli build --profile preview --platform android` o `bunx eas-cli build --profile preview --platform ios`. Un update OTA o reiniciar Expo no incorpora cambios nativos. Instala el nuevo build encima de la app existente, sin desinstalarla ni borrar sus datos, para que la primera apertura pueda migrar la base local.

La conexión a servidores locales por HTTP y el permiso de red local se incorporan al build nativo; genera un APK nuevo para que estos cambios tengan efecto. Las IP configuradas son locales al dispositivo y pueden variar al cambiar de red.

En Android e iOS, los datos offline se guardan en SQLite cifrado con una clave protegida por SecureStore. La primera apertura de un build con SQLCipher migra los datos locales existentes y elimina la base sin cifrar solo después de comprobar la copia cifrada. En Expo Go, la base también vive únicamente en memoria y una base local anterior se conserva intacta para que pueda migrarse luego con un build nativo; las operaciones offline de la sesión actual se pierden al cerrar la app. En web, la base SQLite vive únicamente en memoria: al actualizar se elimina la base persistida antigua y las operaciones offline aún no sincronizadas no se conservan. La sesión web tampoco sobrevive a una recarga y los tokens antiguos se eliminan del almacenamiento del navegador.

Los archivos de icono de `assets/images` todavía son los del template Expo y deben reemplazarse por el arte final de SENTRIX antes de distribuir la app.