"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Search, Users } from "lucide-react";
import {
  ETIQUETA_SITUACION,
  SituacionJornadaPill,
  situacionDeJornada,
} from "@/components/proyectos/gestion-proyecto/estado-jornada";
import type {
  EstadoFuncional,
  EstadoJornada,
  SituacionJornada,
} from "@/lib/types";

export interface MiembroGrupoVista {
  id: string;
  estado: EstadoJornada;
  estadoFuncional?: EstadoFuncional | string | null;
  tecnicoResponsable?: { id: string; nombre: string } | null;
  beneficiarios?: { nombre: string }[];
  asociaciones?: { nombre: string }[];
}

function nombreMiembro(m: MiembroGrupoVista): string {
  const participantes = m.beneficiarios?.length
    ? m.beneficiarios
    : m.asociaciones;
  if (participantes?.length)
    return participantes.map((p) => p.nombre).join(", ");
  return m.tecnicoResponsable?.nombre ?? "Sin beneficiario";
}

const PLURAL_SITUACION: Record<SituacionJornada, string> = {
  PLANIFICADA: "planificadas",
  EN_CURSO: "en curso",
  EN_REVISION: "en revisión",
  EN_CORRECCION: "en corrección",
  APROBADA: "aprobadas",
  CANCELADA: "canceladas",
};

/** Cuántas se ven antes de "Ver todas". */
const VISIBLES = 6;

const ORDEN: SituacionJornada[] = [
  "PLANIFICADA",
  "EN_CURSO",
  "EN_REVISION",
  "EN_CORRECCION",
  "APROBADA",
  "CANCELADA",
];

/**
 * Jornadas creadas juntas (una por beneficiario). En grupos grandes una pill
 * por jornada llenaba la pantalla: aquí se resume por estado y se listan en
 * filas compactas, con las primeras visibles y el resto al expandir.
 */
export function GrupoJornadas({
  miembros,
  seleccionadaId,
  onSeleccionar,
}: {
  miembros: MiembroGrupoVista[];
  seleccionadaId: string;
  onSeleccionar: (id: string) => void;
}) {
  const [expandido, setExpandido] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const conteos = useMemo(() => {
    const mapa = new Map<SituacionJornada, number>();
    for (const m of miembros) {
      const s = situacionDeJornada(m);
      mapa.set(s, (mapa.get(s) ?? 0) + 1);
    }
    return ORDEN.filter((s) => mapa.get(s)).map((s) => ({
      situacion: s,
      cantidad: mapa.get(s) ?? 0,
    }));
  }, [miembros]);

  const ordenados = useMemo(() => {
    // La seleccionada primero, el resto por nombre.
    const conNombre = miembros.map((m) => ({
      m,
      nombre: nombreMiembro(m),
    }));
    conNombre.sort((a, b) => {
      if (a.m.id === seleccionadaId) return -1;
      if (b.m.id === seleccionadaId) return 1;
      return a.nombre.localeCompare(b.nombre, "es");
    });
    return conNombre;
  }, [miembros, seleccionadaId]);

  const termino = busqueda
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  const filtrados = termino
    ? ordenados.filter(({ nombre }) =>
        nombre
          .toLowerCase()
          .normalize("NFD")
          .replace(/[̀-ͯ]/g, "")
          .includes(termino),
      )
    : ordenados;
  const mostrados =
    expandido || termino ? filtrados : filtrados.slice(0, VISIBLES);
  const ocultos = filtrados.length - mostrados.length;

  return (
    <div className="mt-4 rounded-xl border border-zinc-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-ruralia-teal" />
          <p className="text-sm font-semibold text-zinc-900">
            Creada junto con {miembros.length - 1}{" "}
            {miembros.length - 1 === 1 ? "jornada más" : "jornadas más"}
          </p>
        </div>
        <p className="text-xs text-zinc-500">
          {conteos
            .map(
              (c) =>
                `${c.cantidad} ${
                  c.cantidad === 1
                    ? ETIQUETA_SITUACION[c.situacion].toLowerCase()
                    : PLURAL_SITUACION[c.situacion]
                }`,
            )
            .join(" · ")}
        </p>
      </div>

      <div className="space-y-3 px-4 py-3">
        {miembros.length > VISIBLES ? (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar beneficiario en el grupo"
              className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none transition hover:border-ruralia-teal-border focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
            />
          </div>
        ) : null}

        {mostrados.length ? (
          <ul
            className={`grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3 ${
              expandido ? "max-h-72 overflow-y-auto pr-1" : ""
            }`}
          >
            {mostrados.map(({ m, nombre }) => {
              const activa = m.id === seleccionadaId;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => onSeleccionar(m.id)}
                    aria-current={activa ? "true" : undefined}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
                      activa
                        ? "border-ruralia-teal bg-ruralia-teal text-white"
                        : "border-zinc-100 bg-white text-zinc-800 hover:border-ruralia-teal-border hover:bg-ruralia-teal-soft/50"
                    }`}
                  >
                    <span
                      className="min-w-0 truncate font-medium"
                      title={nombre}
                    >
                      {nombre}
                    </span>
                    <SituacionJornadaPill jornada={m} sobreTeal={activa} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-zinc-500">
            Ningún beneficiario del grupo coincide con la búsqueda.
          </p>
        )}

        {!termino && filtrados.length > VISIBLES ? (
          <button
            type="button"
            onClick={() => setExpandido((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft"
          >
            {expandido ? (
              <>
                <ChevronUp className="h-4 w-4" />
                Ver menos
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Ver las {filtrados.length} ({ocultos} más)
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
