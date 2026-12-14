# Tatts Import · Catálogo en línea + pedidos por WhatsApp

Catálogo web de la bodega de calzado **Tatts Import** (centro de Cali). El cliente arma su pedido por
**par (al detal), docena o caja (al por mayor)**, el pedido queda guardado y **se abre WhatsApp** con todo el detalle para
terminar la venta allá. El panel `/admin` sirve para atender pedidos, actualizar el catálogo cada día y
ver reportes **diarios, semanales y mensuales**.

## Stack

- **Next.js 16** (App Router, Server Actions, Cache Components) + **TypeScript**
- **Prisma 7** (driver adapter `pg`) + **PostgreSQL**
- **Tailwind CSS 4**, **Zod 4**, `jose` (sesión), `sharp` (fotos)
- Tipografía: **Permanent Marker** (titulares de brocha), **Anton** (precios y cifras) y **Montserrat** (textos),
  vía `next/font`: se descargan en la build y se sirven desde el mismo dominio, sin llamadas a Google.
- **Modo claro / oscuro** con botón en el encabezado: claro por defecto, se recuerda la elección y se aplica
  antes de pintar (sin destello). Los colores de la tienda son variables (`--t-*` en `globals.css`).
- Monolito modular: la lógica vive en `src/modules/*`; `src/app` solo compone pantallas.

## Arranque rápido

Requisitos: Node 24 (la misma versión que usa el deploy; con 22 también corre) y PostgreSQL 14+.

```bash
npm install                 # también genera el cliente de Prisma
cp .env.example .env        # y edita los valores
npm run db:migrate          # crea las tablas (los pedidos arrancan en #1001)
npm run db:seed             # 6 referencias de ejemplo con foto
npm run db:demo             # opcional: pedidos de las últimas 6 semanas para ver los reportes
npm run dev                 # http://localhost:3000  ·  panel: /admin
```

## Variables de entorno

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL que usa la app (en Neon, la *pooled*) |
| `DATABASE_URL_UNPOOLED` | Conexión directa para migraciones y seed (Neon). En local se puede omitir |
| `WHATSAPP_PEDIDOS` | WhatsApp de Pedidos, formato `573001234567` |
| `ADMIN_PASSWORD` | Contraseña del panel (mín. 10 caracteres). Cambiarla cierra todas las sesiones |
| `AUTH_SECRET` | Secreto para firmar la sesión (mín. 32 caracteres aleatorios) |
| `SITE_URL` | URL pública (enlaces y fotos en WhatsApp). En Vercel es opcional: usa el dominio del proyecto |
| `INSTAGRAM_URL`, `TIKTOK_URL` | Opcionales. Si están, aparecen sus iconos en la barra superior, la banda de comunidad y el pie |

La build no necesita estas variables ni la base de datos: se validan al primer uso real.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` / `build` / `start` | Desarrollo, build de producción y servidor |
| `npm run db:migrate` | Aplica migraciones en desarrollo |
| `npm run db:deploy` | Aplica migraciones en producción (correr en cada despliegue) |
| `npm run db:seed` / `db:demo` | Datos de ejemplo / pedidos de demostración |
| `npm run test` | Pruebas unitarias (Vitest): WhatsApp, fechas en hora de Colombia, CSV, reglas de negocio |
| `npm run typecheck` / `lint` | TypeScript y ESLint |

## Cómo funciona

**Tienda** (`src/app/(catalogo)`)
- Buscador por nombre o referencia, filtros por categoría (Dama, Caballero, Niño, Deportivo, Casual) y modalidad.
- En cada tarjeta se elige la modalidad y el precio cambia al instante. Par (el precio al detal: en calzado una unidad es un par) pide talla; Docena y Caja van con la curva estándar (ajustable en la página del producto).
- Carrito lateral → nombre, ciudad, WhatsApp y transportadora (opcional) → **Enviar Pedido por WhatsApp**: se guarda como `PENDIENTE_WPP` y se abre `wa.me` con el mensaje armado. Si el navegador bloquea la apertura, la página del pedido deja el botón a mano.

**Panel** (`/admin`, requiere contraseña)
- **Pedidos:** resumen de hoy, filtros (Hoy, Pendientes, Completados, Cancelados) y búsqueda. Marcar **Completado** o **Cancelado** es un clic. Al completar se puede registrar el **valor final** y la **ganancia**. Botón para buscar la mercancía en los **grupos de difusión** de bodegas.
- **Catálogo:** edición rápida para el día a día (precios por modalidad y "visible en la tienda" de todas las referencias, guardado en bloque), crear o duplicar referencias ("crear otra parecida"), tallas típicas por categoría, foto desde el celular (se comprime antes de subir), compartir una referencia o las **novedades de hoy** en listas de difusión de clientes.
- **Reportes:** Diario, Semanal (lunes a domingo) y Mensual, con navegación a períodos anteriores: pedidos generados vs. completados, vendido, estimado pendiente, ticket promedio, ganancia, pares/docenas/cajas movidas, top 5 referencias, tabla por día y **descarga CSV**.

## Tienda: portada y catálogo

- `/` portada: carrusel (3 diapositivas), beneficios, **Nuevos lanzamientos** (las 8 referencias más recientes),
  **Categorías** (Dama, Caballero, Niños, con la foto de su referencia más reciente), Quédate conectado
  (novedades por WhatsApp) y la banda de comunidad.
- `/catalogo` catálogo completo con búsqueda y filtros por categoría y modalidad.
- Fotos del carrusel: `public/hero/zapato-claro.webp` (modo claro) y `zapato-oscuro.webp` (modo oscuro).
  Para cambiarlas, reemplaza esos archivos por fotos propias con proporción parecida (cerca de 1:1).

## Estructura

```
prisma/                 schema, migración inicial (consecutivo desde #1001) y seed
src/app/(catalogo)/     tienda: catálogo, producto, página del pedido
src/app/admin/          panel: pedidos, productos (catálogo), reportes (+ /csv)
src/app/login/          acceso al panel
src/app/api/imagenes/   fotos servidas desde Postgres con caché inmutable
src/modules/
  whatsapp/builders.ts  enlaces y mensajes de WhatsApp (funciones puras + tests)
  reports/queries.ts    consultas agregadas por rango de fechas en America/Bogota
  reports/periodos.ts   lógica exacta de día/semana/mes en hora de Colombia
  orders/               acciones (crear, completar, cancelar…), consultas y estados
  products/             acciones, consultas en caché, curvas de tallas y modalidades
  cart/                 carrito en el navegador y carrito lateral
  auth/                 sesión firmada (JWT en cookie httpOnly)
src/proxy.ts            redirige a /login si no hay sesión (primera barrera)
```

## Decisiones técnicas

- **El total lo calcula el servidor.** El navegador solo envía producto, modalidad, talla/curva y cantidad; precios y total salen de la base de datos.
- **Dinero en pesos enteros** (`Int`), nunca `Float`.
- **Sin pedidos duplicados:** cada envío lleva una clave de idempotencia (doble toque o señal lenta no crean dos pedidos).
- **El enlace público del pedido usa un token aleatorio**, no el consecutivo (#1001 se puede adivinar).
- **Cada Server Action verifica la sesión.** Son endpoints POST públicos: el proxy no basta (se probó invocando acciones del panel desde rutas públicas).
- **Catálogo en caché** (`"use cache"` + `cacheTag`) e invalidado al instante con `updateTag` al guardar desde el panel: la tienda es rápida y siempre está al día.
- **Reportes en hora de Colombia:** se agrupa por la fecha de creación del pedido en `America/Bogota`, nunca por la zona del servidor (en Vercel, a las 7 p. m. de Cali ya sería "mañana").
- **CSV para Excel en español:** separador `;`, BOM UTF-8 y protección contra inyección de fórmulas.
- **Conexiones a la base en Vercel:** un solo pool `pg` por instancia, registrado con `attachDatabasePool`
  para que Vercel cierre las conexiones ociosas antes de suspender la función; la app usa la conexión
  *pooled* de Neon y las migraciones la directa.
- **Fotos en PostgreSQL**, convertidas a WebP (máx. 1200 px, sin metadatos GPS) y servidas con caché inmutable (navegador y CDN): cero servicios extra. Si el catálogo crece a miles de fotos, conviene moverlas a un almacenamiento de objetos (Vercel Blob, R2 o S3).

## Publicar en Vercel con Neon

El proyecto ya trae lo necesario: `vercel.json` aplica las migraciones en cada deploy de producción
(`scripts/vercel-build.mjs`), Prisma usa la conexión directa de Neon para migrar y la pooled para la app,
las fotos quedan en el CDN de Vercel, el límite de subida está ajustado a los 4.5 MB de Vercel,
Node queda fijo en 24.x (`package.json`) y las funciones en la región `iad1` (`vercel.json`).

1. **Sube el código a GitHub** en un repositorio **privado** (créalo vacío en github.com y luego):
   ```bash
   git init && git add . && git commit -m "Tatts Import"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/tatts-import.git
   git push -u origin main
   ```
   El `.gitignore` ya deja fuera `.env`, `node_modules` y el cliente generado de Prisma.
2. **Vercel → Add New → Project →** importa el repositorio. Vercel detecta Next.js solo; no cambies los comandos.
3. **Crea la base de datos:** en el proyecto de Vercel, pestaña **Storage → Create Database → Neon**.
   Elige la región **US East (N. Virginia)**: es la misma zona de las funciones (`iad1`, Washington D.C.),
   así cada consulta no cruza el continente. Conéctala a los entornos **Production** y **Preview**. La integración crea `DATABASE_URL` y
   `DATABASE_URL_UNPOOLED` automáticamente.
4. **Settings → Environment Variables**, agrega para Production (y Preview si la usas):
   `WHATSAPP_PEDIDOS`, `ADMIN_PASSWORD` y `AUTH_SECRET`. `SITE_URL` es opcional hasta que conectes tu dominio.
5. **Deploy.** El primer deploy de producción crea las tablas. Entra a `/admin` y carga tus referencias.
6. Opcional, referencias de ejemplo en la base de Neon (desde tu computador, con la conexión directa):
   `DATABASE_URL_UNPOOLED="postgresql://…" npm run db:seed`. **No** corras `db:demo` en producción:
   crea pedidos de prueba que se mezclarían con los reales en los reportes.
7. **Dominio propio:** Settings → Domains. Después pon `SITE_URL=https://tudominio.com` y vuelve a desplegar.

Notas:
- Los deploys de **preview** no migran, para no tocar la base de producción. Si activas en Neon una rama
  de base de datos por cada preview, agrega `MIGRAR_EN_PREVIEW=1` a las variables de Preview.
- El plan **Hobby** de Vercel es solo para uso personal no comercial: una tienda necesita el plan **Pro**.
  El plan gratuito de Neon alcanza para empezar (1 GB por proyecto); la base se suspende tras 5 minutos
  sin uso y la primera consulta después tarda un poco más.
- Si eliges otra región en Neon, cambia `regions` en `vercel.json` por la más cercana a esa región.
- El límite de intentos de login es en memoria: en Vercel cada instancia lleva su propio conteo.
  Para algo estricto, un contador compartido (por ejemplo Upstash Redis).
- Con plan Pro también funciona en Railway o en un VPS con `npm run build && npm start`,
  corriendo `npm run db:deploy` en cada despliegue.
