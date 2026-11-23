"use client";

import { useMemo } from "react";
import {
  CalendarRange,
  ClipboardCheck,
  Download,
  FolderTree,
  ListFilter,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { etiquetaEstadoJornada } from "@/components/proyectos/gestion-proyecto/estado-jornada";
import { nombreLugarJornada } from "@/components/proyectos/gestion-proyecto/selector-lugar-jornada";
import {
  OpcionDesplegable,
  SelectorDesplegable,
} from "@/components/ui/selector-desplegable";
import { SelectorFechaJornada } from "@/components/ui/selector-fecha-jornada";
import type {
  EstadoFuncional,
  EstadoJornada,
  Jornada,
  PlanProyecto,
  Proyecto,
} from "@/lib/types";

export interface FiltrosJornadas {
  busqueda: string;
  procesoId: string;
  desde: string;
  hasta: string;
  estado: EstadoJornada | "";
  revision: EstadoFuncional | "";
  agenteId: string;
}

export const FILTROS_JORNADAS_VACIOS: FiltrosJornadas = {
  busqueda: "",
  procesoId: "",
  desde: "",
  hasta: "",
  estado: "",
  revision: "",
  agenteId: "",
};

const ESTADOS: EstadoJornada[] = [
  "PLANIFICADA",
  "EN_PROGRESO",
  "COMPLETADA",
  "CANCELADA",
];

const ETIQUETA_REVISION: Record<EstadoFuncional, string> = {
  BORRADOR: "Borrador",
  CAPTURADO: "Capturado",
  SINCRONIZADO: "Sincronizado",
  EN_REVISION: "En revisión",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
  EN_CORRECCION: "En corrección",
};

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Relaciona cada meta del plan con su proceso (la jornada solo trae la meta). */
function procesoPorMeta(plan: PlanProyecto | null) {
  const mapa = new Map<string, string>();
  for (const actividad of plan?.actividades ?? []) {
    for (const subactividad of actividad.subactividades ?? []) {
      for (const proceso of subactividad.procesos ?? []) {
        for (const meta of proceso.metas ?? []) {
          mapa.set(meta.id, proceso.id);
        }
      }
    }
  }
  return mapa;
}

function opcionesProceso(plan: PlanProyecto | null): OpcionDesplegable[] {
  const opciones: OpcionDesplegable[] = [];
  for (const actividad of plan?.actividades ?? []) {
    for (const subactividad of actividad.subactividades ?? []) {
      for (const proceso of subactividad.procesos ?? []) {
        opciones.push({
          id: proceso.id,
          nombre: proceso.nombre,
          subtitulo: `${actividad.nombre} · ${subactividad.nombre}`,
        });
      }
    }
  }
  return opciones;
}

export function hayFiltrosActivos(filtros: FiltrosJornadas) {
  return Object.values(filtros).some(Boolean);
}

export function useJornadasFiltradas(
  jornadas: Jornada[],
  plan: PlanProyecto | null,
  filtros: FiltrosJornadas,
) {
  const metaAProceso = useMemo(() => procesoPorMeta(plan), [plan]);

  return useMemo(() => {
    const termino = normalizar(filtros.busqueda.trim());
    return jornadas.filter((jornada) => {
      const fecha = jornada.fecha.slice(0, 10);
      if (filtros.desde && fecha < filtros.desde) return false;
      if (filtros.hasta && fecha > filtros.hasta) return false;
      if (filtros.estado && jornada.estado !== filtros.estado) return false;
      if (filtros.revision && jornada.estadoFuncional !== filtros.revision)
        return false;
      if (
        filtros.agenteId &&
        jornada.tecnicoResponsable?.id !== filtros.agenteId
      )
        return false;
      if (
        filtros.procesoId &&
        (!jornada.meta?.id ||
          metaAProceso.get(jornada.meta.id) !== filtros.procesoId)
      )
        return false;
      if (termino) {
        const texto = normalizar(
          [
            jornada.nombre,
            jornada.tecnicoResponsable?.nombre,
            nombreLugarJornada(jornada),
            jornada.meta?.nombre,
            jornada.meta?.procesoNombre,
            ...(jornada.beneficiarios ?? []).map((b) => b.nombre),
            ...(jornada.asociaciones ?? []).map((a) => a.nombre),
          ]
            .filter(Boolean)
            .join(" "),
        );
        if (!texto.includes(termino)) return false;
      }
      return true;
    });
  }, [jornadas, filtros, metaAProceso]);
}

function Campo({
  etiqueta,
  children,
}: {
  etiqueta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-zinc-600">
        {etiqueta}
      </span>
      {children}
    </div>
  );
}

export function BarraFiltrosJornadas({
  filtros,
  onCambiar,
  plan,
  proyecto,
  total,
  visibles,
  puedeDescargar,
  descargando,
  onDescargar,
}: {
  filtros: FiltrosJornadas;
  onCambiar: (filtros: FiltrosJornadas) => void;
  plan: PlanProyecto | null;
  proyecto: Proyecto;
  total: number;
  visibles: number;
  puedeDescargar: boolean;
  descargando: boolean;
  onDescargar: () => void;
}) {
  const procesos = useMemo(() => opcionesProceso(plan), [plan]);
  const agentes = useMemo<OpcionDesplegable[]>(
    () =>
      (proyecto.personal ?? []).map((persona) => ({
        id: persona.id,
        nombre: persona.nombreCompleto,
        subtitulo: persona.correo,
      })),
    [proyecto.personal],
  );
  const activos = hayFiltrosActivos(filtros);
  const fechasInvertidas =
    Boolean(filtros.desde && filtros.hasta) && filtros.desde > filtros.hasta;

  function cambiar<K extends keyof FiltrosJornadas>(
    clave: K,
    valor: FiltrosJornadas[K],
  ) {
    onCambiar({ ...filtros, [clave]: valor });
  }

  return (
    <section className="rounded-2xl border border-ruralia-teal-border bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListFilter className="h-4 w-4 text-ruralia-teal" />
          <h3 className="text-sm font-semibold text-zinc-900">Filtros</h3>
          <span className="rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-[11px] font-semibold text-ruralia-teal-text">
            {activos ? `${visibles} de ${total}` : `${total}`}{" "}
            {total === 1 ? "jornada" : "jornadas"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activos ? (
            <button
              type="button"
              onClick={() => onCambiar(FILTROS_JORNADAS_VACIOS)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
          ) : null}
          {puedeDescargar ? (
            <button
              type="button"
              onClick={onDescargar}
              disabled={descargando || visibles === 0 || fechasInvertidas}
              title={
                visibles === 0
                  ? "No hay jornadas con estos filtros"
                  : "Descarga un ZIP con los PDF, fotos y adjuntos de las jornadas que ves en la lista"
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-ruralia-teal px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-ruralia-teal-hover disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {activos
                ? `Descargar ${visibles} ${visibles === 1 ? "jornada" : "jornadas"}`
                : "Descargar todas"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Campo etiqueta="Buscar">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={filtros.busqueda}
              onChange={(e) => cambiar("busqueda", e.target.value)}
              placeholder="Nombre, agente, lugar o beneficiario"
              className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none transition focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
            />
          </div>
        </Campo>
        <Campo etiqueta="Proceso">
          <SelectorDesplegable
            value={filtros.procesoId}
            onChange={(id) => cambiar("procesoId", id)}
            opciones={procesos}
            permitirVacio
            etiquetaVacio="Todos los procesos"
            placeholder="Todos los procesos"
            mensajeSinOpciones="El plan no tiene procesos"
            icono={FolderTree}
          />
        </Campo>
        <Campo etiqueta="Estado">
          <SelectorDesplegable
            value={filtros.estado}
            onChange={(id) => cambiar("estado", id as EstadoJornada | "")}
            opciones={ESTADOS.map((estado) => ({
              id: estado,
              nombre: etiquetaEstadoJornada(estado),
            }))}
            permitirVacio
            etiquetaVacio="Todos los estados"
            placeholder="Todos los estados"
          />
        </Campo>
        <Campo etiqueta="Revisión">
          <SelectorDesplegable
            value={filtros.revision}
            onChange={(id) => cambiar("revision", id as EstadoFuncional | "")}
            opciones={(
              Object.keys(ETIQUETA_REVISION) as EstadoFuncional[]
            ).map((clave) => ({ id: clave, nombre: ETIQUETA_REVISION[clave] }))}
            permitirVacio
            etiquetaVacio="Cualquier revisión"
            placeholder="Cualquier revisión"
            icono={ClipboardCheck}
          />
        </Campo>
        <Campo etiqueta="Desde">
          <SelectorFechaJornada
            value={filtros.desde}
            onChange={(valor) => cambiar("desde", valor)}
          />
        </Campo>
        <Campo etiqueta="Hasta">
          <SelectorFechaJornada
            value={filtros.hasta}
            onChange={(valor) => cambiar("hasta", valor)}
          />
        </Campo>
        <Campo etiqueta="Agente de campo">
          <SelectorDesplegable
            value={filtros.agenteId}
            onChange={(id) => cambiar("agenteId", id)}
            opciones={agentes}
            permitirVacio
            etiquetaVacio="Todos los agentes"
            placeholder="Todos los agentes"
            mensajeSinOpciones="El proyecto no tiene agentes"
            icono={UserRound}
          />
        </Campo>
        {filtros.desde || filtros.hasta ? (
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => onCambiar({ ...filtros, desde: "", hasta: "" })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <CalendarRange className="h-4 w-4 text-ruralia-teal" />
              Quitar fechas
            </button>
          </div>
        ) : null}
      </div>

      {fechasInvertidas ? (
        <p className="mt-3 text-xs font-medium text-red-600">
          La fecha inicial es posterior a la final.
        </p>
      ) : null}
    </section>
  );
}
