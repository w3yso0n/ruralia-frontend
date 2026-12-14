"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { COLOR_ESTADO, ETIQUETA_ESTADO } from "@/components/metricas/colores";
import { numero, type PeriodoMetricas } from "@/components/metricas/periodo";
import { useMetricaJornadas } from "@/components/metricas/tarjetas-jornadas";
import { Spinner } from "@/components/ui/modal";

const ESTADOS = [
  "aprobadas",
  "enRevision",
  "enCorreccion",
  "enCurso",
  "planificadas",
] as const;

/**
 * Jornadas del periodo por estado: una barra por proyecto (dashboard general,
 * con enlace al proyecto) o por subactividad (dentro de un proyecto).
 * Barras HTML apiladas: con nombres largos se leen mejor que un eje de recharts.
 */
export function GraficaEstadoGrupos({
  periodo,
  proyectoId,
}: {
  periodo: PeriodoMetricas;
  proyectoId?: string;
}) {
  const { datos, cargando, error } = useMetricaJornadas(periodo, proyectoId);
  if (cargando) return <Spinner className="py-8" />;
  if (error || !datos) {
    return <p className="text-sm text-red-600">No se pudo cargar.</p>;
  }
  const grupos = datos.grupos.slice(0, 12);
  if (!grupos.length) {
    return (
      <p className="text-sm text-zinc-500">
        No hay jornadas en {periodo.etiqueta}.
      </p>
    );
  }
  const maximo = Math.max(...grupos.map((g) => g.total), 1);

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {grupos.map((g) => (
          <li key={g.id}>
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              {proyectoId ? (
                <span
                  className="min-w-0 truncate text-zinc-800"
                  title={g.nombre}
                >
                  {g.nombre}
                </span>
              ) : (
                <Link
                  href={`/proyectos/${g.id}?tab=metricas`}
                  className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-zinc-900 hover:text-ruralia-teal-text hover:underline"
                  title={`Ver métricas de ${g.nombre}`}
                >
                  <span className="truncate">{g.nombre}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              )}
              {g.total > 0 ? (
                <span className="shrink-0 text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-900">
                    {numero(g.total)}
                  </span>{" "}
                  · {numero(g.aprobadas)} aprobadas
                </span>
              ) : (
                <span className="shrink-0 text-xs text-zinc-400">
                  Sin jornadas en este periodo
                </span>
              )}
            </div>
            <div
              className={`flex h-3 overflow-hidden rounded-full ${
                g.total > 0
                  ? "bg-zinc-100"
                  : "border border-dashed border-zinc-200"
              }`}
              style={{
                width:
                  g.total > 0
                    ? `${Math.max((g.total / maximo) * 100, 4)}%`
                    : "100%",
              }}
            >
              {ESTADOS.map((e) =>
                g[e] > 0 ? (
                  <span
                    key={e}
                    title={`${ETIQUETA_ESTADO[e]}: ${g[e]}`}
                    style={{
                      width: `${(g[e] / g.total) * 100}%`,
                      backgroundColor: COLOR_ESTADO[e],
                    }}
                  />
                ) : null,
              )}
            </div>
          </li>
        ))}
      </ul>
      <Leyenda />
    </div>
  );
}

export function Leyenda() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
      {ESTADOS.map((e) => (
        <span key={e} className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: COLOR_ESTADO[e] }}
          />
          {ETIQUETA_ESTADO[e]}
        </span>
      ))}
    </div>
  );
}
