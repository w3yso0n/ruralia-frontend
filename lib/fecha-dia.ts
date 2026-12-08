/**
 * Convierte una fecha sin hora ("2026-12-01", o la misma a medianoche UTC) en
 * un Date local de ese día. `new Date("2026-12-01")` la toma como medianoche
 * UTC y en Colombia o México se muestra como el día anterior (30 de noviembre).
 * Si el valor trae una hora real, se respeta.
 */
export function aFechaLocal(valor: string | Date): Date {
  if (valor instanceof Date) return valor;
  const soloDia = /^(\d{4})-(\d{2})-(\d{2})(T00:00:00(\.0+)?Z?)?$/.exec(valor);
  if (soloDia) {
    return new Date(
      Number(soloDia[1]),
      Number(soloDia[2]) - 1,
      Number(soloDia[3]),
    );
  }
  return new Date(valor);
}
