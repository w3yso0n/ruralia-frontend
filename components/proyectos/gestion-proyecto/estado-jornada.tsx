import type {
  EstadoFuncional,
  EstadoJornada,
  SituacionJornada,
} from "@/lib/types";
import { aFechaLocal } from "@/lib/fecha-dia";

/**
 * Estado que ve el usuario: une estado operativo y revisión (misma regla que
 * el backend, utils/situacion-jornada.ts). Una jornada enviada a revisión
 * puede seguir "PLANIFICADA" en el estado operativo; aquí sale "En revisión".
 */
export function situacionDeJornada(j: {
  estado: EstadoJornada;
  estadoFuncional?: EstadoFuncional | string | null;
}): SituacionJornada {
  if (j.estado === "CANCELADA") return "CANCELADA";
  if (j.estadoFuncional === "APROBADO") return "APROBADA";
  if (j.estadoFuncional === "EN_REVISION") return "EN_REVISION";
  if (
    j.estadoFuncional === "RECHAZADO" ||
    j.estadoFuncional === "EN_CORRECCION"
  )
    return "EN_CORRECCION";
  if (j.estado === "PLANIFICADA") return "PLANIFICADA";
  return "EN_CURSO";
}

export const ETIQUETA_SITUACION: Record<SituacionJornada, string> = {
  PLANIFICADA: "Planificada",
  EN_CURSO: "En curso",
  EN_REVISION: "En revisión",
  EN_CORRECCION: "En corrección",
  APROBADA: "Aprobada",
  CANCELADA: "Cancelada",
};

const ESTILOS_SITUACION: Record<SituacionJornada, string> = {
  PLANIFICADA: "bg-zinc-100 text-zinc-600",
  EN_CURSO: "bg-amber-50 text-amber-800",
  EN_REVISION:
    "bg-white text-ruralia-teal-text ring-1 ring-inset ring-ruralia-teal-border",
  EN_CORRECCION: "bg-red-50 text-red-700",
  APROBADA: "bg-ruralia-teal-soft text-ruralia-teal-text",
  CANCELADA: "bg-zinc-50 text-zinc-400 line-through",
};

export function SituacionJornadaPill({
  jornada,
  sobreTeal = false,
}: {
  jornada: {
    estado: EstadoJornada;
    estadoFuncional?: EstadoFuncional | string | null;
  };
  sobreTeal?: boolean;
}) {
  const situacion = situacionDeJornada(jornada);
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        sobreTeal ? "bg-white/20 text-white" : ESTILOS_SITUACION[situacion]
      }`}
    >
      {ETIQUETA_SITUACION[situacion]}
    </span>
  );
}

const ESTILOS_ESTADO: Record<EstadoJornada, string> = {
  PLANIFICADA: "bg-zinc-100 text-zinc-600",
  EN_PROGRESO: "bg-amber-50 text-amber-800",
  COMPLETADA: "bg-ruralia-teal-soft text-ruralia-teal-text",
  CANCELADA: "bg-red-50 text-red-700",
};

export function etiquetaEstadoJornada(estado: EstadoJornada): string {
  const texto = estado.replace(/_/g, " ").toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function EstadoJornadaPill({
  estado,
  sobreTeal = false,
}: {
  estado: EstadoJornada;
  sobreTeal?: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        sobreTeal ? "bg-white/20 text-white" : ESTILOS_ESTADO[estado]
      }`}
    >
      {etiquetaEstadoJornada(estado)}
    </span>
  );
}

export function formatearFechaJornada(
  fecha: string,
  formato: "corta" | "larga" = "corta",
): string {
  return aFechaLocal(fecha).toLocaleDateString(
    "es-CO",
    formato === "corta"
      ? { day: "numeric", month: "short", year: "numeric" }
      : { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  );
}
