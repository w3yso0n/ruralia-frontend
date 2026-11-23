"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronDown } from "lucide-react";
import type { ProyectoFiltroDashboard } from "@/lib/types";

const CLASE_BOTON =
  "flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-ruralia-teal-border bg-white px-4 py-2.5 text-sm font-semibold text-ruralia-teal-text transition hover:bg-ruralia-teal-soft sm:w-auto";

function rutaJornadas(proyectoId: string) {
  return `/proyectos/${proyectoId}?tab=jornadas`;
}

/**
 * Acceso directo a la pantalla de jornadas. Las jornadas viven dentro de cada
 * proyecto: con un proyecto elegido en el filtro se va directo; si no, se
 * muestra la lista de proyectos para escoger.
 */
export function AccesoJornadas({
  proyectoId,
  proyectos,
}: {
  proyectoId: string;
  proyectos: ProyectoFiltroDashboard[];
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    function alClickFuera(evento: MouseEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) {
        setAbierto(false);
      }
    }
    function alEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAbierto(false);
    }
    document.addEventListener("mousedown", alClickFuera);
    document.addEventListener("keydown", alEscape);
    return () => {
      document.removeEventListener("mousedown", alClickFuera);
      document.removeEventListener("keydown", alEscape);
    };
  }, [abierto]);

  const destinoDirecto =
    proyectoId || (proyectos.length === 1 ? proyectos[0].id : "");

  if (destinoDirecto) {
    return (
      <Link href={rutaJornadas(destinoDirecto)} className={CLASE_BOTON}>
        <CalendarCheck className="h-4 w-4" />
        Ver jornadas
      </Link>
    );
  }

  return (
    <div ref={contenedor} className="relative w-full sm:w-auto">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        disabled={!proyectos.length}
        aria-expanded={abierto}
        aria-haspopup="menu"
        className={`${CLASE_BOTON} disabled:opacity-50`}
      >
        <CalendarCheck className="h-4 w-4" />
        Ver jornadas
        <ChevronDown
          className={`h-4 w-4 transition ${abierto ? "rotate-180" : ""}`}
        />
      </button>
      {abierto ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 max-h-80 w-full min-w-[16rem] overflow-y-auto rounded-xl border border-ruralia-teal-border bg-white p-1.5 shadow-lg shadow-zinc-900/10 sm:w-72"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-xs font-medium text-zinc-500">
            Elige el proyecto
          </p>
          {proyectos.map((proyecto) => (
            <Link
              key={proyecto.id}
              role="menuitem"
              href={rutaJornadas(proyecto.id)}
              onClick={() => setAbierto(false)}
              className="block truncate rounded-lg px-2.5 py-2 text-sm text-zinc-800 hover:bg-ruralia-teal-soft hover:text-ruralia-teal-text"
            >
              {proyecto.nombre}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
