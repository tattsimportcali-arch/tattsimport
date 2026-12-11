import "server-only";
import sharp from "sharp";

// Vercel limita cada solicitud a 4.5 MB: la foto (ya comprimida en el navegador) debe quedar debajo.
export const PESO_MAXIMO_IMAGEN = 3.8 * 1024 * 1024;
const FORMATOS_ACEPTADOS = new Set(["jpeg", "png", "webp", "avif", "gif"]);

export class ErrorImagen extends Error {}

export type ImagenProcesada = {
  datos: Uint8Array<ArrayBuffer>;
  mime: string;
  ancho: number;
  alto: number;
  peso: number;
};

/**
 * Normaliza cualquier foto subida a WebP de máx. 1200 px:
 * - valida el formato REAL leyendo el archivo (no se confía en file.type),
 * - corrige la orientación EXIF de fotos de celular,
 * - descarta metadatos (EXIF/GPS: una foto tomada en la bodega no debe revelar su ubicación),
 * - limita píxeles para evitar "bombas" de descompresión.
 */
export async function procesarImagen(archivo: File): Promise<ImagenProcesada> {
  if (archivo.size > PESO_MAXIMO_IMAGEN) {
    throw new ErrorImagen("La foto pesa más de 4 MB. Tómala de nuevo o recórtala antes de subirla.");
  }
  const entrada = Buffer.from(await archivo.arrayBuffer());

  let formato: string | undefined;
  try {
    formato = (await sharp(entrada, { limitInputPixels: 50_000_000 }).metadata()).format;
  } catch {
    throw new ErrorImagen("El archivo no es una imagen válida");
  }
  if (!formato || !FORMATOS_ACEPTADOS.has(formato)) {
    throw new ErrorImagen("Formato no soportado. Usa JPG, PNG o WebP");
  }

  const { data, info } = await sharp(entrada, { limitInputPixels: 50_000_000 })
    .rotate()
    .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  return {
    datos: new Uint8Array(data),
    mime: "image/webp",
    ancho: info.width,
    alto: info.height,
    peso: info.size,
  };
}
