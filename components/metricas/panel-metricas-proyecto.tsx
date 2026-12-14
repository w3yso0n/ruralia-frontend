"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarRange,
  LineChart as IconoTendencia,
  Sprout,
} from "lucide-react";
import { AvanceMesContraMes } from "@/components/metricas/avance-mes-contra-mes";
import { BloqueMetrica } from "@/components/metricas/bloque-metrica";
import { GraficaEstadoGrupos } from "@/components/metricas/grafica-estado-grupos";
import { GraficaLineas } from "@/components/metricas/grafica-lineas";
import { GraficaTendencia } from "@/components/metricas/grafica-tendencia";
import { MetasRiesgo } from "@/components/metricas/metas-riesgo";
import {
  periodoMesActual,
  type PeriodoMetricas,
} from "@/components/metricas/periodo";
import { SelectorPeriodo } from "@/components/metricas/selector-periodo";
import { FilaTarjetasJornadas } from "@/components/metricas/tarjetas-jornadas";

/**
 * Pestaña Métricas del proyecto: lo mismo que el dashboard general, pero
 * solo de este proyecto y con el avance mes contra mes.
 */
export function PanelMetricasProyecto({
  proyectoId,
  tipoProyecto,
}: {
  proyectoId: string;
  tipoProyecto?: string;
}) {
  const [periodo, setPeriodo] = useState<PeriodoMetricas>(periodoMesActual);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ruralia-teal-border bg-white p-4">
        <div>
          <h3 className="font-semibold text-zinc-900">Métricas del proyecto</h3>
          <p className="text-xs text-zinc-500">
            Jornadas de ejecución (sin línea base). El periodo aplica a las
            tarjetas, estados, líneas productivas y mes contra mes.
          </p>
        </div>
        <SelectorPeriodo valor={periodo} onChange={setPeriodo} />
      </div>

      <FilaTarjetasJornadas periodo={periodo} proyectoId={proyectoId} />

      <div className="grid gap-5 xl:grid-cols-2">
        <BloqueMetrica
          titulo="Jornadas por estado y subactividad"
          descripcion={periodo.etiqueta}
          icono={BarChart3}
        >
          <GraficaEstadoGrupos periodo={periodo} proyectoId={proyectoId} />
        </BloqueMetrica>
        {tipoProyecto === "AGRICOLA" || !tipoProyecto ? (
          <BloqueMetrica
            titulo="Jornadas por línea productiva"
            descripcion={periodo.etiqueta}
            icono={Sprout}
          >
            <GraficaLineas periodo={periodo} proyectoId={proyectoId} />
          </BloqueMetrica>
        ) : null}
      </div>

      <BloqueMetrica
        titulo="Avance mes contra mes"
        descripcion="Por meta: porcentaje avanzado en cada mes, o acumulado"
        icono={CalendarRange}
      >
        <AvanceMesContraMes proyectoId={proyectoId} periodo={periodo} />
      </BloqueMetrica>

      <BloqueMetrica
        titulo="Metas en riesgo y proyección"
        descripcion="Qué metas van por debajo del ritmo y cuándo se cumplirían a este paso"
        icono={AlertTriangle}
      >
        <MetasRiesgo proyectoId={proyectoId} />
      </BloqueMetrica>

      <BloqueMetrica
        titulo="Tendencia del proyecto"
        descripcion="Debería llevar contra lleva, mes a mes"
        icono={IconoTendencia}
      >
        <GraficaTendencia proyectoId={proyectoId} />
      </BloqueMetrica>
    </div>
  );
}
