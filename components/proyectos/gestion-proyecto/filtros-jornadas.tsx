"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarRange,
  Download,
  FolderTree,
  Layers,
  ListFilter,
  Loader2,
  Search,
  Target,
  UserRound,
  X,
} from "lucide-react";
import {
  OpcionDesplegable,
  SelectorDesplegable,
} from "@/components/ui/selector-desplegable";
import { SelectorFechaJornada } from "@/components/ui/selector-fecha-jornada";
import {
  listarJornadas,
  obtenerResumenJornadas,
  type FiltrosApiJornadas,
} from "@/lib/api";
import type {
  Jornada,
  PlanProyecto,
  Proyecto,
  ResumenJornadas,
  SituacionJornada,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Situación de la jornada (misma regla que el backend)
// ---------------------------------------------------------------------------

export const SITUACIONES: {
  id: SituacionJornada;
  etiqueta: string;
  ayuda: string;
  punto: string;
}[] = [
  {
    id: "PLANIFICADA",
    etiqueta: "Planificadas",
    ayuda: "Programadas, todavía sin trabajo de campo",
    punto: "bg-zinc-400",
  },
  {
    id: "EN_CURSO",
    etiqueta: "En curso",
    ayuda: "El técnico la empezó o la terminó en campo, pero no la ha enviado",
    punto: "bg-amber-400",
  },
  {
    id: "EN_REVISION",
    etiqueta: "Pendientes de revisión",
    ayuda: "Enviadas a revisión, esperando que un supervisor las apruebe",
    punto: "bg-ruralia-teal-muted",
  },
  {
    id: "EN_CORRECCION",
    etiqueta: "En corrección",
    ayuda: "Rechazadas en revisión; el técnico debe corregirlas",
    punto: "bg-red-400",
  },
  {
    id: "APROBADA",
    etiqueta: "Aprobadas",
    ayuda:
      "Aprobadas o subidas sin revisión. Cuentan para el avance de la meta",
    punto: "bg-ruralia-teal",
  },
  {
    id: "CANCELADA",
    etiqueta: "Canceladas",
    ayuda: "Canceladas; no cuentan para el avance",
    punto: "bg-zinc-300",
  },
];

const IDS_SITUACION = SITUACIONES.map((s) => s.id);

export { situacionDeJornada } from "@/components/proyectos/gestion-proyecto/estado-jornada";

// ---------------------------------------------------------------------------
// Filtros: valores, periodo y URL
// ---------------------------------------------------------------------------

export interface FiltrosJornadas {
  busqueda: string;
  actividadId: string;
  subactividadId: string;
  procesoId: string;
  desde: string;
  hasta: string;
  situaciones: SituacionJornada[];
  agenteId: string;
}

function aIso(fecha: Date) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Primer y último día del mes actual desplazado `desplazamiento` meses. */
function rangoMes(desplazamiento = 0) {
  const hoy = new Date();
  const inicio = new Date(
    hoy.getFullYear(),
    hoy.getMonth() + desplazamiento,
    1,
  );
  const fin = new Date(
    hoy.getFullYear(),
    hoy.getMonth() + desplazamiento + 1,
    0,
  );
  return { desde: aIso(inicio), hasta: aIso(fin) };
}

function rangoUltimosDias(dias: number) {
  const hoy = new Date();
  const inicio = new Date(hoy);
  inicio.setDate(hoy.getDate() - (dias - 1));
  return { desde: aIso(inicio), hasta: aIso(hoy) };
}

const PERIODOS: {
  id: string;
  etiqueta: string;
  rango: () => { desde: string; hasta: string };
}[] = [
  { id: "mes", etiqueta: "Este mes", rango: () => rangoMes(0) },
  { id: "mes-anterior", etiqueta: "Mes anterior", rango: () => rangoMes(-1) },
  { id: "30", etiqueta: "Últimos 30 días", rango: () => rangoUltimosDias(30) },
  { id: "todo", etiqueta: "Todo", rango: () => ({ desde: "", hasta: "" }) },
];

/** Al entrar a la pestaña: mes en curso, todas las situaciones. */
export function filtrosPorDefecto(): FiltrosJornadas {
  return {
    busqueda: "",
    actividadId: "",
    subactividadId: "",
    procesoId: "",
    ...rangoMes(0),
    situaciones: [],
    agenteId: "",
  };
}

export function hayFiltrosActivos(filtros: FiltrosJornadas) {
  return JSON.stringify(filtros) !== JSON.stringify(filtrosPorDefecto());
}

const PARAM = {
  busqueda: "jBuscar",
  actividadId: "jActividad",
  subactividadId: "jSubactividad",
  procesoId: "jProceso",
  desde: "jDesde",
  hasta: "jHasta",
  situaciones: "jEstado",
  agenteId: "jAgente",
  periodo: "jPeriodo",
} as const;

/**
 * Lee los filtros de la URL. Sin ningún parámetro de filtro se usa el mes en
 * curso; `jPeriodo=todo` indica que se quitaron las fechas a propósito.
 */
export function filtrosDesdeUrl(params: {
  get: (clave: string) => string | null;
}): FiltrosJornadas {
  const hayAlguno = Object.values(PARAM).some((clave) => params.get(clave));
  if (!hayAlguno) return filtrosPorDefecto();
  const todo = params.get(PARAM.periodo) === "todo";
  const situaciones = (params.get(PARAM.situaciones) ?? "")
    .split(",")
    .filter((s): s is SituacionJornada =>
      IDS_SITUACION.includes(s as SituacionJornada),
    );
  const fechaValida = (v: string | null) =>
    v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
  const porDefecto = rangoMes(0);
  const desde = todo ? "" : fechaValida(params.get(PARAM.desde));
  const hasta = todo ? "" : fechaValida(params.get(PARAM.hasta));
  const sinFechasEnUrl = !todo && !desde && !hasta;
  return {
    busqueda: params.get(PARAM.busqueda) ?? "",
    actividadId: params.get(PARAM.actividadId) ?? "",
    subactividadId: params.get(PARAM.subactividadId) ?? "",
    procesoId: params.get(PARAM.procesoId) ?? "",
    desde: sinFechasEnUrl ? porDefecto.desde : desde,
    hasta: sinFechasEnUrl ? porDefecto.hasta : hasta,
    situaciones,
    agenteId: params.get(PARAM.agenteId) ?? "",
  };
}

/** Escribe los filtros en los parámetros dados (quita los que están vacíos). */
export function escribirFiltrosEnUrl(
  params: URLSearchParams,
  filtros: FiltrosJornadas,
) {
  for (const clave of Object.values(PARAM)) params.delete(clave);
  const poner = (clave: string, valor: string) => {
    if (valor) params.set(clave, valor);
  };
  poner(PARAM.busqueda, filtros.busqueda.trim());
  poner(PARAM.actividadId, filtros.actividadId);
  poner(PARAM.subactividadId, filtros.subactividadId);
  poner(PARAM.procesoId, filtros.procesoId);
  poner(PARAM.situaciones, filtros.situaciones.join(","));
  poner(PARAM.agenteId, filtros.agenteId);
  if (!filtros.desde && !filtros.hasta) {
    params.set(PARAM.periodo, "todo");
  } else {
    poner(PARAM.desde, filtros.desde);
    poner(PARAM.hasta, filtros.hasta);
  }
}

/** Parámetros de la URL para abrir Jornadas filtrada (p. ej. desde el Plan). */
export function urlJornadasFiltradas(
  proyectoId: string,
  filtros: Partial<FiltrosJornadas>,
) {
  const params = new URLSearchParams({ tab: "jornadas" });
  escribirFiltrosEnUrl(params, {
    ...filtrosPorDefecto(),
    desde: "",
    hasta: "",
    ...filtros,
  });
  return `/proyectos/${proyectoId}?${params.toString()}`;
}

export function aFiltrosApi(
  proyectoId: string,
  filtros: FiltrosJornadas,
): FiltrosApiJornadas {
  const vacio = (v: string) => v || undefined;
  return {
    proyectoId,
    actividadId: vacio(filtros.actividadId),
    subactividadId: vacio(filtros.subactividadId),
    procesoId: vacio(filtros.procesoId),
    situaciones: vacio(filtros.situaciones.join(",")),
    fechaDesde: vacio(filtros.desde),
    fechaHasta: vacio(filtros.hasta),
    usuarioId: vacio(filtros.agenteId),
    busqueda: vacio(filtros.busqueda.trim()),
  };
}

// ---------------------------------------------------------------------------
// Carga desde el servidor, por páginas
// ---------------------------------------------------------------------------

const LIMITE_PAGINA = 50;

interface ResultadoLista {
  clave: string;
  items: Jornada[];
  total: number;
  pagina: number;
  resumen: ResumenJornadas | null;
  error: string | null;
}

/**
 * Jornadas del proyecto filtradas en el servidor. La búsqueda se aplica con un
 * pequeño retraso para no pedir en cada tecla. `recargar` vuelve a pedir las
 * páginas ya mostradas sin vaciar la lista.
 */
export function useJornadasServidor(
  token: string,
  proyectoId: string,
  filtros: FiltrosJornadas,
) {
  const [busquedaDiferida, setBusquedaDiferida] = useState(filtros.busqueda);
  useEffect(() => {
    const temporizador = setTimeout(
      () => setBusquedaDiferida(filtros.busqueda),
      350,
    );
    return () => clearTimeout(temporizador);
  }, [filtros.busqueda]);

  const filtrosApi = useMemo(
    () => aFiltrosApi(proyectoId, { ...filtros, busqueda: busquedaDiferida }),
    // filtros.busqueda se aplica a través de busquedaDiferida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      proyectoId,
      busquedaDiferida,
      filtros.actividadId,
      filtros.subactividadId,
      filtros.procesoId,
      filtros.desde,
      filtros.hasta,
      filtros.situaciones,
      filtros.agenteId,
    ],
  );
  const clave = JSON.stringify(filtrosApi);

  const [resultado, setResultado] = useState<ResultadoLista | null>(null);
  const [recarga, setRecarga] = useState(0);
  const [cargandoMas, setCargandoMas] = useState(false);
  // Páginas mostradas con la clave actual: una recarga las vuelve a pedir
  // todas; un cambio de filtros empieza de nuevo en la primera.
  const paginasMostradasRef = useRef(1);
  const ultimaClaveRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    const parametros = JSON.parse(clave) as FiltrosApiJornadas;
    if (ultimaClaveRef.current !== clave) paginasMostradasRef.current = 1;
    ultimaClaveRef.current = clave;
    const paginasACargar = paginasMostradasRef.current;
    void Promise.all([
      Promise.all(
        Array.from({ length: paginasACargar }, (_, i) =>
          listarJornadas(token, {
            ...parametros,
            pagina: i + 1,
            limite: LIMITE_PAGINA,
          }),
        ),
      ),
      obtenerResumenJornadas(token, parametros).catch(() => null),
    ])
      .then(([paginas, resumen]) => {
        if (cancelado) return;
        const vistos = new Set<string>();
        const items = paginas
          .flatMap((p) => p.datos)
          .filter((j) => (vistos.has(j.id) ? false : (vistos.add(j.id), true)));
        setResultado({
          clave,
          items,
          total: paginas[paginas.length - 1]?.total ?? items.length,
          pagina: paginas.length,
          resumen,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelado) return;
        setResultado({
          clave,
          items: [],
          total: 0,
          pagina: 1,
          resumen: null,
          error:
            err instanceof Error
              ? err.message
              : "No se pudieron cargar las jornadas",
        });
      });
    return () => {
      cancelado = true;
    };
  }, [token, clave, recarga]);

  const vigente = resultado?.clave === clave ? resultado : null;
  const items = vigente?.items ?? [];
  const total = vigente?.total ?? 0;
  const hayMas = Boolean(vigente && items.length < total);

  const cargarMas = useCallback(async () => {
    if (!vigente || !hayMas || cargandoMas) return;
    setCargandoMas(true);
    try {
      const pagina = await listarJornadas(token, {
        ...(JSON.parse(clave) as FiltrosApiJornadas),
        pagina: vigente.pagina + 1,
        limite: LIMITE_PAGINA,
      });
      setResultado((previo) => {
        if (!previo || previo.clave !== clave) return previo;
        const ids = new Set(previo.items.map((j) => j.id));
        return {
          ...previo,
          items: [
            ...previo.items,
            ...pagina.datos.filter((j) => !ids.has(j.id)),
          ],
          total: pagina.total,
          pagina: previo.pagina + 1,
        };
      });
      paginasMostradasRef.current = vigente.pagina + 1;
    } finally {
      setCargandoMas(false);
    }
  }, [token, clave, vigente, hayMas, cargandoMas]);

  /** Vuelve a pedir las páginas mostradas (tras crear, editar o borrar). */
  const recargar = useCallback(() => setRecarga((n) => n + 1), []);

  return {
    items,
    total,
    hayMas,
    resumen: vigente?.resumen ?? null,
    error: vigente?.error ?? null,
    cargando: !vigente,
    cargandoMas,
    cargarMas,
    recargar,
    filtrosApi,
  };
}

// ---------------------------------------------------------------------------
// Barra de filtros
// ---------------------------------------------------------------------------

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function fechaCorta(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MESES[m - 1].slice(0, 3)} ${y}`;
}

/** Texto corto de qué se está viendo: "en diciembre de 2026", "del 1 dic al 15 dic". */
function descripcionFiltro(
  filtros: FiltrosJornadas,
  periodoActivo: string | undefined,
): string {
  const soloPeriodo =
    !filtros.busqueda &&
    !filtros.actividadId &&
    !filtros.subactividadId &&
    !filtros.procesoId &&
    !filtros.agenteId &&
    filtros.situaciones.length === 0;
  let periodo = "";
  if (periodoActivo === "mes" || periodoActivo === "mes-anterior") {
    const [y, m] = filtros.desde.split("-").map(Number);
    periodo = `en ${MESES[m - 1]} de ${y}`;
  } else if (periodoActivo === "30") {
    periodo = "en los últimos 30 días";
  } else if (filtros.desde && filtros.hasta) {
    periodo = `del ${fechaCorta(filtros.desde)} al ${fechaCorta(filtros.hasta)}`;
  } else if (filtros.desde) {
    periodo = `desde el ${fechaCorta(filtros.desde)}`;
  } else if (filtros.hasta) {
    periodo = `hasta el ${fechaCorta(filtros.hasta)}`;
  }
  if (soloPeriodo) return periodo || "con estos filtros";
  return periodo ? `${periodo}, con estos filtros` : "con estos filtros";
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

interface NodoPlan {
  actividades: OpcionDesplegable[];
  subactividades: (OpcionDesplegable & { actividadId: string })[];
  procesos: (OpcionDesplegable & {
    actividadId: string;
    subactividadId: string;
  })[];
}

function nodosDelPlan(plan: PlanProyecto | null): NodoPlan {
  const nodos: NodoPlan = { actividades: [], subactividades: [], procesos: [] };
  for (const actividad of plan?.actividades ?? []) {
    nodos.actividades.push({ id: actividad.id, nombre: actividad.nombre });
    for (const sub of actividad.subactividades ?? []) {
      nodos.subactividades.push({
        id: sub.id,
        nombre: sub.nombre,
        subtitulo: actividad.nombre,
        actividadId: actividad.id,
      });
      for (const proceso of sub.procesos ?? []) {
        nodos.procesos.push({
          id: proceso.id,
          nombre: proceso.nombre,
          subtitulo: `${actividad.nombre} · ${sub.nombre}`,
          actividadId: actividad.id,
          subactividadId: sub.id,
        });
      }
    }
  }
  return nodos;
}

export function BarraFiltrosJornadas({
  filtros,
  onCambiar,
  plan,
  proyecto,
  resumen,
  total,
  totalProyecto,
  cargando,
  puedeDescargar,
  descargando,
  onDescargar,
}: {
  filtros: FiltrosJornadas;
  onCambiar: (filtros: FiltrosJornadas) => void;
  plan: PlanProyecto | null;
  proyecto: Proyecto;
  resumen: ResumenJornadas | null;
  /** Jornadas que cumplen todos los filtros. */
  total: number;
  /** Jornadas del proyecto sin ningún filtro. */
  totalProyecto: number;
  cargando: boolean;
  puedeDescargar: boolean;
  descargando: boolean;
  onDescargar: () => void;
}) {
  const nodos = useMemo(() => nodosDelPlan(plan), [plan]);
  const agentes = useMemo<OpcionDesplegable[]>(
    () =>
      (proyecto.personal ?? []).map((persona) => ({
        id: persona.id,
        nombre: persona.nombreCompleto,
        subtitulo: persona.correo,
      })),
    [proyecto.personal],
  );
  const subactividades = filtros.actividadId
    ? nodos.subactividades.filter((s) => s.actividadId === filtros.actividadId)
    : nodos.subactividades;
  const procesos = nodos.procesos.filter(
    (p) =>
      (!filtros.subactividadId ||
        p.subactividadId === filtros.subactividadId) &&
      (!filtros.actividadId || p.actividadId === filtros.actividadId),
  );
  const activos = hayFiltrosActivos(filtros);
  const fechasInvertidas =
    Boolean(filtros.desde && filtros.hasta) && filtros.desde > filtros.hasta;
  const periodoActivo = PERIODOS.find((p) => {
    const r = p.rango();
    return r.desde === filtros.desde && r.hasta === filtros.hasta;
  })?.id;

  function cambiar(parcial: Partial<FiltrosJornadas>) {
    onCambiar({ ...filtros, ...parcial });
  }

  function alternarSituacion(id: SituacionJornada) {
    const actuales = new Set(filtros.situaciones);
    if (actuales.has(id)) actuales.delete(id);
    else actuales.add(id);
    // Mantener el orden de SITUACIONES para que la URL sea estable.
    cambiar({ situaciones: IDS_SITUACION.filter((s) => actuales.has(s)) });
  }

  function elegirActividad(id: string) {
    cambiar({ actividadId: id, subactividadId: "", procesoId: "" });
  }

  function elegirSubactividad(id: string) {
    const sub = nodos.subactividades.find((s) => s.id === id);
    cambiar({
      subactividadId: id,
      procesoId: "",
      actividadId: sub?.actividadId ?? filtros.actividadId,
    });
  }

  function elegirProceso(id: string) {
    const proceso = nodos.procesos.find((p) => p.id === id);
    cambiar({
      procesoId: id,
      subactividadId: proceso?.subactividadId ?? filtros.subactividadId,
      actividadId: proceso?.actividadId ?? filtros.actividadId,
    });
  }

  const sinFiltroSituacion = filtros.situaciones.length === 0;

  return (
    <section className="rounded-2xl border border-ruralia-teal-border bg-white p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListFilter className="h-4 w-4 text-ruralia-teal" />
          <h3 className="text-sm font-semibold text-zinc-900">Filtros</h3>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-[11px] font-semibold text-ruralia-teal-text">
            {cargando ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            {total} {total === 1 ? "jornada" : "jornadas"}
          </span>
          {activos && total !== totalProyecto ? (
            <span className="text-xs text-zinc-500">
              {descripcionFiltro(filtros, periodoActivo)} · {totalProyecto} en
              todo el proyecto
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activos ? (
            <button
              type="button"
              onClick={() => onCambiar(filtrosPorDefecto())}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
              Restablecer filtros
            </button>
          ) : null}
          {puedeDescargar ? (
            <button
              type="button"
              onClick={onDescargar}
              disabled={
                descargando || cargando || total === 0 || fechasInvertidas
              }
              title={
                total === 0
                  ? "No hay jornadas con estos filtros"
                  : "Descarga un ZIP con los PDF, fotos y adjuntos de todas las jornadas filtradas"
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-ruralia-teal px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-ruralia-teal-hover disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Descargar {total} {total === 1 ? "jornada" : "jornadas"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-600">
            Estado
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => cambiar({ situaciones: [] })}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                sinFiltroSituacion
                  ? "bg-ruralia-teal text-white"
                  : "bg-ruralia-teal-soft text-ruralia-teal-text hover:bg-ruralia-teal-soft/70"
              }`}
            >
              Todas
              {resumen ? (
                <span className="ml-1.5 opacity-80">
                  {resumen.total + resumen.porSituacion.CANCELADA}
                </span>
              ) : null}
            </button>
            {SITUACIONES.map((s) => {
              const activa = filtros.situaciones.includes(s.id);
              const cantidad = resumen?.porSituacion[s.id];
              return (
                <button
                  key={s.id}
                  type="button"
                  title={s.ayuda}
                  aria-pressed={activa}
                  onClick={() => alternarSituacion(s.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                    activa
                      ? "border-ruralia-teal bg-ruralia-teal text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-ruralia-teal-border hover:bg-ruralia-teal-soft/50"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${activa ? "bg-white" : s.punto}`}
                  />
                  {s.etiqueta}
                  {cantidad != null ? (
                    <span
                      className={`rounded-full px-1.5 text-xs font-semibold ${
                        activa
                          ? "bg-white/20 text-white"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {cantidad}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-zinc-500">
            Puedes elegir varios. Los números cuentan las jornadas del periodo y
            los filtros elegidos.
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-600">
            Periodo
          </span>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-wrap gap-1 rounded-xl border border-zinc-200 bg-white p-1">
              {PERIODOS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => cambiar(p.rango())}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    periodoActivo === p.id
                      ? "bg-ruralia-teal text-white"
                      : "text-zinc-600 hover:bg-ruralia-teal-soft"
                  }`}
                >
                  {p.etiqueta}
                </button>
              ))}
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:max-w-md">
              <Campo etiqueta="Desde">
                <SelectorFechaJornada
                  value={filtros.desde}
                  onChange={(valor) => cambiar({ desde: valor })}
                />
              </Campo>
              <Campo etiqueta="Hasta">
                <SelectorFechaJornada
                  value={filtros.hasta}
                  onChange={(valor) => cambiar({ hasta: valor })}
                />
              </Campo>
            </div>
            {!periodoActivo && (filtros.desde || filtros.hasta) ? (
              <span className="inline-flex items-center gap-1 pb-2.5 text-xs text-zinc-500">
                <CalendarRange className="h-3.5 w-3.5 text-ruralia-teal-muted" />
                Rango personalizado
              </span>
            ) : null}
          </div>
          {fechasInvertidas ? (
            <p className="mt-2 text-xs font-medium text-red-600">
              La fecha inicial es posterior a la final.
            </p>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Campo etiqueta="Actividad">
            <SelectorDesplegable
              value={filtros.actividadId}
              onChange={elegirActividad}
              opciones={nodos.actividades}
              permitirVacio
              etiquetaVacio="Todas las actividades"
              placeholder="Todas las actividades"
              mensajeSinOpciones="El plan no tiene actividades"
              icono={Layers}
            />
          </Campo>
          <Campo etiqueta="Subactividad">
            <SelectorDesplegable
              value={filtros.subactividadId}
              onChange={elegirSubactividad}
              opciones={subactividades}
              permitirVacio
              etiquetaVacio="Todas las subactividades"
              placeholder="Todas las subactividades"
              mensajeSinOpciones="No hay subactividades"
              icono={FolderTree}
            />
          </Campo>
          <Campo etiqueta="Proceso">
            <SelectorDesplegable
              value={filtros.procesoId}
              onChange={elegirProceso}
              opciones={procesos}
              permitirVacio
              etiquetaVacio="Todos los procesos"
              placeholder="Todos los procesos"
              mensajeSinOpciones="No hay procesos"
              icono={Target}
            />
          </Campo>
          <Campo etiqueta="Agente de campo">
            <SelectorDesplegable
              value={filtros.agenteId}
              onChange={(id) => cambiar({ agenteId: id })}
              opciones={agentes}
              permitirVacio
              etiquetaVacio="Todos los agentes"
              placeholder="Todos los agentes"
              mensajeSinOpciones="El proyecto no tiene agentes"
              icono={UserRound}
            />
          </Campo>
        </div>

        <Campo etiqueta="Buscar">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={filtros.busqueda}
              onChange={(e) => cambiar({ busqueda: e.target.value })}
              placeholder="Nombre de la jornada, agente, meta, vereda o beneficiario"
              className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none transition hover:border-ruralia-teal-border focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
            />
          </div>
        </Campo>
      </div>
    </section>
  );
}
