"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { COLOR } from "@/components/metricas/colores";
import { MESES_CORTOS, numero } from "@/components/metricas/periodo";
import { useMetrica } from "@/components/metricas/use-metrica";
import { Spinner } from "@/components/ui/modal";
import { obtenerMetricaTendencia } from "@/lib/api";

/**
 * Tendencia acumulada: lo que debería llevar según el desglose mensual del
 * Plan contra lo que lleva aprobado. Reemplaza a "Actividades completadas".
 */
export function GraficaTendencia({ proyectoId }: { proyectoId?: string }) {
  const { datos, cargando, error } = useMetrica(
    `tendencia|${proyectoId ?? ""}`,
    (token) => obtenerMetricaTendencia(token, proyectoId),
  );
  if (cargando) return <Spinner className="py-8" />;
  if (error || !datos) {
    return <p className="text-sm text-red-600">No se pudo cargar.</p>;
  }
  if (!datos.meses.length) {
    return (
      <p className="text-sm text-zinc-500">
        Todavía no hay metas divididas por meses ni jornadas aprobadas.
      </p>
    );
  }
  const filas = datos.meses.map((m) => ({
    mes: `${MESES_CORTOS[m.mes - 1]} ${String(m.anio).slice(2)}`,
    "Debería llevar": m.planeadoAcumulado,
    Lleva: m.aprobadoAcumulado,
  }));
  const ultimo = [...datos.meses]
    .reverse()
    .find((m) => m.aprobadoAcumulado != null);

  return (
    <div>
      {ultimo ? (
        <p className="mb-3 text-sm text-zinc-700">
          A {MESES_CORTOS[ultimo.mes - 1]} {ultimo.anio}: lleva{" "}
          <span className="font-semibold text-zinc-900">
            {numero(ultimo.aprobadoAcumulado ?? 0)}
          </span>{" "}
          de{" "}
          <span className="font-semibold text-zinc-900">
            {numero(ultimo.planeadoAcumulado)}
          </span>{" "}
          que debería llevar según el Plan.
        </p>
      ) : null}
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={filas} margin={{ left: 0, right: 16, top: 8 }}>
            <CartesianGrid stroke={COLOR.grisSuave} vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 12, fill: COLOR.texto }} />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12, fill: COLOR.texto }}
            />
            <Tooltip
              itemStyle={{ color: "#18181b" }}
              labelStyle={{ color: "#18181b", fontWeight: 600 }}
            />
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              formatter={(valor: string) => (
                <span style={{ color: "#3f3f46" }}>{valor}</span>
              )}
            />
            <Line
              type="monotone"
              dataKey="Debería llevar"
              stroke={COLOR.gris}
              strokeDasharray="6 4"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="Lleva"
              stroke={COLOR.teal}
              strokeWidth={3}
              dot={{ r: 3 }}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        Acumulado. &ldquo;Debería llevar&rdquo; sale del desglose mensual de
        cada meta en el Plan; &ldquo;Lleva&rdquo; cuenta solo jornadas
        aprobadas.
      </p>
    </div>
  );
}
