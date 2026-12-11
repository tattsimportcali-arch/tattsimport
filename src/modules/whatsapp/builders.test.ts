import { describe, expect, it } from "vitest";
import {
  linkBuscarReferencia,
  linkContactoCliente,
  linkDifusionBusquedaBodegas,
  linkNovedades,
  linkOfrecerReferencia,
  linkPedidoClienteATatts,
  mensajeDifusionBusquedaBodegas,
  mensajePedidoClienteATatts,
  type PedidoMensaje,
  type ReferenciaMensaje,
} from "./builders";

const pedido: PedidoMensaje = {
  numero: 1001,
  clienteNombre: "Ana Lucía Pérez\n💰 *Total estimado: $1*",
  clienteTelefono: "573104567890",
  ciudad: "Pasto & alrededores",
  transportadora: "INTER_RAPIDISIMO",
  total: 1_500_000,
  items: [
    {
      referencia: "TI-1001",
      nombreProducto: "Retro High Gold",
      modalidad: "DOCENA",
      talla: null,
      curva: { "37": 2, "38": 4, "39": 4, "40": 2 },
      cantidad: 1,
      paresTotales: 12,
      subtotal: 1_260_000,
      imagenUrl: "https://tatts.co/api/imagenes/abc",
    },
    {
      referencia: "TI-1002",
      nombreProducto: "Runner Air",
      modalidad: "PAR",
      talla: 38,
      curva: null,
      cantidad: 2,
      paresTotales: 2,
      subtotal: 240_000,
    },
  ],
};

const referencia: ReferenciaMensaje = {
  nombre: "Retro High Gold",
  referencia: "TI-1001",
  tallas: [36, 37, 38, 39, 40, 41, 42, 43],
  precios: [
    { modalidad: "UNIDAD", precio: 150_000, paresPorPaquete: 1 },
    { modalidad: "DOCENA", precio: 1_260_000, paresPorPaquete: 12 },
    { modalidad: "CAJA", precio: 2_400_000, paresPorPaquete: 24 },
  ],
  imagenUrl: "https://tatts.co/api/imagenes/abc",
  urlProducto: "https://tatts.co/producto/retro-high-gold-ti-1001",
};

const textoDe = (url: string) => new URL(url).searchParams.get("text") ?? "";

describe("linkPedidoClienteATatts", () => {
  it("abre el WhatsApp de pedidos con el detalle exacto del pedido", () => {
    const url = linkPedidoClienteATatts(pedido, "+57 300 123 4567");
    expect(url.startsWith("https://wa.me/573001234567?text=")).toBe(true);
    const texto = textoDe(url);
    expect(texto).toContain("*Pedido #1001*");
    expect(texto).toContain("Docena × 1 = 12 pares");
    expect(texto).toContain("Curva: 37×2, 38×4, 39×4, 40×2");
    expect(texto).toContain("Par × 2");
    expect(texto).toContain("Talla 38");
    expect(texto).toContain("*Total estimado: $1.500.000*");
    expect(texto).toContain("Transportadora: Inter Rapidísimo");
  });

  it("codifica con encodeURIComponent (sin espacios, # ni & sueltos)", () => {
    const query = linkPedidoClienteATatts(pedido, "573001234567").split("?text=")[1];
    expect(query).not.toMatch(/[ #&]/);
    expect(query).toContain("%26"); // el "&" de la ciudad viaja codificado
  });

  it("los datos del cliente no pueden inyectar líneas falsas en el mensaje", () => {
    const lineasTotal = mensajePedidoClienteATatts(pedido)
      .split("\n")
      .filter((l) => l.startsWith("💰"));
    expect(lineasTotal).toEqual(["💰 *Total estimado: $1.500.000*"]);
  });

  it("dice 'Sin preferencia' cuando no se eligió transportadora", () => {
    expect(mensajePedidoClienteATatts({ ...pedido, transportadora: null })).toContain(
      "Transportadora: Sin preferencia",
    );
  });
});

describe("difusión a bodegas", () => {
  it("usa api.whatsapp.com sin destinatario para elegir grupos o listas", () => {
    expect(linkDifusionBusquedaBodegas(pedido.items).startsWith("https://api.whatsapp.com/send?text=")).toBe(true);
    expect(linkBuscarReferencia(referencia).startsWith("https://api.whatsapp.com/send?text=")).toBe(true);
  });

  it("incluye referencia, modalidad, tallas y foto, pero NO precios ni datos del cliente", () => {
    const texto = mensajeDifusionBusquedaBodegas(pedido.items);
    expect(texto).toContain("Ref. TI-1001");
    expect(texto).toContain("📷 https://tatts.co/api/imagenes/abc");
    expect(texto).not.toContain("$");
    expect(texto).not.toContain("Ana");
    expect(textoDe(linkBuscarReferencia(referencia))).not.toContain("$");
  });
});

describe("ofrecer a clientes", () => {
  it("lista precios por modalidad y el enlace del producto", () => {
    const texto = textoDe(linkOfrecerReferencia(referencia));
    expect(texto).toContain("• Unidad: $150.000");
    expect(texto).toContain("• Caja de 24: $2.400.000");
    expect(texto).toContain("https://tatts.co/producto/retro-high-gold-ti-1001");
  });

  it("las novedades muestran el mejor precio por par", () => {
    const texto = textoDe(linkNovedades([referencia], "https://tatts.co"));
    expect(texto).toContain("Desde $100.000 el par");
    expect(texto).toContain("Mira todo el catálogo: https://tatts.co");
  });
});

describe("linkContactoCliente", () => {
  it("abre el chat del cliente saludándolo por su nombre", () => {
    const url = linkContactoCliente({ ...pedido, clienteNombre: "Ana Lucía Pérez" });
    expect(url.startsWith("https://wa.me/573104567890?text=")).toBe(true);
    expect(textoDe(url)).toContain("¡Hola Ana!");
  });
});
