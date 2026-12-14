/** Periodo de las métricas: un mes completo o un rango de fechas. */
export interface PeriodoMetricas {
  desde: string;
  hasta: string;
  /** "Noviembre 2026" o "1 nov 2026 – 15 dic 2026". */
  etiqueta: string;
  /** Mes y año si el periodo es un mes completo. */
  mes?: { anio: number; mes: number };
}

export const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

function dos(n: number) {
  return String(n).padStart(2, "0");
}

export function periodoDeMes(anio: number, mes: number): PeriodoMetricas {
  const ultimo = new Date(anio, mes, 0).getDate();
  return {
    desde: `${anio}-${dos(mes)}-01`,
    hasta: `${anio}-${dos(mes)}-${dos(ultimo)}`,
    etiqueta: `${MESES[mes - 1]} ${anio}`,
    mes: { anio, mes },
  };
}

export function periodoMesActual(): PeriodoMetricas {
  const hoy = new Date();
  return periodoDeMes(hoy.getFullYear(), hoy.getMonth() + 1);
}

export function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} ${MESES_CORTOS[m - 1]} ${a}`;
}

export function periodoDeRango(desde: string, hasta: string): PeriodoMetricas {
  return {
    desde,
    hasta,
    etiqueta: `${fechaCorta(desde)} – ${fechaCorta(hasta)}`,
  };
}

/** Etiqueta corta del periodo anterior, para "vs octubre". */
export function etiquetaAnterior(p: { desde: string; hasta: string }): string {
  const [a, m, d] = p.desde.split("-").map(Number);
  const fin = new Date(a, m, 0).getDate();
  if (d === 1 && p.hasta === `${a}-${dos(m)}-${dos(fin)}`) {
    return MESES[m - 1].toLowerCase();
  }
  return "el periodo anterior";
}

export function numero(valor: number): string {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(
    valor,
  );
}
