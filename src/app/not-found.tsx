import Link from "next/link";
import { btnOro } from "@/components/ui/estilos";

export default function NoEncontrado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="titulo-oro text-6xl">404</p>
      <h1 className="font-display text-3xl">Esta página no existe</h1>
      <p className="text-suave">
        Puede que la referencia ya no esté en el catálogo o que el enlace esté incompleto.
      </p>
      <Link href="/catalogo" className={btnOro}>
        Ir al catálogo
      </Link>
    </main>
  );
}
