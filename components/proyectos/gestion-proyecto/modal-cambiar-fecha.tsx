"use client";

import { useState } from "react";
import { CalendarClock } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SelectorFechaJornada } from "@/components/ui/selector-fecha-jornada";
import { formatearFechaJornada } from "@/components/proyectos/gestion-proyecto/estado-jornada";
import { cambiarFechaJornada } from "@/lib/api";
import type { Jornada } from "@/lib/types";

/**
 * Cambio excepcional de fecha (solo administrador): mueve una jornada ya
 * capturada a otro periodo para reportarla ahí. Cambia solo esta jornada.
 */
export function ModalCambiarFecha({
  abierto,
  onCerrar,
  token,
  jornada,
  fechaInicioProyecto,
  fechaFinProyecto,
  onCambiada,
}: {
  abierto: boolean;
  onCerrar: () => void;
  token: string;
  jornada: Jornada;
  fechaInicioProyecto?: string | null;
  fechaFinProyecto?: string | null;
  onCambiada: () => Promise<void> | void;
}) {
  const fechaActual = jornada.fecha.slice(0, 10);
  const [fecha, setFecha] = useState(fechaActual);
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sinCambio = fecha === fechaActual;
  const motivoCorto = motivo.trim().length < 5;

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      await cambiarFechaJornada(token, jornada.id, {
        fecha,
        motivo: motivo.trim(),
      });
      await onCambiada();
      onCerrar();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo cambiar la fecha",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal
      titulo="Cambiar fecha de la jornada"
      abierto={abierto}
      onCerrar={onCerrar}
    >
      <div className="space-y-4">
        <p className="text-sm text-zinc-600">
          Úsalo para reportar en otro periodo una jornada que ya se hizo, por
          ejemplo una adelantada en noviembre que cuenta para diciembre.
          Métricas, filtros y reportes tomarán la fecha nueva. Solo cambia esta
          jornada, no las demás de su grupo.
        </p>

        <div className="flex items-center gap-2 rounded-xl bg-ruralia-teal-soft/50 px-3 py-2 text-sm text-ruralia-teal-text">
          <CalendarClock className="h-4 w-4 shrink-0" />
          <span>
            Fecha actual:{" "}
            <strong className="font-semibold">
              {formatearFechaJornada(jornada.fecha, "larga")}
            </strong>
          </span>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-zinc-700">
            Nueva fecha
          </label>
          <SelectorFechaJornada
            required
            value={fecha}
            onChange={setFecha}
            fechaInicioProyecto={fechaInicioProyecto ?? undefined}
            fechaFinProyecto={fechaFinProyecto ?? undefined}
            disabled={guardando}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-zinc-700">
            Motivo
          </label>
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            rows={3}
            maxLength={500}
            disabled={guardando}
            placeholder="Por qué se reporta en otra fecha"
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition hover:border-ruralia-teal-border focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
          />
          <p className="mt-1 text-xs text-zinc-500">
            Queda en Seguimiento junto con la fecha anterior, la nueva y quién
            hizo el cambio.
          </p>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void guardar()}
            disabled={guardando || sinCambio || motivoCorto}
            className="rounded-xl bg-ruralia-teal px-4 py-2 text-sm font-semibold text-white hover:bg-ruralia-teal-hover disabled:opacity-50"
          >
            {guardando ? "Guardando..." : "Cambiar fecha"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
