import Image from "next/image";
import Link from "next/link";
import { cx } from "@/components/ui/estilos";
import logo from "../../../public/brand/logo.webp";

export function LogoTatts({ tamano, className, prioridad }: { tamano: number; className?: string; prioridad?: boolean }) {
  return (
    <Image
      src={logo}
      alt="Tatts Import"
      width={tamano}
      height={tamano}
      preload={prioridad}
      className={cx("rounded-full ring-2 ring-black", className)}
    />
  );
}

export function Marca({ href = "/", subtitulo }: { href?: string; subtitulo?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="Tatts Import, inicio">
      <LogoTatts tamano={40} prioridad />
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl tracking-wide text-oro">Tatts Import</span>
        {subtitulo && <span className="mt-0.5 text-[11px] text-carbon-300">{subtitulo}</span>}
      </span>
    </Link>
  );
}
