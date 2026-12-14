-- Fase 2 de "Par como precio al detal": se retira la modalidad Unidad de la base de datos.
-- La fase 1 (20261214163000_par_precio_detal) ya dejó la app sin leer ni escribir nada de esto.

BEGIN;

-- 1. Por si una pestaña con la versión anterior alcanzó a guardar una línea en Unidad.
UPDATE "ItemPedido" SET "modalidad" = 'PAR' WHERE "modalidad" = 'UNIDAD';

-- 2. Enum sin UNIDAD. Postgres no permite quitar un valor: se crea el tipo nuevo y se cambia.
CREATE TYPE "ModalidadVenta_new" AS ENUM ('PAR', 'DOCENA', 'CAJA');
ALTER TABLE "ItemPedido"
  ALTER COLUMN "modalidad" TYPE "ModalidadVenta_new" USING ("modalidad"::text::"ModalidadVenta_new");
ALTER TYPE "ModalidadVenta" RENAME TO "ModalidadVenta_old";
ALTER TYPE "ModalidadVenta_new" RENAME TO "ModalidadVenta";
DROP TYPE "ModalidadVenta_old";

-- 3. Columna precioUnidad. Su regla compartía restricción con los otros precios, y Postgres
--    borraría la restricción completa junto con la columna: se recrea sin ella para que
--    par, docena y caja sigan obligados a ser positivos.
ALTER TABLE "Producto" DROP CONSTRAINT "Producto_precios_positivos";
ALTER TABLE "Producto" DROP COLUMN "precioUnidad";
ALTER TABLE "Producto"
  ADD CONSTRAINT "Producto_precios_positivos" CHECK (
    ("precioPar"    IS NULL OR "precioPar"    > 0) AND
    ("precioDocena" IS NULL OR "precioDocena" > 0) AND
    ("precioCaja"   IS NULL OR "precioCaja"   > 0)
  );

COMMIT;
