/** Une clases ignorando valores falsos. */
export function cx(...clases: Array<string | false | null | undefined>): string {
  return clases.filter(Boolean).join(" ");
}

const base =
  "inline-flex items-center justify-center gap-2 font-semibold select-none disabled:cursor-not-allowed disabled:opacity-50";

// ─── Tienda (colores del modo claro/oscuro) ─────────────────────────────────────────────────────
export const btnOro = cx(base, "sticker oro-metal rounded-xl px-5 py-3 text-[15px]");
export const btnWhatsApp = cx(base, "sticker rounded-xl bg-whatsapp px-5 py-3 text-[15px] text-black");
export const btnSecundario = cx(
  base,
  "rounded-xl border border-linea-fuerte px-4 py-2.5 text-sm text-texto hover:border-texto/40 hover:bg-realce",
);

// ─── Panel (fondo claro) ───────────────────────────────────────────────────────
export const btnPanelPrimario = cx(base, "sticker oro-metal rounded-lg px-4 py-2.5 text-sm");
export const btnPanelWhatsApp = cx(base, "sticker rounded-lg bg-whatsapp px-4 py-2.5 text-sm text-black");
export const btnPanelSecundario = cx(
  base,
  "rounded-lg border border-black/15 bg-white px-3.5 py-2 text-sm text-tinta hover:border-black/30",
);
export const btnPanelPeligro = cx(
  base,
  "rounded-lg border border-red-700/25 bg-white px-3.5 py-2 text-sm text-red-700 hover:bg-red-50",
);

export const campoPanel =
  "w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-tinta placeholder:text-black/35 focus:border-tinta focus:outline-none";
export const campoTienda =
  "w-full rounded-xl border border-linea-fuerte bg-superficie px-3.5 py-3 text-texto placeholder:text-suave focus:border-oro focus:outline-none aria-[invalid=true]:border-red-500";
/** Campo sobre fondo oscuro fijo (pantalla de ingreso al panel, que no cambia con el modo). */
export const campoOscuro =
  "w-full rounded-xl border border-carbon-600 bg-carbon-950 px-3.5 py-3 text-hueso placeholder:text-carbon-400 focus:border-oro focus:outline-none aria-[invalid=true]:border-red-400";
