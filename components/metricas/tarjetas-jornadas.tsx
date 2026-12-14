"use client";

import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import {
  etiquetaAnterior,
  numero,
  type PeriodoMetricas,
} from "@/components/metricas/periodo";
import { useMetrica } from "@/components/metricas/use-metrica";
import { Spinner } from "@/components/ui/modal";
import { obtenerMetricaJornadas } from "@/lib/api";
import type { ConteoJornadasMetrica } from "@/lib/types";

export type CampoTarjetaJornadas =
  "realizadas" | "aprobadas" | "enRevision" | "enCorreccion";

const TARJETAS: Record<
  CampoTarjetaJornadas,
  { titulo: string; ayuda: string; icono: LucideIcon; menosEsMejor?: boolean }
> = {
  realizadas: {
    titulo: "Jornadas realizadas",
    ayuda: "Con trabajo de campo (todo menos planificadas)",
    icono: CalendarCheck,
  },
  aprobadas: {
    titulo: "Aprobadas",
    ayuda: "Ya cuentan para el avance de las metas",
    icono: CheckCircle2,
  },
  enRevision: {
    titulo: "En revisión",
    ayuda: "Enviadas, esperando aprobación",
    icono: Clock,
  },
  enCorreccion: {
    titulo: "Devueltas",
    ayuda: "Rechazadas, pendientes de corregir",
    icono: RotateCcw,
    menosEsMejor: true,
  },
};

export function useMetricaJornadas(
  periodo: PeriodoMetricas,
  proyectoId?: string,
) {
  return useMetrica(
    `jornadas|${proyectoId ?? ""}|${periodo.desde}|${periodo.hasta}`,
    (token) =>
      obtenerMetricaJornadas(token, {
        proyectoId,
        desde: periodo.desde,
        hasta: periodo.hasta,
      }),
  );
}

/** Una tarjeta del periodo, con la diferencia contra el periodo anterior. */
export function TarjetaJornadas({
  campo,
  periodo,
  proyectoId,
}: {
  campo: CampoTarjetaJornadas;
  periodo: PeriodoMetricas;
  proyectoId?: string;
}) {
  const { datos, cargando, error } = useMetricaJornadas(periodo, proyectoId);
  const def = TARJETAS[campo];
  const Icono = def.icono;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-ruralia-teal-border bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Icono className="h-4 w-4 text-ruralia-teal" />
        {def.titulo}
      </div>
      {cargando ? (
        <Spinner className="py-3" />
      ) : error || !datos ? (
        <p className="mt-2 text-sm text-red-600">No se pudo cargar</p>
      ) : (
        <ContenidoTarjeta
          valor={datos.actual[campo as keyof ConteoJornadasMetrica]}
          previo={datos.anterior[campo as keyof ConteoJornadasMetrica]}
          etiquetaPrevio={etiquetaAnterior(datos.periodoAnterior)}
          ayuda={def.ayuda}
          menosEsMejor={def.menosEsMejor}
        />
      )}
    </div>
  );
}

function ContenidoTarjeta({
  valor,
  previo,
  etiquetaPrevio,
  ayuda,
  menosEsMejor,
}: {
  valor: number;
  previo: number;
  etiquetaPrevio: string;
  ayuda: string;
  menosEsMejor?: boolean;
}) {
  const diferencia = valor - previo;
  const bueno = menosEsMejor ? diferencia < 0 : diferencia > 0;
  const Flecha = diferencia >= 0 ? TrendingUp : TrendingDown;
  return (
    <>
      <p className="mt-2 text-3xl font-semibold text-zinc-900">
        {numero(valor)}
      </p>
      <p className="mt-1 flex items-center gap-1 text-xs">
        {diferencia === 0 ? (
          <span className="text-zinc-500">Igual que {etiquetaPrevio}</span>
        ) : (
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              bueno ? "text-ruralia-teal-text" : "text-amber-800"
            }`}
          >
            <Flecha className="h-3.5 w-3.5" />
            {diferencia > 0 ? "+" : ""}
            {numero(diferencia)} vs {etiquetaPrevio}
          </span>
        )}
      </p>
      <p className="mt-auto pt-2 text-xs text-zinc-500">{ayuda}</p>
    </>
  );
}

/** Las cuatro tarjetas juntas (pestaña Métricas del proyecto). */
export function FilaTarjetasJornadas({
  periodo,
  proyectoId,
}: {
  periodo: PeriodoMetricas;
  proyectoId?: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {(Object.keys(TARJETAS) as CampoTarjetaJornadas[]).map((c) => (
        <TarjetaJornadas
          key={c}
          campo={c}
          periodo={periodo}
          proyectoId={proyectoId}
        />
      ))}
    </div>
  );
}
