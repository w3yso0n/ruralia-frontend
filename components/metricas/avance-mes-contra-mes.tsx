"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  MESES,
  numero,
  type PeriodoMetricas,
} from "@/components/metricas/periodo";
import { useMetrica } from "@/components/metricas/use-metrica";
import { Spinner } from "@/components/ui/modal";
import { obtenerAvanceMensual } from "@/lib/api";

function pct(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 1000) / 10 : 0;
}

/**
 * Por meta, qué porcentaje de la meta se avanzó en el mes elegido contra el
 * anterior ("octubre 4% → noviembre 5%"), o el acumulado a cada mes.
 */
export function AvanceMesContraMes({
  proyectoId,
  periodo,
}: {
  proyectoId: string;
  periodo: PeriodoMetricas;
}) {
  // Con un rango se toma el mes en que termina.
  const anio = periodo.mes?.anio ?? Number(periodo.hasta.slice(0, 4));
  const mes = periodo.mes?.mes ?? Number(periodo.hasta.slice(5, 7));
  const [vista, setVista] = useState<"MES" | "ACUMULADO">("MES");
  const { datos, cargando, error } = useMetrica(
    `avance|${proyectoId}|${anio}|${mes}`,
    (token) => obtenerAvanceMensual(token, proyectoId, anio, mes),
  );

  if (cargando) return <Spinner className="py-8" />;
  if (error || !datos) {
    return <p className="text-sm text-red-600">No se pudo cargar.</p>;
  }
  const nombreMes = MESES[datos.mes - 1].toLowerCase();
  const nombreAnterior = MESES[datos.anterior.mes - 1].toLowerCase();

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-700">
          {vista === "MES"
            ? `Qué parte de cada meta se avanzó en ${nombreAnterior} y en ${nombreMes}.`
            : `Avance acumulado de cada meta al cierre de ${nombreAnterior} y de ${nombreMes}.`}
        </p>
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-white p-1">
          {(
            [
              { id: "MES", texto: "Del mes" },
              { id: "ACUMULADO", texto: "Acumulado" },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={vista === o.id}
              onClick={() => setVista(o.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                vista === o.id
                  ? "bg-ruralia-teal text-white"
                  : "text-zinc-600 hover:bg-ruralia-teal-soft"
              }`}
            >
              {o.texto}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-100">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-ruralia-teal-soft/50 text-xs font-semibold text-ruralia-teal-text">
            <tr>
              <th className="px-4 py-2.5">Meta</th>
              <th className="px-4 py-2.5 text-right">Meta total</th>
              <th className="px-4 py-2.5 text-right capitalize">
                {nombreAnterior}
              </th>
              <th className="px-4 py-2.5" />
              <th className="px-4 py-2.5 text-right capitalize">{nombreMes}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {datos.filas.map((f) => {
              const antes =
                vista === "MES" ? f.mesAnterior : f.acumuladoAnterior;
              const ahora = vista === "MES" ? f.mes : f.acumulado;
              const pa = pct(antes, f.total);
              const pn = pct(ahora, f.total);
              const sube = pn > pa;
              return (
                <tr key={f.metaId}>
                  <td className="px-4 py-2.5">
                    <span className="font-medium text-zinc-900">{f.meta}</span>
                    <span className="block text-xs text-zinc-500">
                      {f.proceso} · {f.unidad}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-zinc-700">
                    {numero(f.total)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-zinc-700">
                    {numero(pa)}%
                    <span className="block text-xs text-zinc-400">
                      {numero(antes)}
                    </span>
                  </td>
                  <td className="px-1 py-2.5 text-center">
                    <ArrowRight className="mx-auto h-4 w-4 text-zinc-300" />
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    <span
                      className={`font-semibold ${
                        vista === "MES"
                          ? sube
                            ? "text-ruralia-teal-text"
                            : pn < pa
                              ? "text-amber-800"
                              : "text-zinc-900"
                          : "text-zinc-900"
                      }`}
                    >
                      {numero(pn)}%
                    </span>
                    <span className="block text-xs text-zinc-400">
                      {numero(ahora)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        Porcentaje de la meta total. Cuenta solo jornadas aprobadas.
      </p>
    </div>
  );
}
