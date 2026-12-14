"use client";

import { useState } from "react";
import {
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { SelectorFechaJornada } from "@/components/ui/selector-fecha-jornada";
import {
  periodoDeMes,
  periodoDeRango,
  type PeriodoMetricas,
} from "@/components/metricas/periodo";

/**
 * Periodo de las métricas: un mes (por defecto el actual, con flechas) o un
 * rango de fechas libre.
 */
export function SelectorPeriodo({
  valor,
  onChange,
}: {
  valor: PeriodoMetricas;
  onChange: (p: PeriodoMetricas) => void;
}) {
  const [modo, setModo] = useState<"MES" | "RANGO">(
    valor.mes ? "MES" : "RANGO",
  );
  const hoy = new Date();
  const mes = valor.mes ?? {
    anio: Number(valor.desde.slice(0, 4)),
    mes: Number(valor.desde.slice(5, 7)),
  };
  const esMesActual =
    mes.anio === hoy.getFullYear() && mes.mes === hoy.getMonth() + 1;

  function mover(delta: -1 | 1) {
    const f = new Date(mes.anio, mes.mes - 1 + delta, 1);
    onChange(periodoDeMes(f.getFullYear(), f.getMonth() + 1));
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-white p-1">
        {(
          [
            { id: "MES", texto: "Mes", icono: CalendarDays },
            { id: "RANGO", texto: "Rango", icono: CalendarRange },
          ] as const
        ).map((o) => {
          const Icono = o.icono;
          const activo = modo === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={activo}
              onClick={() => {
                setModo(o.id);
                if (o.id === "MES" && !valor.mes) {
                  onChange(periodoDeMes(mes.anio, mes.mes));
                }
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                activo
                  ? "bg-ruralia-teal text-white"
                  : "text-zinc-600 hover:bg-ruralia-teal-soft"
              }`}
            >
              <Icono className="h-4 w-4" />
              {o.texto}
            </button>
          );
        })}
      </div>

      {modo === "MES" ? (
        <div className="flex items-center rounded-xl border border-zinc-200 bg-white">
          <button
            type="button"
            onClick={() => mover(-1)}
            aria-label="Mes anterior"
            className="rounded-l-xl px-2.5 py-2 text-zinc-500 transition hover:bg-ruralia-teal-soft hover:text-ruralia-teal-text"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] px-2 text-center text-sm font-semibold text-zinc-900">
            {periodoDeMes(mes.anio, mes.mes).etiqueta}
          </span>
          <button
            type="button"
            onClick={() => mover(1)}
            disabled={esMesActual}
            aria-label="Mes siguiente"
            className="rounded-r-xl px-2.5 py-2 text-zinc-500 transition hover:bg-ruralia-teal-soft hover:text-ruralia-teal-text disabled:cursor-not-allowed disabled:text-zinc-300 disabled:hover:bg-transparent"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-44">
            <SelectorFechaJornada
              value={valor.desde}
              onChange={(d) =>
                onChange(periodoDeRango(d, d > valor.hasta ? d : valor.hasta))
              }
            />
          </div>
          <span className="text-sm text-zinc-500">a</span>
          <div className="w-44">
            <SelectorFechaJornada
              value={valor.hasta}
              onChange={(h) =>
                onChange(periodoDeRango(h < valor.desde ? h : valor.desde, h))
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
