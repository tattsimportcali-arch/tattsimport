import Image from "next/image";
import { cx } from "@/components/ui/estilos";

/** Foto del producto en marco cuadrado claro (las fotos de calzado suelen venir en fondo blanco). */
export function FotoProducto({
  imagenId,
  nombre,
  sizes,
  prioridad = false,
  className,
}: {
  imagenId: string | null;
  nombre: string;
  sizes: string;
  prioridad?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("relative aspect-square overflow-hidden bg-[#ecebe7]", className)}>
      {imagenId ? (
        <Image
          src={`/api/imagenes/${imagenId}`}
          alt={nombre}
          fill
          sizes={sizes}
          preload={prioridad}
          className="object-contain"
        />
      ) : (
        <div className="grid h-full place-items-center text-sm text-black/40">Sin foto</div>
      )}
    </div>
  );
}
