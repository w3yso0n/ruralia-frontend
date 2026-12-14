"use client";

import { useState } from "react";
import {
  periodoMesActual,
  type PeriodoMetricas,
} from "@/components/metricas/periodo";
import { SelectorPeriodo } from "@/components/metricas/selector-periodo";
import { TerritorioJornadas } from "@/components/metricas/territorio-jornadas";

/** Parte de arriba de Territorio: mapa de jornadas y visitas por municipio. */
export function SeccionTerritorioJornadas({
  proyectoId,
}: {
  proyectoId: string;
}) {
  const [periodo, setPeriodo] = useState<PeriodoMetricas>(periodoMesActual);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-zinc-900">
            Jornadas en el territorio
          </h3>
          <p className="text-xs text-zinc-500">
            Ubicación de las jornadas del periodo y visitas por municipio.
          </p>
        </div>
        <SelectorPeriodo valor={periodo} onChange={setPeriodo} />
      </div>
      <TerritorioJornadas proyectoId={proyectoId} periodo={periodo} />
    </div>
  );
}
