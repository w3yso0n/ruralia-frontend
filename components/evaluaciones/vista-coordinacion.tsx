"use client";

import { CalendarPlus, CheckCircle2, RotateCcw, UserCog } from "lucide-react";
import { TarjetaIndicador } from "@/components/evaluaciones/vista-equipo";
import { AvatarUsuario } from "@/components/ui/avatar-usuario";
import type { MetricasCoordinador } from "@/lib/types";

/**
 * Coordinadores y demás roles que asignan o revisan: no se evalúan por
 * jornadas hechas sino por las que asignaron, aprobaron y devolvieron.
 */
export function VistaCoordinacion({
  coordinadores,
}: {
  coordinadores: MetricasCoordinador[];
}) {
  if (coordinadores.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-ruralia-teal-border bg-white px-6 py-14 text-center">
        <UserCog className="mx-auto h-8 w-8 text-ruralia-teal-muted" />
        <p className="mt-3 font-semibold text-zinc-900">
          Sin actividad de coordinación en este periodo
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
          Nadie asignó, aprobó ni devolvió jornadas en este mes. Prueba con otro
          mes u otro proyecto.
        </p>
      </div>
    );
  }

  const asignadas = coordinadores.reduce((s, c) => s + c.jornadasAsignadas, 0);
  const aprobadas = coordinadores.reduce((s, c) => s + c.jornadasAprobadas, 0);
  const devueltas = coordinadores.reduce((s, c) => s + c.jornadasDevueltas, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <TarjetaIndicador
          icono={CalendarPlus}
          etiqueta="Jornadas asignadas"
          valor={String(asignadas)}
          detalle="Jornadas del mes creadas para un técnico"
        />
        <TarjetaIndicador
          icono={CheckCircle2}
          etiqueta="Aprobaciones"
          valor={String(aprobadas)}
          detalle="Una jornada con varios niveles cuenta para cada revisor"
        />
        <TarjetaIndicador
          icono={RotateCcw}
          etiqueta="Devueltas a corrección"
          valor={String(devueltas)}
          detalle="Veces que se rechazó una jornada"
        />
      </div>

      <section className="overflow-x-auto rounded-2xl border border-ruralia-teal-border bg-white">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h3 className="font-semibold text-zinc-900">Coordinación</h3>
          <p className="text-xs text-zinc-500">
            Coordinadores y profesionales que asignan o revisan jornadas.
          </p>
        </div>
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-zinc-100 bg-ruralia-teal-soft/50 text-xs font-semibold text-ruralia-teal-text">
            <tr>
              <th className="px-5 py-3">Persona</th>
              <th className="px-5 py-3 text-right">Asignadas</th>
              <th className="px-5 py-3 text-right">Aprobadas</th>
              <th className="px-5 py-3 text-right">Devueltas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {coordinadores.map((c) => (
              <tr key={c.usuarioId}>
                <td className="px-5 py-3">
                  <span className="flex items-center gap-3">
                    <AvatarUsuario nombre={c.nombreCompleto} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-zinc-900">
                        {c.nombreCompleto}
                      </span>
                      <span className="block truncate text-xs text-zinc-500">
                        {c.rol}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="px-5 py-3 text-right font-semibold text-zinc-900">
                  {c.jornadasAsignadas}
                </td>
                <td className="px-5 py-3 text-right font-semibold text-zinc-900">
                  {c.jornadasAprobadas}
                </td>
                <td className="px-5 py-3 text-right font-semibold text-zinc-900">
                  {c.jornadasDevueltas}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
