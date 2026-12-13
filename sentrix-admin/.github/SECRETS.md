## GitHub Secrets

Estos secrets deben existir en el repositorio o en el environment `production` para que `.github/workflows/deploy-admin.yml` pueda conectarse al VPS:

- `VPS_HOST`
- `VPS_USERNAME`
- `VPS_SSH_KEY`
- `VPS_PORT`

La configuración de la aplicación se mantiene en `/var/www/somme/.env` en el VPS; no se carga desde GitHub Secrets ni se debe subir al repositorio. Debe contener las variables requeridas por la aplicación, `NODE_ENV=production` y URLs públicas HTTPS. El workflow valida el archivo antes de modificar el despliegue, elimina un `.env.production` antiguo y conserva `.env`.

El checkout del VPS conserva la raíz del monorepo en `/var/www/somme`; los comandos de administración y el proceso PM2 trabajan desde `/var/www/somme/sentrix-admin`, cargando la configuración de runtime desde el `.env` de la raíz.

Secret opcional:

- `SLACK_WEBHOOK`
