"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { COLOR } from "@/components/metricas/colores";
import { MESES, MESES_CORTOS, numero } from "@/components/metricas/periodo";
import { useMetrica } from "@/components/metricas/use-metrica";
import { Spinner } from "@/components/ui/modal";
import { obtenerMetasRiesgo } from "@/lib/api";
import type { MetricaMetaRiesgo } from "@/lib/types";

function textoProyeccion(m: MetricaMetaRiesgo): string {
  if (m.estado === "CUMPLIDA") return "Meta cumplida";
  if (!m.proyeccion) {
    return m.ritmoMensual > 0
      ? "A este ritmo no se cumple en los próximos 3 años"
      : "Sin avance en los últimos 3 meses: no hay ritmo para proyectar";
  }
  const cuando = `${MESES[m.proyeccion.mes - 1].toLowerCase()} ${m.proyeccion.anio}`;
  if (m.cumpleATiempo === false) {
    return `A este ritmo se cumple en ${cuando}, después del fin del proyecto`;
  }
  return `A este ritmo se cumple en ${cuando}`;
}

function Estado({ m }: { m: MetricaMetaRiesgo }) {
  if (m.estado === "CUMPLIDA") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-[11px] font-semibold text-ruralia-teal-text">
        <CheckCircle2 className="h-3 w-3" />
        Cumplida
      </span>
    );
  }
  if (m.estado === "EN_RIESGO") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        <AlertTriangle className="h-3 w-3" />
        En riesgo
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-[11px] font-semibold text-ruralia-teal-text">
      <TrendingUp className="h-3 w-3" />
      Al día
    </span>
  );
}

/**
 * Metas ordenadas por qué tan atrás van de su ritmo, con la proyección de
 * cumplimiento. Al elegir una, su gráfica: meta, lo esperado, lo real y la
 * proyección punteada.
 */
export function MetasRiesgo({
  proyectoId,
  limite = 8,
}: {
  proyectoId?: string;
  limite?: number;
}) {
  const { datos, cargando, error } = useMetrica(
    `riesgo|${proyectoId ?? ""}`,
    (token) => obtenerMetasRiesgo(token, proyectoId),
  );
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const [verTodas, setVerTodas] = useState(false);

  if (cargando) return <Spinner className="py-8" />;
  if (error || !datos) {
    return <p className="text-sm text-red-600">No se pudo cargar.</p>;
  }
  if (!datos.length) {
    return <p className="text-sm text-zinc-500">No hay metas en el Plan.</p>;
  }
  const enRiesgo = datos.filter((m) => m.estado === "EN_RIESGO").length;
  const visibles = verTodas ? datos : datos.slice(0, limite);
  const elegida = datos.find((m) => m.metaId === elegidaId) ?? datos[0];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <p className="mb-3 text-sm text-zinc-700">
          <span className="font-semibold text-zinc-900">{enRiesgo}</span> de{" "}
          {datos.length} metas van por debajo de lo que deberían llevar hoy.
        </p>
        <ul className="space-y-1.5">
          {visibles.map((m) => {
            const activa = m.metaId === elegida.metaId;
            return (
              <li key={m.metaId}>
                <button
                  type="button"
                  onClick={() => setElegidaId(m.metaId)}
                  aria-pressed={activa}
                  className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                    activa
                      ? "border-ruralia-teal bg-ruralia-teal-soft/60"
                      : "border-zinc-100 hover:border-ruralia-teal-border hover:bg-ruralia-teal-soft/30"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-medium text-zinc-900">
                      {m.meta}
                      {!proyectoId ? (
                        <span className="font-normal text-zinc-500">
                          {" "}
                          · {m.proyecto}
                        </span>
                      ) : null}
                    </span>
                    <Estado m={m} />
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    Lleva {numero(m.lleva)} de {numero(m.total)}
                    {m.esperado != null && m.estado !== "CUMPLIDA"
                      ? ` · debería llevar ${numero(m.esperado)}`
                      : ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {datos.length > limite ? (
          <button
            type="button"
            onClick={() => setVerTodas((v) => !v)}
            className="mt-2 rounded-lg px-2 py-1 text-sm font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft"
          >
            {verTodas ? "Ver menos" : `Ver las ${datos.length} metas`}
          </button>
        ) : null}
      </div>

      <DetalleMeta m={elegida} />
    </div>
  );
}

function DetalleMeta({ m }: { m: MetricaMetaRiesgo }) {
  const filas = m.serie.map((s) => ({
    mes: `${MESES_CORTOS[s.mes - 1]} ${String(s.anio).slice(2)}`,
    Lleva: s.real,
    "Debería llevar": s.esperado,
    Proyección: s.proyectado,
  }));
  return (
    <div className="rounded-xl border border-zinc-100 p-4">
      <p className="font-semibold text-zinc-900">{m.meta}</p>
      <p className="text-xs text-zinc-500">
        {m.subactividad} · {m.unidad}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Dato etiqueta="Lleva" valor={numero(m.lleva)} />
        <Dato
          etiqueta="Debería llevar hoy"
          valor={m.esperado != null ? numero(m.esperado) : "—"}
        />
        <Dato etiqueta="Ritmo por mes" valor={numero(m.ritmoMensual)} />
      </div>
      <p
        className={`mt-3 rounded-lg px-3 py-2 text-sm ${
          m.estado === "EN_RIESGO" || m.cumpleATiempo === false
            ? "bg-amber-50 text-amber-900"
            : "bg-ruralia-teal-soft/60 text-ruralia-teal-text"
        }`}
      >
        {textoProyeccion(m)}.
      </p>
      <div className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={filas} margin={{ left: 0, right: 12, top: 8 }}>
            <CartesianGrid stroke={COLOR.grisSuave} vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 11, fill: COLOR.texto }} />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: COLOR.texto }}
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
            <ReferenceLine
              y={m.total}
              stroke={COLOR.navy}
              strokeDasharray="2 4"
              label={{
                value: `Meta ${numero(m.total)}`,
                fontSize: 11,
                fill: COLOR.navy,
                position: "insideTopLeft",
              }}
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
              dot={{ r: 2 }}
            />
            <Line
              type="monotone"
              dataKey="Proyección"
              stroke={COLOR.ambar}
              strokeDasharray="4 4"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        Proyección con el ritmo promedio de los últimos 3 meses (solo jornadas
        aprobadas).
      </p>
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 px-2 py-2">
      <p className="text-lg font-semibold text-zinc-900">{valor}</p>
      <p className="text-[11px] text-zinc-500">{etiqueta}</p>
    </div>
  );
}
