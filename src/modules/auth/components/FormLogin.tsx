"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { btnOro, campoOscuro, cx } from "@/components/ui/estilos";
import { iniciarSesion, type EstadoLogin } from "../actions";

const inicial: EstadoLogin = { error: null };

export function FormLogin({ destino }: { destino: string }) {
  const [estado, accion, pendiente] = useActionState(iniciarSesion, inicial);
  return (
    <form action={accion} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={destino} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold">
          Contraseña del panel
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          aria-invalid={estado.error ? true : undefined}
          aria-describedby={estado.error ? "login-error" : undefined}
          className={campoOscuro}
        />
      </div>
      {estado.error && (
        <p id="login-error" role="alert" className="rounded-xl bg-red-500/15 px-3 py-2.5 text-sm text-red-300">
          {estado.error}
        </p>
      )}
      <button type="submit" className={cx(btnOro, "w-full py-3.5")} disabled={pendiente}>
        {pendiente && <LoaderCircle className="size-5 animate-spin" aria-hidden />}
        Entrar al panel
      </button>
    </form>
  );
}
