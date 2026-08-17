# ERP Inmobiliario — Fase 1

Monorepo con **Next.js 15** (frontend) + **Laravel 12** (API Sanctum) + **PostgreSQL**.

La marca no está fija: el producto se muestra como *ERP Inmobiliario* hasta que un administrador complete **Ajustes → Empresa**.

SUNAT / Nubefact, Bitrix24 y multiempresa real quedan para fases siguientes. El modelo de datos de `company_settings` (RUC, nombre, logo) es la base para conectar un PSE más adelante.

## Requisitos locales (Windows)

- PHP 8.4 (extensiones: curl, mbstring, openssl, pdo_sqlite, zip, gd, fileinfo)
- Composer
- Node.js 22
- Opcional: Docker Desktop (Postgres + Redis)

Este entorno usa un `php.ini` del proyecto en `tools/php.ini` para no modificar la instalación global de PHP.

## Arranque rápido (SQLite, sin Docker)

En PowerShell, desde la raíz del repo:

```powershell
.\scripts\dev.ps1
```

O en dos terminales:

```powershell
$env:PHPRC = "$PWD\tools"
cd apps\api
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

```powershell
cd apps\web
npm install
npm run dev
```

- Frontend: http://localhost:3000
- API: http://localhost:8000

### Usuarios demo

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@erp.test | password |
| Ventas | ventas@erp.test | password |
| Cobranza | cobranza@erp.test | password |
| Consulta | consulta@erp.test | password |

## Docker Compose

```bash
docker compose up --build
```

La API en Docker espera PostgreSQL. Copia `apps/api/.env.example` y ajusta `DB_CONNECTION=pgsql`.

## Módulos de fase 1

- Login y roles (admin, sales, collections, viewer)
- Dashboard KPIs
- Inventario jerárquico: proyecto → urbanización → etapa → manzana → lote
- **Mapa interactivo del plano**: sube PDF/imagen, traza lotes y colorea por estado (disponible, separado, vendido)
- CRM: clientes, prospectos, embudo, seguimiento
- Separaciones, cronograma de cuotas, pagos y mora
- Contratos PDF (DomPDF, cola síncrona en local)
- Ajustes de empresa (nombre, RUC, logo)

## Mapa de lotes (digitalización)

1. Ve a **Ventas → Obras** (`/inventario`).
2. En tu proyecto, pulsa **Digitalizar plano** o **Abrir mapa**.
3. Sube el **PDF o imagen** del plano (ej. Bosques del Sol II).
4. Modo **Rectángulo**: dos clics en esquinas opuestas del lote.
5. Modo **Polígono**: marca esquinas y **Cerrar polígono**.
6. En **Explorar**, haz clic en un lote para ver precio y estado; los colores se actualizan al separar o vender.

Si acabas de actualizar el código, ejecuta en `apps/api`:

```powershell
php artisan migrate
php artisan db:seed
```

## Deploy en Hostinger VPS

1. Ubuntu 22.04, Nginx, PHP 8.3+/8.4, PostgreSQL, Node 22, Supervisor.
2. Clonar el repo en `/var/www/erp`.
3. `apps/api`: `composer install --no-dev`, `.env` de producción, `php artisan migrate --seed`, `php artisan storage:link`, `php artisan config:cache`.
4. `apps/web`: `npm ci && npm run build`, servir `.next` con `next start` o exportar detrás de Nginx.
5. Nginx: `app.tudominio.com` → Next.js `:3000`; `api.tudominio.com` → `public/` de Laravel.
6. Supervisor: `php artisan queue:work` si cambias `QUEUE_CONNECTION` a `database` o `redis`.
7. SSL con Certbot.

## Fuera de alcance (siguientes fases)

- Facturación electrónica (Digifact / Nubefact → SUNAT)
- Multi-tenant (un RUC por inmobiliaria)
- Bitrix24, comisiones, escrituras/minutas
