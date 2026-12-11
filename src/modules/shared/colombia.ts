import { Transportadora } from "@/generated/prisma/enums";

export const TRANSPORTADORAS = [
  Transportadora.INTER_RAPIDISIMO,
  Transportadora.SERVIENTREGA,
  Transportadora.COORDINADORA,
  Transportadora.ENVIA,
] as const;

export const TRANSPORTADORA_NOMBRE: Record<Transportadora, string> = {
  INTER_RAPIDISIMO: "Inter Rapidísimo",
  SERVIENTREGA: "Servientrega",
  COORDINADORA: "Coordinadora",
  ENVIA: "Envía",
};

export function esTransportadora(valor: unknown): valor is Transportadora {
  return typeof valor === "string" && (TRANSPORTADORAS as readonly string[]).includes(valor);
}

/**
 * Sugerencias para el campo "Ciudad de destino" (no es una lista cerrada:
 * el cliente puede escribir cualquier municipio).
 */
export const CIUDADES_SUGERIDAS = [
  "Bogotá",
  "Medellín",
  "Cali",
  "Barranquilla",
  "Cartagena",
  "Bucaramanga",
  "Pereira",
  "Manizales",
  "Armenia",
  "Ibagué",
  "Neiva",
  "Pasto",
  "Popayán",
  "Cúcuta",
  "Santa Marta",
  "Valledupar",
  "Montería",
  "Sincelejo",
  "Villavicencio",
  "Tunja",
  "Florencia",
  "Quibdó",
  "Riohacha",
  "Yopal",
  "Mocoa",
  "Leticia",
  "Arauca",
  "San Andrés",
  "Buenaventura",
  "Palmira",
  "Tuluá",
  "Buga",
  "Cartago",
  "Jamundí",
  "Yumbo",
  "Soacha",
  "Bello",
  "Itagüí",
  "Envigado",
  "Soledad",
  "Dosquebradas",
  "Girardot",
  "Duitama",
  "Sogamoso",
  "Ipiales",
  "Tumaco",
  "Apartadó",
  "Barrancabermeja",
] as const;
