/**
 * Seed de Tatts Import: 6 referencias de ejemplo (una o más por categoría) con foto.
 *   npm run db:seed            → solo productos (idempotente: se puede correr varias veces)
 *   npm run db:seed -- --demo  → además pedidos de las últimas 6 semanas para ver los reportes
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import sharp from "sharp";
import { PrismaClient } from "../src/generated/prisma/client";
import type { CategoriaCalzado, EstadoPedido, ModalidadVenta, Transportadora } from "../src/generated/prisma/enums";
import { curvaSugerida } from "../src/modules/products/curvas";
import { slugify } from "../src/lib/formato";
import { diaEnColombia, inicioDelDia, sumarDias } from "../src/modules/reports/periodos";

// Igual que prisma.config.ts: la conexión directa de Neon si está definida, si no DATABASE_URL.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL (o DATABASE_URL_UNPOOLED) en .env");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

// ─── Ilustraciones de producto (SVG → WebP) ────────────────────────────────────

type Colores = {
  fondo: [string, string];
  capellada: string;
  refuerzo: string;
  suela: string;
  piso: string;
  cordon: string;
  acento: string;
};

type Silueta = "alto" | "bajo" | "bota" | "clasico";

const CAPELLADA: Record<Silueta, string> = {
  alto: "M178 690 L172 470 Q170 392 236 384 L398 378 Q432 378 444 412 L472 500 Q566 540 694 580 Q826 616 872 652 Q892 671 882 690 Z",
  bajo: "M182 690 L180 566 Q184 502 252 496 L380 500 Q424 506 452 532 Q562 562 692 592 Q830 622 876 656 Q892 673 884 690 Z",
  bota: "M192 690 L186 372 Q188 342 222 340 L424 340 Q456 342 458 374 L462 520 Q566 560 692 592 Q830 622 872 656 Q890 673 880 690 Z",
  clasico: "M196 690 L194 604 Q200 562 264 556 L424 556 Q472 562 522 588 Q652 612 782 626 Q862 636 882 666 Q890 681 878 690 Z",
};

const PUNTERA: Record<Silueta, string> = {
  alto: "M704 583 Q826 616 872 652 Q892 671 882 690 L694 690 Q682 632 704 583 Z",
  bajo: "M702 594 Q830 622 876 656 Q892 673 884 690 L694 690 Q684 636 702 594 Z",
  bota: "M704 595 Q830 622 872 656 Q890 673 880 690 L700 690 Q690 640 704 595 Z",
  clasico: "M742 621 Q862 636 882 666 Q890 681 878 690 L732 690 Q724 650 742 621 Z",
};

const TALON: Record<Silueta, string> = {
  alto: "M178 690 L174 556 Q246 552 304 598 L336 690 Z",
  bajo: "M182 690 L181 590 Q246 588 300 626 L326 690 Z",
  bota: "M192 690 L189 560 Q262 556 318 604 L346 690 Z",
  clasico: "M196 690 L195 620 Q250 616 296 646 L316 690 Z",
};

const CORDONES: Record<Silueta, [number, number][]> = {
  alto: [[440, 420], [462, 456], [490, 490], [528, 512], [570, 530], [612, 548]],
  bajo: [[470, 540], [508, 552], [548, 564], [590, 574], [632, 584]],
  bota: [[460, 380], [462, 420], [466, 462], [480, 504], [520, 532], [566, 552], [612, 570]],
  clasico: [[540, 594], [572, 600], [604, 606]],
};

function svgCalzado(silueta: Silueta, c: Colores): string {
  const cordones = CORDONES[silueta]
    .map(([x, y]) => `<path d="M${x - 22} ${y - 6} L${x + 22} ${y + 8}" stroke="${c.cordon}" stroke-width="10" stroke-linecap="round"/>`)
    .join("");
  const insignia =
    silueta === "clasico"
      ? `<path d="M330 600 Q520 590 700 640" stroke="${c.acento}" stroke-width="4" fill="none" stroke-dasharray="10 10" opacity=".7"/>`
      : `<circle cx="${silueta === "bajo" ? 280 : 262}" cy="${silueta === "bajo" ? 560 : silueta === "bota" ? 470 : 500}" r="34" fill="${c.acento}"/>
         <text x="${silueta === "bajo" ? 280 : 262}" y="${(silueta === "bajo" ? 560 : silueta === "bota" ? 470 : 500) + 14}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="40" fill="${c.capellada}">T</text>`;
  const sueloAlto = silueta === "bajo" ? 64 : silueta === "clasico" ? 34 : 52;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="70%">
      <stop offset="0" stop-color="${c.fondo[0]}"/><stop offset="1" stop-color="${c.fondo[1]}"/>
    </radialGradient>
    <linearGradient id="brillo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="1000" fill="url(#bg)"/>
  <g transform="translate(500 540) scale(1.12) translate(-527 -560)">
    <ellipse cx="525" cy="${700 + sueloAlto + 22}" rx="390" ry="26" fill="#000" opacity=".14"/>
    <path d="M150 690 L866 690 Q906 690 902 ${712 + sueloAlto / 2} Q896 ${700 + sueloAlto} 852 ${700 + sueloAlto} L192 ${700 + sueloAlto} Q150 ${700 + sueloAlto} 148 ${716 + sueloAlto / 3} Z" fill="${c.suela}"/>
    <path d="M152 ${688 + sueloAlto - 14} L900 ${688 + sueloAlto - 14} Q894 ${700 + sueloAlto} 852 ${700 + sueloAlto} L192 ${700 + sueloAlto} Q156 ${700 + sueloAlto} 152 ${688 + sueloAlto - 14} Z" fill="${c.piso}"/>
    <path d="${CAPELLADA[silueta]}" fill="${c.capellada}"/>
    <path d="${PUNTERA[silueta]}" fill="${c.refuerzo}" opacity=".92"/>
    <path d="${TALON[silueta]}" fill="${c.refuerzo}" opacity=".92"/>
    ${insignia}
    ${cordones}
    <path d="${CAPELLADA[silueta]}" fill="url(#brillo)"/>
    <path d="${CAPELLADA[silueta]}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="5"/>
  </g>
</svg>`;
}

async function imagenWebp(silueta: Silueta, colores: Colores) {
  const { data, info } = await sharp(Buffer.from(svgCalzado(silueta, colores)))
    .resize(1000, 1000)
    .webp({ quality: 84 })
    .toBuffer({ resolveWithObject: true });
  return { datos: new Uint8Array(data), mime: "image/webp", ancho: info.width, alto: info.height, peso: info.size };
}

// ─── Datos ─────────────────────────────────────────────────────────────────────

const rango = (desde: number, hasta: number) =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

type Semilla = {
  referencia: string;
  nombre: string;
  categoria: CategoriaCalzado;
  descripcion: string;
  precioUnidad: number | null;
  precioPar: number | null;
  precioDocena: number | null;
  precioCaja: number | null;
  paresPorCaja: number;
  tallas: number[];
  silueta: Silueta;
  colores: Colores;
};

const productos: Semilla[] = [
  {
    referencia: "TI-1001",
    nombre: "Retro High Gold",
    categoria: "DEPORTIVO",
    descripcion: "Bota alta tipo retro en cuero sintético amarillo con detalles negros. Suela vulcanizada y plantilla acolchada.",
    precioUnidad: 150_000,
    precioPar: 120_000,
    precioDocena: 1_260_000,
    precioCaja: 2_400_000,
    paresPorCaja: 24,
    tallas: rango(36, 43),
    silueta: "alto",
    colores: { fondo: ["#fbf6e6", "#efe3bd"], capellada: "#f5c518", refuerzo: "#141414", suela: "#f7f3ea", piso: "#2a2a2a", cordon: "#141414", acento: "#141414" },
  },
  {
    referencia: "TI-1002",
    nombre: "Runner Air Blanco Hielo",
    categoria: "DEPORTIVO",
    descripcion: "Tenis running livianos, malla transpirable y entresuela de alta amortiguación.",
    precioUnidad: 120_000,
    precioPar: 98_000,
    precioDocena: 1_020_000,
    precioCaja: 1_440_000,
    paresPorCaja: 18,
    tallas: rango(35, 42),
    silueta: "bajo",
    colores: { fondo: ["#f4f7fb", "#dfe6ef"], capellada: "#f3f5f8", refuerzo: "#9aa6b5", suela: "#ffffff", piso: "#56677c", cordon: "#c9d2de", acento: "#2f8fe8" },
  },
  {
    referencia: "CB-2001",
    nombre: "Bota Urbana Café",
    categoria: "CABALLERO",
    descripcion: "Bota en cuero café con suela de taco antideslizante y cordón encerado.",
    precioUnidad: 185_000,
    precioPar: 160_000,
    precioDocena: 1_740_000,
    precioCaja: null,
    paresPorCaja: 12,
    tallas: rango(38, 43),
    silueta: "bota",
    colores: { fondo: ["#f7efe6", "#e8d6c2"], capellada: "#7a4a26", refuerzo: "#55321a", suela: "#3a2a1e", piso: "#1d1510", cordon: "#d9b26f", acento: "#d9b26f" },
  },
  {
    referencia: "NI-3001",
    nombre: "Escolar Clásico Negro",
    categoria: "NINO",
    descripcion: "Zapato colegial en cuero negro, suela cosida y horma cómoda. Temporada escolar.",
    precioUnidad: 75_000,
    precioPar: 62_000,
    precioDocena: 600_000,
    precioCaja: 1_080_000,
    paresPorCaja: 24,
    tallas: rango(27, 34),
    silueta: "clasico",
    colores: { fondo: ["#f2f2f2", "#dcdcdc"], capellada: "#161616", refuerzo: "#2b2b2b", suela: "#232323", piso: "#0b0b0b", cordon: "#3a3a3a", acento: "#8f8f8f" },
  },
  {
    referencia: "CS-4001",
    nombre: "Lona Casual Azul Marino",
    categoria: "CASUAL",
    descripcion: "Tenis de lona azul marino con suela de caucho blanca. Básico que se vende todo el año.",
    precioUnidad: 65_000,
    precioPar: 55_000,
    precioDocena: 540_000,
    precioCaja: 1_008_000,
    paresPorCaja: 24,
    tallas: rango(36, 42),
    silueta: "bajo",
    colores: { fondo: ["#eef2f8", "#d7deea"], capellada: "#1f3a63", refuerzo: "#16294a", suela: "#f6f4ef", piso: "#c9c2b4", cordon: "#f6f4ef", acento: "#f6f4ef" },
  },
  {
    referencia: "DA-5001",
    nombre: "Botín Dama Camel",
    categoria: "DAMA",
    descripcion: "Botín en gamuza sintética color camel, tacón bajo y cierre lateral.",
    precioUnidad: 135_000,
    precioPar: 115_000,
    precioDocena: 1_200_000,
    precioCaja: 1_728_000,
    paresPorCaja: 18,
    tallas: rango(35, 40),
    silueta: "bota",
    colores: { fondo: ["#faf1ea", "#ecd9c8"], capellada: "#c08a57", refuerzo: "#9c6a3d", suela: "#4a3426", piso: "#2a1d15", cordon: "#f1e2cf", acento: "#f1e2cf" },
  },
];

async function sembrarProductos() {
  for (const p of productos) {
    const { silueta, colores, ...datos } = p;
    const existente = await prisma.producto.findUnique({
      where: { referencia: p.referencia },
      select: { id: true, imagenId: true },
    });
    const base = {
      ...datos,
      slug: `${slugify(p.nombre)}-${slugify(p.referencia)}`,
      curvaDocena: curvaSugerida(p.tallas, 12),
      curvaCaja: curvaSugerida(p.tallas, p.paresPorCaja),
    };
    if (existente) {
      await prisma.producto.update({ where: { id: existente.id }, data: base });
      if (!existente.imagenId) {
        const img = await prisma.imagenProducto.create({ data: await imagenWebp(silueta, colores) });
        await prisma.producto.update({ where: { id: existente.id }, data: { imagenId: img.id } });
      }
      console.log(`  ↻ ${p.referencia} ${p.nombre}`);
    } else {
      const img = await prisma.imagenProducto.create({ data: await imagenWebp(silueta, colores) });
      await prisma.producto.create({ data: { ...base, imagenId: img.id } });
      console.log(`  ✓ ${p.referencia} ${p.nombre}`);
    }
  }
}

// ─── Pedidos de demostración (opcional, para ver los reportes con datos) ──────

/** Generador pseudoaleatorio con semilla: el demo sale igual en cada máquina. */
function aleatorio(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const NOMBRES = ["Ana Lucía Pérez", "Carlos Andrés Ruiz", "Luisa Fernanda Gómez", "Jhon Mosquera", "Diana Marcela Rojas", "Andrés Felipe Castaño", "Yuliana Restrepo", "Wilmer Angulo", "Paola Andrea Vélez", "Jorge Iván Quintero", "Sandra Milena Ortiz", "Brayan Steven Lozano"];
const CIUDADES = ["Pasto", "Medellín", "Barranquilla", "Quibdó", "Bogotá", "Pereira", "Popayán", "Buenaventura", "Neiva", "Ibagué", "Tuluá", "Cartagena"];
const TRANSPORTADORAS: (Transportadora | null)[] = ["INTER_RAPIDISIMO", "SERVIENTREGA", "COORDINADORA", "ENVIA", null];

async function sembrarPedidosDemo() {
  if ((await prisma.pedido.count()) > 0) {
    console.log("  · Ya hay pedidos: no se crean pedidos de demo");
    return;
  }
  const catalogo = await prisma.producto.findMany({ orderBy: { referencia: "asc" } });
  const azar = aleatorio(20261211);
  const elegir = <T,>(lista: readonly T[]) => lista[Math.floor(azar() * lista.length)];
  const hoy = diaEnColombia(new Date());
  const ahora = Date.now();

  type Borrador = { creado: Date; diasAtras: number };
  const borradores: Borrador[] = [];
  for (let diasAtras = 42; diasAtras >= 0; diasAtras--) {
    const cuantos = diasAtras === 0 ? 3 : Math.floor(azar() * 3.2); // 0–3 pedidos al día
    for (let n = 0; n < cuantos; n++) {
      const horaLocal = 8 + azar() * 11; // entre 8 a. m. y 7 p. m. de Colombia
      const creado = new Date(inicioDelDia(sumarDias(hoy, -diasAtras)).getTime() + horaLocal * 3_600_000);
      if (creado.getTime() < ahora) borradores.push({ creado, diasAtras });
    }
  }
  borradores.sort((a, b) => a.creado.getTime() - b.creado.getTime()); // consecutivo en orden cronológico

  for (const { creado, diasAtras } of borradores) {
    const lineas = Array.from({ length: 1 + Math.floor(azar() * 2.4) }, () => {
      const p = elegir(catalogo);
      const disponibles = (["UNIDAD", "PAR", "DOCENA", "CAJA"] as ModalidadVenta[]).filter(
        (m) => ({ UNIDAD: p.precioUnidad, PAR: p.precioPar, DOCENA: p.precioDocena, CAJA: p.precioCaja })[m] != null,
      );
      const modalidad = elegir(disponibles);
      const precio = { UNIDAD: p.precioUnidad, PAR: p.precioPar, DOCENA: p.precioDocena, CAJA: p.precioCaja }[modalidad]!;
      const porPaquete = modalidad === "DOCENA" ? 12 : modalidad === "CAJA" ? p.paresPorCaja : 1;
      const cantidad = modalidad === "CAJA" ? 1 : 1 + Math.floor(azar() * 2.5);
      const porCurva = modalidad === "DOCENA" || modalidad === "CAJA";
      return {
        productoId: p.id,
        referencia: p.referencia,
        nombreProducto: p.nombre,
        modalidad,
        talla: porCurva ? null : elegir(p.tallas),
        curva: porCurva ? (modalidad === "DOCENA" ? (p.curvaDocena as object) : (p.curvaCaja as object)) : undefined,
        cantidad,
        paresTotales: porPaquete * cantidad,
        precioUnitario: precio,
        subtotal: precio * cantidad,
      };
    });
    const total = lineas.reduce((a, l) => a + l.subtotal, 0);

    const dado = azar();
    const estado: EstadoPedido =
      diasAtras <= 1 ? (dado < 0.55 ? "PENDIENTE_WPP" : dado < 0.9 ? "COMPLETADO" : "CANCELADO")
      : dado < 0.68 ? "COMPLETADO" : dado < 0.86 ? "CANCELADO" : "PENDIENTE_WPP";
    const descuento = azar() < 0.3 ? Math.round((total * (azar() * 0.05)) / 1000) * 1000 : 0;
    const valorFinal = estado === "COMPLETADO" ? total - descuento : null;
    const ganancia =
      estado === "COMPLETADO" && azar() < 0.65 ? Math.round(((valorFinal ?? 0) * (0.14 + azar() * 0.1)) / 1000) * 1000 : null;

    await prisma.pedido.create({
      data: {
        estado,
        clienteNombre: elegir(NOMBRES),
        clienteTelefono: `57${300 + Math.floor(azar() * 25)}${String(Math.floor(azar() * 10_000_000)).padStart(7, "0")}`,
        ciudad: elegir(CIUDADES),
        transportadora: elegir(TRANSPORTADORAS),
        total,
        valorFinal,
        ganancia,
        claveIdempotencia: randomUUID(),
        createdAt: creado,
        completadoAt: estado === "COMPLETADO" ? new Date(creado.getTime() + 3 * 3_600_000) : null,
        canceladoAt: estado === "CANCELADO" ? new Date(creado.getTime() + 5 * 3_600_000) : null,
        items: { create: lineas },
      },
    });
  }
  console.log(`  ✓ ${borradores.length} pedidos de demostración (últimas 6 semanas)`);
}

async function main() {
  console.log("🌱 Sembrando referencias…");
  await sembrarProductos();
  if (process.argv.includes("--demo")) {
    console.log("🌱 Sembrando pedidos de demostración…");
    await sembrarPedidosDemo();
  }
  console.log("Listo ✅");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
