-- CreateEnum
CREATE TYPE "ModalidadVenta" AS ENUM ('UNIDAD', 'PAR', 'DOCENA', 'CAJA');

-- CreateEnum
CREATE TYPE "EstadoPedido" AS ENUM ('PENDIENTE_WPP', 'COMPLETADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "CategoriaCalzado" AS ENUM ('DAMA', 'CABALLERO', 'NINO', 'DEPORTIVO', 'CASUAL');

-- CreateEnum
CREATE TYPE "Transportadora" AS ENUM ('INTER_RAPIDISIMO', 'SERVIENTREGA', 'COORDINADORA', 'ENVIA');

-- CreateTable
CREATE TABLE "Producto" (
    "id" TEXT NOT NULL,
    "referencia" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "categoria" "CategoriaCalzado" NOT NULL,
    "precioUnidad" INTEGER,
    "precioPar" INTEGER,
    "precioDocena" INTEGER,
    "precioCaja" INTEGER,
    "paresPorCaja" INTEGER NOT NULL DEFAULT 12,
    "tallas" INTEGER[],
    "curvaDocena" JSONB NOT NULL,
    "curvaCaja" JSONB NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "imagenId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImagenProducto" (
    "id" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "datos" BYTEA NOT NULL,
    "ancho" INTEGER NOT NULL,
    "alto" INTEGER NOT NULL,
    "peso" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImagenProducto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "estado" "EstadoPedido" NOT NULL DEFAULT 'PENDIENTE_WPP',
    "clienteNombre" TEXT NOT NULL,
    "clienteTelefono" TEXT NOT NULL,
    "ciudad" TEXT NOT NULL,
    "transportadora" "Transportadora",
    "total" INTEGER NOT NULL,
    "valorFinal" INTEGER,
    "ganancia" INTEGER,
    "claveIdempotencia" TEXT NOT NULL,
    "completadoAt" TIMESTAMP(3),
    "canceladoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemPedido" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "productoId" TEXT,
    "referencia" TEXT NOT NULL,
    "nombreProducto" TEXT NOT NULL,
    "modalidad" "ModalidadVenta" NOT NULL,
    "talla" INTEGER,
    "curva" JSONB,
    "cantidad" INTEGER NOT NULL,
    "paresTotales" INTEGER NOT NULL,
    "precioUnitario" INTEGER NOT NULL,
    "subtotal" INTEGER NOT NULL,

    CONSTRAINT "ItemPedido_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Producto_referencia_key" ON "Producto"("referencia");

-- CreateIndex
CREATE UNIQUE INDEX "Producto_slug_key" ON "Producto"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Producto_imagenId_key" ON "Producto"("imagenId");

-- CreateIndex
CREATE INDEX "Producto_activo_categoria_idx" ON "Producto"("activo", "categoria");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_numero_key" ON "Pedido"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_token_key" ON "Pedido"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_claveIdempotencia_key" ON "Pedido"("claveIdempotencia");

-- CreateIndex
CREATE INDEX "Pedido_createdAt_idx" ON "Pedido"("createdAt");

-- CreateIndex
CREATE INDEX "Pedido_estado_createdAt_idx" ON "Pedido"("estado", "createdAt");

-- CreateIndex
CREATE INDEX "ItemPedido_pedidoId_idx" ON "ItemPedido"("pedidoId");

-- CreateIndex
CREATE INDEX "ItemPedido_referencia_idx" ON "ItemPedido"("referencia");

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_imagenId_fkey" FOREIGN KEY ("imagenId") REFERENCES "ImagenProducto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ── Ajustes manuales (Prisma no modela estas reglas, pero las conserva) ──────────

-- El consecutivo visible de pedidos arranca en #1001.
ALTER SEQUENCE "Pedido_numero_seq" RESTART WITH 1001;

-- Reglas de integridad a nivel de base de datos (defensa en profundidad).
ALTER TABLE "Producto"
  ADD CONSTRAINT "Producto_precios_positivos" CHECK (
    ("precioUnidad" IS NULL OR "precioUnidad" > 0) AND
    ("precioPar"    IS NULL OR "precioPar"    > 0) AND
    ("precioDocena" IS NULL OR "precioDocena" > 0) AND
    ("precioCaja"   IS NULL OR "precioCaja"   > 0)
  ),
  ADD CONSTRAINT "Producto_paresPorCaja_positivo" CHECK ("paresPorCaja" > 0);

ALTER TABLE "Pedido"
  ADD CONSTRAINT "Pedido_dinero_no_negativo" CHECK (
    "total" >= 0 AND ("valorFinal" IS NULL OR "valorFinal" >= 0)
  );

ALTER TABLE "ItemPedido"
  ADD CONSTRAINT "ItemPedido_cantidades_validas" CHECK ("cantidad" > 0 AND "paresTotales" > 0),
  ADD CONSTRAINT "ItemPedido_dinero_no_negativo" CHECK ("precioUnitario" >= 0 AND "subtotal" >= 0);
