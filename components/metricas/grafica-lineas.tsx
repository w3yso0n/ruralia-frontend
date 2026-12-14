"use client";

import { useMemo, useState } from "react";
import { FolderKanban } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { COLOR } from "@/components/metricas/colores";
import type { PeriodoMetricas } from "@/components/metricas/periodo";
import { useMetrica } from "@/components/metricas/use-metrica";
import { Spinner } from "@/components/ui/modal";
import { SelectorDesplegable } from "@/components/ui/selector-desplegable";
import { obtenerMetricaLineas } from "@/lib/api";

/** Color de "sin aprobar": teal medio, que se distinga del fondo y del hover. */
const COLOR_SIN_APROBAR = "#8fb9b3";

/**
 * Jornadas de ejecución del periodo por línea productiva (aguacate, plátano...).
 * Solo proyectos agrícolas. Sin proyecto en el filtro del dashboard, se puede
 * elegir uno dentro del widget; "Todos" suma los proyectos.
 */
export function GraficaLineas({
  periodo,
  proyectoId,
}: {
  periodo: PeriodoMetricas;
  proyectoId?: string;
}) {
  const { datos, cargando, error } = useMetrica(
    `lineas|${proyectoId ?? ""}|${periodo.desde}|${periodo.hasta}`,
    (token) =>
      obtenerMetricaLineas(token, {
        proyectoId,
        desde: periodo.desde,
        hasta: periodo.hasta,
      }),
  );
  const [proyectoElegido, setProyectoElegido] = useState("");

  const proyectos = useMemo(() => {
    const mapa = new Map<
      string,
      { id: string; nombre: string; total: number }
    >();
    for (const d of datos ?? []) {
      const p = mapa.get(d.proyectoId) ?? {
        id: d.proyectoId,
        nombre: d.proyecto,
        total: 0,
      };
      p.total += d.total;
      mapa.set(d.proyectoId, p);
    }
    return [...mapa.values()].sort((a, b) => b.total - a.total);
  }, [datos]);

  const filtro = proyectos.some((p) => p.id === proyectoElegido)
    ? proyectoElegido
    : "";

  const filas = useMemo(() => {
    const porLinea = new Map<string, { total: number; aprobadas: number }>();
    for (const d of datos ?? []) {
      if (filtro && d.proyectoId !== filtro) continue;
      const l = porLinea.get(d.linea) ?? { total: 0, aprobadas: 0 };
      l.total += d.total;
      l.aprobadas += d.aprobadas;
      porLinea.set(d.linea, l);
    }
    return [...porLinea.entries()]
      .sort((a, b) => b[1].total - a[1].total)
      .map(([linea, v]) => ({
        linea,
        Aprobadas: v.aprobadas,
        "Sin aprobar todavía": v.total - v.aprobadas,
      }));
  }, [datos, filtro]);

  if (cargando) return <Spinner className="py-8" />;
  if (error || !datos) {
    return <p className="text-sm text-red-600">No se pudo cargar.</p>;
  }
  if (!datos.length) {
    return (
      <p className="text-sm text-zinc-500">
        No hay jornadas de proyectos agrícolas en {periodo.etiqueta}.
      </p>
    );
  }
  const alto = Math.max(filas.length * 36 + 60, 180);

  return (
    <div>
      {!proyectoId ? (
        <div className="mb-3 max-w-xs">
          {proyectos.length > 1 ? (
            <SelectorDesplegable
              value={filtro}
              onChange={setProyectoElegido}
              opciones={proyectos.map((p) => ({
                id: p.id,
                nombre: p.nombre,
                subtitulo: `${p.total} jornadas`,
              }))}
              permitirVacio
              etiquetaVacio="Todos los proyectos agrícolas"
              placeholder="Todos los proyectos agrícolas"
              icono={FolderKanban}
            />
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-zinc-500">
              <FolderKanban className="h-3.5 w-3.5 text-ruralia-teal-muted" />
              {proyectos[0]?.nombre}
            </p>
          )}
        </div>
      ) : null}
      <div style={{ height: alto }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={filas}
            layout="vertical"
            margin={{ left: 8, right: 16 }}
          >
            <CartesianGrid horizontal={false} stroke={COLOR.grisSuave} />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fontSize: 12, fill: COLOR.texto }}
            />
            <YAxis
              type="category"
              dataKey="linea"
              width={120}
              tick={{ fontSize: 12, fill: COLOR.texto }}
            />
            <Tooltip
              cursor={{ fill: "#eef3f2" }}
              itemStyle={{ color: "#18181b" }}
              labelStyle={{ color: "#18181b", fontWeight: 600 }}
            />
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              formatter={(valor: string) => (
                <span style={{ color: "#3f3f46" }}>{valor}</span>
              )}
            />
            <Bar dataKey="Aprobadas" stackId="a" fill={COLOR.teal} />
            <Bar
              dataKey="Sin aprobar todavía"
              stackId="a"
              fill={COLOR_SIN_APROBAR}
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        Solo proyectos agrícolas. &ldquo;Sin aprobar todavía&rdquo;: en
        revisión, devueltas, en curso o planificadas.
      </p>
    </div>
  );
}
