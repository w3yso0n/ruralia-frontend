const UNIDADES = [
  "",
  "UN",
  "DOS",
  "TRES",
  "CUATRO",
  "CINCO",
  "SEIS",
  "SIETE",
  "OCHO",
  "NUEVE",
  "DIEZ",
  "ONCE",
  "DOCE",
  "TRECE",
  "CATORCE",
  "QUINCE",
  "DIECISÉIS",
  "DIECISIETE",
  "DIECIOCHO",
  "DIECINUEVE",
  "VEINTE",
  "VEINTIÚN",
  "VEINTIDÓS",
  "VEINTITRÉS",
  "VEINTICUATRO",
  "VEINTICINCO",
  "VEINTISÉIS",
  "VEINTISIETE",
  "VEINTIOCHO",
  "VEINTINUEVE",
];
const DECENAS = [
  "",
  "",
  "",
  "TREINTA",
  "CUARENTA",
  "CINCUENTA",
  "SESENTA",
  "SETENTA",
  "OCHENTA",
  "NOVENTA",
];
const CENTENAS = [
  "",
  "CIENTO",
  "DOSCIENTOS",
  "TRESCIENTOS",
  "CUATROCIENTOS",
  "QUINIENTOS",
  "SEISCIENTOS",
  "SETECIENTOS",
  "OCHOCIENTOS",
  "NOVECIENTOS",
];

function hastaMil(n: number): string {
  if (n === 100) return "CIEN";
  const resto = n % 100;
  const decena =
    resto < 30
      ? UNIDADES[resto]
      : DECENAS[Math.floor(resto / 10)] +
        (resto % 10 ? ` Y ${UNIDADES[resto % 10]}` : "");
  return [CENTENAS[Math.floor(n / 100)], decena].filter(Boolean).join(" ");
}

function hastaMillon(n: number): string {
  const miles = Math.floor(n / 1000);
  const prefijo =
    miles === 0 ? "" : miles === 1 ? "MIL" : `${hastaMil(miles)} MIL`;
  return [prefijo, hastaMil(n % 1000)].filter(Boolean).join(" ");
}

/** $50.356.157.192 (con decimales solo si los hay). */
export function pesos(valor: number | null): string {
  if (valor == null) return "";
  return `$${new Intl.NumberFormat("es-CO", { minimumFractionDigits: Number.isInteger(valor) ? 0 : 2, maximumFractionDigits: 2 }).format(valor)}`;
}

/** "... PESOS MCTE ($50.356.157.192)", como se escribe en el convenio. */
export function pesosEnLetras(valor: number | null): string {
  if (valor == null) return "";
  const n = Math.floor(valor);
  // Fuera de rango o con centavos, solo en cifras.
  if (n !== valor || n <= 0 || n >= 1e12) return pesos(valor);
  const millones = Math.floor(n / 1e6);
  const resto = n % 1e6;
  const letras = [
    millones === 0
      ? ""
      : millones === 1
        ? "UN MILLÓN"
        : `${hastaMillon(millones)} MILLONES`,
    hastaMillon(resto),
  ]
    .filter(Boolean)
    .join(" ");
  return `${letras}${resto === 0 ? " DE" : ""} PESOS MCTE (${pesos(valor)})`;
}
