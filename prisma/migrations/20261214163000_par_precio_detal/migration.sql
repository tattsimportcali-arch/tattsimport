-- En calzado una unidad es un par: el precio al detal queda solo en "precioPar".
-- 1. Si alguna referencia tenía precio por unidad pero no por par, ese precio pasa a par.
UPDATE "Producto"
SET "precioPar" = "precioUnidad"
WHERE "precioPar" IS NULL AND "precioUnidad" IS NOT NULL;

-- 2. La columna vieja queda vacía. La app ya no la usa; la siguiente migración la elimina.
UPDATE "Producto"
SET "precioUnidad" = NULL
WHERE "precioUnidad" IS NOT NULL;
