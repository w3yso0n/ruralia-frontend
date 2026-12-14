"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarRange,
  Info,
  Plus,
  Search,
  Sparkles,
  Target,
  UserPlus,
  X,
} from "lucide-react";
import {
  BarraAvance,
  formatearNumero,
} from "@/components/evaluaciones/indicadores-evaluacion";
import { Alerta, Spinner } from "@/components/ui/modal";
import { SelectorDesplegable } from "@/components/ui/selector-desplegable";
import { confirmarEliminacionSimple } from "@/lib/swal";
import {
  eliminarAsignacionesMeta,
  guardarAsignacionesMeta,
  listarAsignacionesMeta,
  obtenerPersonalCampo,
  obtenerResumenCuotasMeses,
} from "@/lib/api";
import type {
  AsignacionMeta,
  MetaPlan,
  PersonaCampo,
  PlanProyecto,
  Proyecto,
  ResumenCuotasMeses,
} from "@/lib/types";

const MESES_LARGOS = [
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

type Modo = "MES" | "PROYECTO";

const MESES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

interface PanelAsignacionesProps {
  token: string;
  proyectoId: string;
  proyecto: Proyecto;
  plan: PlanProyecto | null;
  puedeGestionar: boolean;
}

function metasDelPlan(plan: PlanProyecto | null): MetaPlan[] {
  if (!plan) return [];
  return (plan.actividades ?? []).flatMap((a) =>
    (a.subactividades ?? []).flatMap((s) =>
      (s.procesos ?? []).flatMap((p) => p.metas ?? []),
    ),
  );
}

function normalizar(texto: string) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** 10 entre 3 queda 4, 3 y 3: no existe media jornada. */
function repartirEnEnteros(total: number, n: number): number[] {
  if (n <= 0) return [];
  const entero = Math.max(Math.round(total), 0);
  const base = Math.floor(entero / n);
  const sobrante = entero - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < sobrante ? 1 : 0));
}

/**
 * Cuotas por meta. La lista muestra solo a quienes participan en la meta
 * (tienen jornadas o una cuota guardada) más a quien se agregue a mano; el
 * resto del personal de campo se busca en "Agregar personas". El reparto
 * equitativo divide la meta entre las personas de la lista.
 */
export function PanelAsignaciones({
  token,
  proyectoId,
  plan,
  puedeGestionar,
}: PanelAsignacionesProps) {
  const metas = useMemo(() => metasDelPlan(plan), [plan]);
  const [metaIdElegida, setMetaId] = useState("");
  const [modoElegido, setModo] = useState<Modo | null>(null);
  const [periodoIdElegido, setPeriodoId] = useState("");
  const metaId = metaIdElegida || metas[0]?.id || "";
  const metaSeleccionada = metas.find((m) => m.id === metaId);
  const periodos = useMemo(
    () =>
      [...(metaSeleccionada?.periodos ?? [])].sort(
        (a, b) => a.anio - b.anio || a.mes - b.mes,
      ),
    [metaSeleccionada],
  );
  // Por defecto: por mes si la meta está dividida por meses (el mes actual,
  // o el más cercano); si no, todo el proyecto.
  const modo: Modo = modoElegido ?? (periodos.length ? "MES" : "PROYECTO");
  const periodoDefecto = useMemo(() => {
    if (!periodos.length) return undefined;
    const hoy = new Date();
    const clave = (a: number, m: number) => a * 12 + m;
    const actual = clave(hoy.getFullYear(), hoy.getMonth() + 1);
    return (
      periodos.find((p) => clave(p.anio, p.mes) === actual) ??
      periodos.find((p) => clave(p.anio, p.mes) > actual) ??
      periodos[periodos.length - 1]
    );
  }, [periodos]);
  const periodo =
    modo === "MES"
      ? (periodos.find((p) => p.id === periodoIdElegido) ?? periodoDefecto)
      : undefined;
  const sinMeses = modo === "MES" && !periodo;
  // Meta dividida por meses: las cuotas se ponen por mes y "Todo el proyecto"
  // es un resumen de solo lectura (suma de los meses de cada persona).
  const dividida = periodos.length > 0;
  const modoResumen = modo === "PROYECTO" && dividida;

  const [personal, setPersonal] = useState<PersonaCampo[] | null>(null);
  const [asignaciones, setAsignaciones] = useState<AsignacionMeta[]>([]);
  /** Meta por meses: cuotas viejas de todo el proyecto que ya no cuentan. */
  const [obsoletas, setObsoletas] = useState<AsignacionMeta[]>([]);
  const [resumen, setResumen] = useState<ResumenCuotasMeses[]>([]);
  /** Cuota escrita por usuario (texto del input). */
  const [cuotas, setCuotas] = useState<Record<string, string>>({});
  /** Personas agregadas a mano que aún no tienen jornadas ni cuota. */
  const [agregadas, setAgregadas] = useState<string[]>([]);
  const [cargando, setCargando] = useState(true);
  const [recarga, setRecarga] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    if (!metaId || sinMeses) return;
    let cancelado = false;
    async function cargar() {
      setCargando(true);
      setError(null);
      try {
        const [gente, datos, totales, porMeses] = await Promise.all([
          obtenerPersonalCampo(token, proyectoId, {
            metaId,
            metaPeriodoId: periodo?.id,
          }),
          // Cuotas del mes, o de todo el proyecto si la meta no va por meses.
          modoResumen
            ? Promise.resolve([] as AsignacionMeta[])
            : listarAsignacionesMeta(token, proyectoId, {
                metaId,
                anio: periodo?.anio,
                mes: periodo?.mes,
              }),
          dividida
            ? listarAsignacionesMeta(token, proyectoId, { metaId })
            : Promise.resolve([] as AsignacionMeta[]),
          modoResumen
            ? obtenerResumenCuotasMeses(token, proyectoId, metaId)
            : Promise.resolve([] as ResumenCuotasMeses[]),
        ]);
        if (cancelado) return;
        setPersonal(gente);
        setAsignaciones(datos);
        setObsoletas(totales);
        setResumen(porMeses);
        setCuotas(
          Object.fromEntries(
            datos.map((a) => [a.usuario.id, String(a.cantidadAsignada)]),
          ),
        );
        setAgregadas([]);
      } catch (err) {
        if (!cancelado) {
          setPersonal((p) => p ?? []);
          setError(
            err instanceof Error ? err.message : "Error al cargar las cuotas",
          );
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }
    void cargar();
    return () => {
      cancelado = true;
    };
  }, [
    token,
    proyectoId,
    metaId,
    sinMeses,
    dividida,
    modoResumen,
    periodo?.id,
    periodo?.anio,
    periodo?.mes,
    recarga,
  ]);

  const guardadas = useMemo(
    () => new Map(asignaciones.map((a) => [a.usuario.id, a])),
    [asignaciones],
  );

  // En la lista: quien tiene jornadas en la meta, quien ya tiene cuota y
  // quien se agregó a mano. Más jornadas primero.
  const enLista = useMemo(() => {
    const ids = new Set(agregadas);
    for (const p of personal ?? []) {
      if (p.conteoJornadas > 0 || guardadas.has(p.id)) ids.add(p.id);
    }
    return (personal ?? [])
      .filter((p) => ids.has(p.id))
      .sort(
        (a, b) =>
          b.conteoJornadas - a.conteoJornadas ||
          a.nombreCompleto.localeCompare(b.nombreCompleto, "es"),
      );
  }, [personal, guardadas, agregadas]);

  const disponibles = useMemo(() => {
    const dentro = new Set(enLista.map((p) => p.id));
    const termino = normalizar(busqueda.trim());
    return (personal ?? []).filter(
      (p) =>
        !dentro.has(p.id) &&
        (!termino || normalizar(p.nombreCompleto).includes(termino)),
    );
  }, [personal, enLista, busqueda]);

  const objetivo = periodo
    ? Number(periodo.cantidadPlaneada)
    : Number(metaSeleccionada?.cantidadTotal ?? 0);
  const suma = enLista.reduce((s, p) => {
    const n = Number(cuotas[p.id]);
    return s + (Number.isFinite(n) ? n : 0);
  }, 0);

  function repartir() {
    if (!enLista.length) return;
    // La unidad de más va a quien más jornadas lleva (enLista ya está así).
    const cantidades = repartirEnEnteros(objetivo, enLista.length);
    setCuotas((prev) => {
      const nuevo = { ...prev };
      enLista.forEach((p, i) => {
        nuevo[p.id] = String(cantidades[i]);
      });
      return nuevo;
    });
    setOk(
      `${formatearNumero(objetivo)} repartidos entre ${enLista.length} ${enLista.length === 1 ? "persona" : "personas"}. Revisa y guarda para aplicar.`,
    );
  }

  function quitar(id: string) {
    setAgregadas((prev) => prev.filter((x) => x !== id));
    setCuotas((prev) => {
      const nuevo = { ...prev };
      delete nuevo[id];
      return nuevo;
    });
  }

  async function eliminarGuardadas(lista: AsignacionMeta[], texto: string) {
    if (!lista.length) return;
    const confirmado = await confirmarEliminacionSimple({
      titulo: lista.length === 1 ? "Quitar cuota" : "Quitar cuotas",
      texto,
      textoConfirmar: "Sí, quitar",
    });
    if (!confirmado) return;
    setError(null);
    setOk(null);
    try {
      await eliminarAsignacionesMeta(
        token,
        proyectoId,
        lista.map((a) => a.id),
      );
      setOk(
        lista.length === 1
          ? "Cuota quitada"
          : `${lista.length} cuotas quitadas`,
      );
      setRecarga((n) => n + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron quitar las cuotas",
      );
    }
  }

  // Cuotas del proyecto de quien no tiene ninguna jornada en la meta (las
  // dejó el reparto viejo). Solo en "todo el proyecto": por mes, que alguien
  // no tenga jornadas todavía en ese mes es normal.
  const cuotasSinJornadas =
    modo === "PROYECTO" && !dividida
      ? enLista
          .filter((p) => p.conteoJornadas === 0)
          .map((p) => guardadas.get(p.id))
          .filter((a): a is AsignacionMeta => !!a)
      : [];

  async function guardar() {
    const payload = enLista
      .filter((p) => (cuotas[p.id] ?? "").trim() !== "")
      .map((p) => ({
        usuarioId: p.id,
        cantidadAsignada: Number(cuotas[p.id]),
      }));
    if (
      payload.some(
        (f) => !Number.isInteger(f.cantidadAsignada) || f.cantidadAsignada < 0,
      )
    ) {
      setError("Las cuotas van en números enteros: no existe media jornada");
      return;
    }
    if (payload.length === 0) {
      setError("Indica al menos una cuota");
      return;
    }

    setGuardando(true);
    setError(null);
    setOk(null);
    try {
      await guardarAsignacionesMeta(token, proyectoId, {
        metaId,
        metaPeriodoId: periodo?.id,
        asignaciones: payload,
      });
      setOk("Cuotas guardadas");
      setRecarga((n) => n + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al guardar las cuotas",
      );
    } finally {
      setGuardando(false);
    }
  }

  if (metas.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm text-zinc-600">
        No hay metas en el plan. Crea metas en la pestaña Plan para poder
        repartir cuotas personales.
      </div>
    );
  }

  if (personal && personal.length === 0 && !cargando) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        El proyecto no tiene técnicos ni socioempresariales. Asígnalos en la
        pestaña Equipo del proyecto para repartir cuotas.
      </div>
    );
  }

  const unidad = metaSeleccionada?.unidadMedida ?? "";
  const diferencia = objetivo - suma;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
        <h3 className="font-semibold text-zinc-900">Reparto de cuotas</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Elige una meta y cuánto le toca a cada técnico o socioempresarial. El
          avance cuenta sus jornadas aprobadas de esa meta.
        </p>

        <div className="mt-4 flex flex-wrap gap-4">
          <div className="min-w-[220px] flex-1">
            <span className="mb-1.5 block text-sm font-medium text-zinc-700">
              Meta del proceso
            </span>
            <SelectorDesplegable
              value={metaId}
              onChange={(id) => {
                setMetaId(id);
                setModo(null);
                setPeriodoId("");
                setOk(null);
              }}
              opciones={metas.map((m) => ({
                id: m.id,
                nombre: m.nombre,
                subtitulo: `${m.cantidadTotal} ${m.unidadMedida}`,
              }))}
              mensajeSinOpciones="Sin metas en el plan"
              icono={Target}
            />
          </div>

          <div className="min-w-[220px] flex-1">
            <span className="mb-1.5 block text-sm font-medium text-zinc-700">
              Tipo de cuota
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-white p-1">
              {(
                [
                  { id: "MES", etiqueta: "Por mes", icono: CalendarDays },
                  {
                    id: "PROYECTO",
                    etiqueta: dividida
                      ? "Todo el proyecto (resumen)"
                      : "Todo el proyecto",
                    icono: CalendarRange,
                  },
                ] as const
              ).map((o) => {
                const Icono = o.icono;
                const activo = modo === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setModo(o.id);
                      setOk(null);
                    }}
                    aria-pressed={activo}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      activo
                        ? "bg-ruralia-teal text-white"
                        : "text-zinc-600 hover:bg-ruralia-teal-soft"
                    }`}
                  >
                    <Icono className="h-4 w-4" />
                    {o.etiqueta}
                  </button>
                );
              })}
            </div>
          </div>

          {modo === "MES" && periodos.length ? (
            <div className="min-w-[200px] flex-1">
              <span className="mb-1.5 block text-sm font-medium text-zinc-700">
                Mes
              </span>
              <SelectorDesplegable
                value={periodo?.id ?? ""}
                onChange={(id) => {
                  setPeriodoId(id);
                  setOk(null);
                }}
                opciones={periodos.map((p) => ({
                  id: p.id,
                  nombre: `${MESES[p.mes - 1]} ${p.anio}`,
                  subtitulo: `Plan del mes: ${p.cantidadPlaneada}`,
                }))}
                icono={CalendarDays}
              />
            </div>
          ) : null}
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-xl bg-ruralia-teal-soft/50 px-3 py-2.5 text-xs text-ruralia-teal-text">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {modo === "MES" ? (
            <span>
              <strong className="font-semibold">Por mes:</strong> cuánto le toca
              a cada persona en ese mes. Se compara con los días que van del
              mes: con 30, a medio mes debería llevar 15. El total del proyecto
              de cada persona es la suma de sus meses.
            </span>
          ) : dividida ? (
            <span>
              <strong className="font-semibold">Resumen:</strong> esta meta está
              dividida por meses en el Plan, así que las cuotas se ponen en cada
              mes. Aquí ves el total de cada persona: la suma de sus meses y lo
              aprobado en ellos. Para cambiarlo, usa{" "}
              <button
                type="button"
                onClick={() => setModo("MES")}
                className="font-semibold underline"
              >
                Por mes
              </button>
              .
            </span>
          ) : (
            <span>
              <strong className="font-semibold">Todo el proyecto:</strong> esta
              meta no está dividida por meses, así que la cuota es para toda la
              vigencia del proyecto. Se compara con el tiempo que lleva el
              proyecto: a la mitad del proyecto debería llevar la mitad.
            </span>
          )}
        </p>
      </div>

      {error ? <Alerta mensaje={error} /> : null}
      {ok ? <Alerta mensaje={ok} tipo="exito" /> : null}

      {dividida && obsoletas.length && !cargando ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>
            {obsoletas.length}{" "}
            {obsoletas.length === 1
              ? "persona tiene una cuota de todo el proyecto puesta antes. Ya no cuenta"
              : "personas tienen cuota de todo el proyecto puesta antes. Ya no cuentan"}
            : esta meta se reparte por mes.
          </span>
          {puedeGestionar ? (
            <button
              type="button"
              onClick={() =>
                void eliminarGuardadas(
                  obsoletas,
                  `Se quitarán ${obsoletas.length} ${obsoletas.length === 1 ? "cuota" : "cuotas"} de todo el proyecto de esta meta. Ya no se usaban porque la meta se reparte por mes. Las cuotas por mes y las jornadas no cambian.`,
                )
              }
              className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-100"
            >
              Quitarlas
            </button>
          ) : null}
        </div>
      ) : null}

      {modoResumen ? (
        cargando ? (
          <Spinner />
        ) : (
          <ResumenPorMeses
            filas={resumen}
            unidad={metaSeleccionada?.unidadMedida ?? ""}
            metaTotal={Number(metaSeleccionada?.cantidadTotal ?? 0)}
          />
        )
      ) : sinMeses ? (
        <div className="rounded-2xl border border-dashed border-ruralia-teal-border bg-white px-6 py-10 text-center text-sm text-zinc-600">
          Esta meta no está dividida por meses. Divídela en la pestaña{" "}
          <span className="font-semibold text-ruralia-teal-text">Plan</span> del
          proyecto (Desglose mensual) o usa{" "}
          <button
            type="button"
            onClick={() => setModo("PROYECTO")}
            className="font-semibold text-ruralia-teal-text hover:underline"
          >
            Todo el proyecto
          </button>
          .
        </div>
      ) : cargando || !personal ? (
        <Spinner />
      ) : (
        <section className="rounded-2xl border border-ruralia-teal-border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4">
            <div>
              <h3 className="font-semibold text-zinc-900">
                {enLista.length} {enLista.length === 1 ? "persona" : "personas"}{" "}
                {periodo
                  ? `en ${MESES_LARGOS[periodo.mes - 1]} ${periodo.anio}`
                  : "en todo el proyecto"}
              </h3>
              <p className="text-xs text-zinc-500">
                {periodo
                  ? `Quien tiene jornadas de esta meta en ${MESES_LARGOS[periodo.mes - 1]} o cuota de ese mes.`
                  : "Quien tiene jornadas en esta meta o cuota de todo el proyecto."}{" "}
                De {personal.length} técnicos y socioempresariales.
              </p>
            </div>
            {puedeGestionar ? (
              <div className="flex flex-wrap items-center gap-1">
                {cuotasSinJornadas.length ? (
                  <button
                    type="button"
                    onClick={() =>
                      void eliminarGuardadas(
                        cuotasSinJornadas,
                        `${cuotasSinJornadas.length} ${cuotasSinJornadas.length === 1 ? "persona tiene" : "personas tienen"} cuota de todo el proyecto en esta meta pero ninguna jornada en ella. Se les quitará la cuota y dejarán de aparecer aquí.`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-zinc-600 hover:bg-zinc-100"
                  >
                    <X className="h-4 w-4" />
                    Quitar {cuotasSinJornadas.length}{" "}
                    {cuotasSinJornadas.length === 1 ? "cuota" : "cuotas"} sin
                    jornadas
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setBuscadorAbierto((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft"
                >
                  <UserPlus className="h-4 w-4" />
                  Agregar personas
                </button>
              </div>
            ) : null}
          </div>

          {buscadorAbierto && puedeGestionar ? (
            <div className="border-b border-zinc-100 bg-ruralia-teal-soft/30 px-5 py-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  autoFocus
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar técnico o socioempresarial"
                  className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none transition hover:border-ruralia-teal-border focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
                />
              </div>
              {disponibles.length ? (
                <ul className="mt-2 max-h-56 divide-y divide-zinc-100 overflow-y-auto rounded-xl border border-zinc-200 bg-white">
                  {disponibles.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setAgregadas((prev) => [...prev, p.id])}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm transition hover:bg-ruralia-teal-soft"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-zinc-900">
                            {p.nombreCompleto}
                          </span>
                          <span className="block text-xs text-zinc-500">
                            {p.rol}
                          </span>
                        </span>
                        <Plus className="h-4 w-4 shrink-0 text-ruralia-teal" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-zinc-500">
                  {busqueda.trim()
                    ? "Nadie coincide con la búsqueda."
                    : "Todo el personal de campo ya está en la lista."}
                </p>
              )}
            </div>
          ) : null}

          {enLista.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-zinc-600">
              {periodo
                ? `Nadie tiene jornadas ni cuota de esta meta en ${MESES_LARGOS[periodo.mes - 1]}.`
                : "Nadie tiene jornadas ni cuota en esta meta todavía."}
              {puedeGestionar ? (
                <>
                  {" "}
                  Usa{" "}
                  <span className="font-semibold text-ruralia-teal-text">
                    Agregar personas
                  </span>{" "}
                  para elegir entre quiénes repartirla.
                </>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b border-zinc-100 bg-ruralia-teal-soft/50 text-xs font-semibold text-ruralia-teal-text">
                  <tr>
                    <th className="px-5 py-3">Persona</th>
                    <th className="px-5 py-3">
                      Cuota{unidad ? ` (${unidad})` : ""}
                    </th>
                    <th className="w-2/5 px-5 py-3">Avance</th>
                    {puedeGestionar ? <th className="w-10 px-2 py-3" /> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {enLista.map((p) => {
                    const real = guardadas.get(p.id);
                    const quitable = !real && p.conteoJornadas === 0;

                    return (
                      <tr key={p.id}>
                        <td className="px-5 py-3">
                          <span className="font-medium text-zinc-900">
                            {p.nombreCompleto}
                          </span>
                          <span className="block text-xs text-zinc-500">
                            {p.rol} ·{" "}
                            {p.conteoJornadas === 1
                              ? "1 jornada"
                              : `${p.conteoJornadas} jornadas`}{" "}
                            {periodo
                              ? `en ${MESES_LARGOS[periodo.mes - 1]}`
                              : "en esta meta"}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          {puedeGestionar ? (
                            <input
                              type="number"
                              min={0}
                              step="1"
                              inputMode="numeric"
                              value={cuotas[p.id] ?? ""}
                              placeholder="Sin cuota"
                              onChange={(e) =>
                                setCuotas((prev) => ({
                                  ...prev,
                                  [p.id]: e.target.value,
                                }))
                              }
                              className="w-28 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-zinc-400 hover:border-ruralia-teal-border focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
                            />
                          ) : (
                            <span className="text-zinc-900">
                              {real
                                ? formatearNumero(real.cantidadAsignada)
                                : "Sin cuota"}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {real && real.cantidadAsignada > 0 ? (
                            <>
                              <BarraAvance
                                porcentaje={real.cumplimientoPorcentaje}
                              />
                              <span className="mt-1 block text-xs text-zinc-500">
                                <span className="font-semibold text-zinc-900">
                                  {formatearNumero(real.ejecutado)}
                                </span>{" "}
                                {real.ejecutado === 1
                                  ? "aprobada"
                                  : "aprobadas"}{" "}
                                de una cuota de{" "}
                                {formatearNumero(real.cantidadAsignada)} (
                                {formatearNumero(real.cumplimientoPorcentaje)}%)
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-zinc-400">
                              Sin cuota guardada
                            </span>
                          )}
                        </td>
                        {puedeGestionar ? (
                          <td className="px-2 py-3">
                            {quitable || real ? (
                              <button
                                type="button"
                                onClick={() =>
                                  real
                                    ? void eliminarGuardadas(
                                        [real],
                                        `Se quitará la cuota de ${formatearNumero(real.cantidadAsignada)} de ${p.nombreCompleto}${periodo ? ` en ${MESES_LARGOS[periodo.mes - 1]}` : " en todo el proyecto"}. Sus jornadas no cambian.`,
                                      )
                                    : quitar(p.id)
                                }
                                aria-label={
                                  real
                                    ? `Quitar la cuota de ${p.nombreCompleto}`
                                    : `Quitar a ${p.nombreCompleto} de la lista`
                                }
                                title={
                                  real ? "Quitar cuota" : "Quitar de la lista"
                                }
                                className="rounded-lg p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            ) : null}
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {enLista.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-5 py-4">
              <p className="text-sm text-zinc-700">
                Suma{" "}
                <span className="font-semibold text-zinc-900">
                  {formatearNumero(suma)}
                </span>{" "}
                de {formatearNumero(objetivo)} {unidad}{" "}
                {periodo
                  ? `planeadas para ${MESES_LARGOS[periodo.mes - 1]}`
                  : "de la meta total"}
                {diferencia > 0 ? (
                  <span className="text-zinc-500">
                    {" "}
                    · faltan {formatearNumero(diferencia)} por asignar
                  </span>
                ) : diferencia < 0 ? (
                  <span className="font-semibold text-amber-800">
                    {" "}
                    · se pasa por {formatearNumero(-diferencia)}
                  </span>
                ) : null}
              </p>
              {puedeGestionar ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={repartir}
                    title={`Divide ${formatearNumero(objetivo)} en partes enteras entre las personas de la lista`}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                  >
                    <Sparkles className="h-4 w-4 text-ruralia-teal" />
                    Repartir entre {enLista.length}
                  </button>
                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() => void guardar()}
                    className="rounded-xl bg-ruralia-teal px-4 py-2 text-sm font-semibold text-white hover:bg-ruralia-teal-hover disabled:opacity-50"
                  >
                    {guardando ? "Guardando..." : "Guardar cuotas"}
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}

/** "Todo el proyecto" de una meta por meses: total de cada persona. */
function ResumenPorMeses({
  filas,
  unidad,
  metaTotal,
}: {
  filas: ResumenCuotasMeses[];
  unidad: string;
  metaTotal: number;
}) {
  if (!filas.length) {
    return (
      <div className="rounded-2xl border border-dashed border-ruralia-teal-border bg-white px-6 py-10 text-center text-sm text-zinc-600">
        Nadie tiene cuota en ningún mes de esta meta todavía. Asígnala en{" "}
        <span className="font-semibold text-ruralia-teal-text">Por mes</span>.
      </div>
    );
  }
  const total = filas.reduce((s, f) => s + f.cantidadTotal, 0);
  return (
    <section className="overflow-x-auto rounded-2xl border border-ruralia-teal-border bg-white">
      <div className="border-b border-zinc-100 px-5 py-4">
        <h3 className="font-semibold text-zinc-900">
          {filas.length} {filas.length === 1 ? "persona" : "personas"} con cuota
          en algún mes
        </h3>
        <p className="text-xs text-zinc-500">
          Suma de cuotas: {formatearNumero(total)} de{" "}
          {formatearNumero(metaTotal)} {unidad} de la meta.
        </p>
      </div>
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="border-b border-zinc-100 bg-ruralia-teal-soft/50 text-xs font-semibold text-ruralia-teal-text">
          <tr>
            <th className="px-5 py-3">Persona</th>
            <th className="px-5 py-3">Por mes</th>
            <th className="px-5 py-3">Total</th>
            <th className="w-1/3 px-5 py-3">Avance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {filas.map((f) => (
            <tr key={f.usuario.id}>
              <td className="px-5 py-3 font-medium text-zinc-900">
                {f.usuario.nombreCompleto}
              </td>
              <td className="px-5 py-3">
                <span className="flex flex-wrap gap-1">
                  {f.meses.map((m) => (
                    <span
                      key={`${m.anio}-${m.mes}`}
                      className="rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-xs font-semibold text-ruralia-teal-text"
                    >
                      {MESES[m.mes - 1]} {m.anio}: {m.cantidad}
                    </span>
                  ))}
                </span>
              </td>
              <td className="px-5 py-3 font-semibold text-zinc-900">
                {formatearNumero(f.cantidadTotal)}
              </td>
              <td className="px-5 py-3">
                <BarraAvance
                  porcentaje={
                    f.cantidadTotal > 0
                      ? (f.ejecutado / f.cantidadTotal) * 100
                      : 0
                  }
                />
                <span className="mt-1 block text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-900">
                    {formatearNumero(f.ejecutado)}
                  </span>{" "}
                  aprobadas de {formatearNumero(f.cantidadTotal)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
