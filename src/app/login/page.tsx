import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoTatts } from "@/components/marca/Marca";
import { FormLogin } from "@/modules/auth/components/FormLogin";

export const metadata: Metadata = {
  title: "Ingresar al panel",
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-carbon-900 px-4 py-10 text-hueso [color-scheme:dark]">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <LogoTatts tamano={96} prioridad />
          <h1 className="font-display text-3xl text-oro">Panel de operaciones</h1>
          <p className="text-sm text-carbon-300">Pedidos, catálogo y reportes de Tatts Import.</p>
        </div>
        <div className="rounded-3xl bg-carbon-850 p-5 ring-1 ring-black/40">
          <Suspense fallback={<FormLogin destino="/admin" />}>
            <FormConDestino searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function FormConDestino({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next } = await searchParams;
  const destino = typeof next === "string" && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
  return <FormLogin destino={destino} />;
}
