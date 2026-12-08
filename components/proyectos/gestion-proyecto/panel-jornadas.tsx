"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Calendar,
  CalendarClock,
  ClipboardList,
  FileText,
  Link2,
  Loader2,
  MapPin,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AutocompletadoJornadaVista } from "@/components/proyectos/gestion-proyecto/autocompletado-jornada";
import { usePermisos } from "@/lib/use-permisos";
import {
  SituacionJornadaPill,
  formatearFechaJornada,
} from "@/components/proyectos/gestion-proyecto/estado-jornada";
import { nombreLugarJornada } from "@/components/proyectos/gestion-proyecto/selector-lugar-jornada";
import { Alerta } from "@/components/ui/modal";
import { ArbolJornadas } from "@/components/proyectos/gestion-proyecto/arbol-jornadas";
import {
  GrupoJornadas,
  type MiembroGrupoVista,
} from "@/components/proyectos/gestion-proyecto/grupo-jornadas";
import { ModalCambiarFecha } from "@/components/proyectos/gestion-proyecto/modal-cambiar-fecha";
import { ControlAsistenciaJornada } from "@/components/proyectos/gestion-proyecto/control-asistencia-jornada";
import { FormularioJornada } from "@/components/proyectos/gestion-proyecto/formulario-jornada";
import { FormularioEditarJornada } from "@/components/proyectos/gestion-proyecto/formulario-editar-jornada";
import { EvidenciasJornada } from "@/components/proyectos/gestion-proyecto/evidencias-jornada";
import { ResultadosJornada } from "@/components/proyectos/gestion-proyecto/resultados-jornada";
import {
  BarraFiltrosJornadas,
  escribirFiltrosEnUrl,
  filtrosDesdeUrl,
  filtrosPorDefecto,
  hayFiltrosActivos,
  useJornadasServidor,
  type FiltrosJornadas,
} from "@/components/proyectos/gestion-proyecto/filtros-jornadas";
import {
  ProgresoDescargaZip,
  useDescargaZip,
} from "@/components/proyectos/gestion-proyecto/progreso-descarga-zip";
import {
  actualizarJornada,
  cancelarJornada,
  crearJornada,
  eliminarJornada,
  ErrorApi,
  listarBeneficiariosProyecto,
  listarGeocercasProyecto,
  obtenerIdsJornadasFiltradas,
  obtenerJornada,
} from "@/lib/api";
import {
  confirmarEliminacionForzada,
  confirmarEliminacionSimple,
  mostrarErrorApi,
} from "@/lib/swal";
import type {
  Geocerca,
  Jornada,
  PlanProyecto,
  Proyecto,
  TipoJornada,
} from "@/lib/types";
import { etiquetaOrganizacion } from "@/lib/types";

interface PanelJornadasProps {
  token: string;
  proyectoId: string;
  proyecto: Proyecto;
  plan: PlanProyecto | null;
  /** Jornadas del proyecto sin filtros (solo para saber si hay alguna). */
  totalJornadasProyecto: number;
  puedeGestionar: boolean;
  onActualizar: () => Promise<void>;
}

function etiquetaAsignacionOrganizacion(
  items: { tipo?: "ASOCIACION" | "OAM" | null }[],
) {
  const hayOam = items.some((item) => item.tipo === "OAM");
  const hayAsociacion = items.some((item) => item.tipo !== "OAM");
  if (hayOam && hayAsociacion) return "Asociaciones y OAM";
  if (hayOam) return "OAM";
  return items.length > 1 ? "Asociaciones" : "Asociación";
}

function DatoJornada({
  icono: Icono,
  etiqueta,
  children,
}: {
  icono: LucideIcon;
  etiqueta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 gap-2.5">
      <Icono className="mt-0.5 h-4 w-4 shrink-0 text-ruralia-teal" />
      <div className="min-w-0">
        <dt className="text-xs text-zinc-500">{etiqueta}</dt>
        <dd className="text-sm font-medium text-zinc-900">{children}</dd>
      </div>
    </div>
  );
}

/**
 * Jornadas del grupo de la seleccionada. La lista puede estar filtrada o
 * paginada, así que se parte de los hermanos que manda el backend y se usa la
 * versión completa de la lista cuando está cargada.
 */
function jornadasDelGrupo(
  jornadas: Jornada[],
  jornada: Jornada | undefined,
): MiembroGrupoVista[] {
  if (!jornada?.grupoJornadaId) {
    return jornada ? [jornada] : [];
  }
  const enLista = new Map(
    jornadas
      .filter((j) => j.grupoJornadaId === jornada.grupoJornadaId)
      .map((j) => [j.id, j]),
  );
  enLista.set(jornada.id, jornada);
  if (!jornada.grupo?.length) return [...enLista.values()];
  return jornada.grupo.map((hermana) => enLista.get(hermana.id) ?? hermana);
}

function sumarEjecutadoMetaLocal(jornadas: Jornada[], metaId: string): number {
  return jornadas
    .filter(
      (j) =>
        j.meta?.id === metaId &&
        j.estado !== "CANCELADA" &&
        j.estadoFuncional === "APROBADO",
    )
    .reduce((acc, j) => {
      if (j.cantidadEjecutada != null) {
        return acc + Number(j.cantidadEjecutada);
      }
      if (j.estado === "COMPLETADA") return acc + 1;
      return acc;
    }, 0);
}

export function PanelJornadas({
  token,
  proyectoId,
  proyecto,
  plan,
  totalJornadasProyecto,
  puedeGestionar,
  onActualizar,
}: PanelJornadasProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jornadaIdQuery = searchParams.get("jornadaId");

  const [jornadaSeleccionadaId, setJornadaSeleccionadaId] = useState<
    string | null
  >(jornadaIdQuery ?? null);
  const [mostrarFormulario, setMostrarFormulario] = useState(
    totalJornadasProyecto === 0 && puedeGestionar && !jornadaIdQuery,
  );
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [cambiandoFecha, setCambiandoFecha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geocercas, setGeocercas] = useState<Geocerca[]>([]);
  const [pestanaDetalle, setPestanaDetalle] = useState<"respuestas" | "ficha">(
    "respuestas",
  );
  const { puede, puedeAlguno } = usePermisos();
  // Al entrar: mes en curso. Los filtros viven en la URL mientras se navega
  // (y así llega el acceso directo desde el Plan).
  const [filtros, setFiltros] = useState<FiltrosJornadas>(() =>
    filtrosDesdeUrl(searchParams),
  );
  const lista = useJornadasServidor(token, proyectoId, filtros);
  const jornadas = lista.items;
  const zip = useDescargaZip(token, proyectoId);
  // El backend exige el mismo permiso para el ZIP del expediente.
  const puedeDescargar = puede("documentos_externos.ver");

  function cambiarFiltros(nuevos: FiltrosJornadas) {
    setFiltros(nuevos);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "jornadas");
    escribirFiltrosEnUrl(params, nuevos);
    router.replace(`/proyectos/${proyectoId}?${params.toString()}`, {
      scroll: false,
    });
  }

  /** Recarga el proyecto (avance, plan) y la lista filtrada. */
  async function actualizar() {
    await onActualizar();
    lista.recargar();
  }

  async function descargarFiltradas() {
    setError(null);
    try {
      // Todas las filtradas, no solo las páginas ya cargadas en pantalla.
      const { ids, total } = await obtenerIdsJornadasFiltradas(
        token,
        lista.filtrosApi,
      );
      if (total > ids.length) {
        setError(
          `Hay ${total} jornadas con estos filtros; se descargan las ${ids.length} más recientes. Acota el periodo para bajar el resto.`,
        );
      }
      await zip.descargar({ jornadaIds: ids });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo descargar el ZIP",
      );
    }
  }
  // Quien arma formularios o corrige respuestas puede revisar qué llega de la ficha.
  const verDatosFicha = puedeAlguno(
    "formularios.editar",
    "formularios.corregir_respuestas",
  );

  useEffect(() => {
    void listarGeocercasProyecto(token, proyectoId)
      .then(setGeocercas)
      .catch(() => setGeocercas([]));
  }, [token, proyectoId]);

  useEffect(() => {
    if (jornadaIdQuery) {
      setJornadaSeleccionadaId(jornadaIdQuery);
      setMostrarFormulario(false);
    }
  }, [jornadaIdQuery]);

  // Carga la siguiente página al llegar al final de la lista.
  const centinelaRef = useRef<HTMLDivElement | null>(null);
  const { hayMas, cargarMas } = lista;
  useEffect(() => {
    const centinela = centinelaRef.current;
    if (!centinela || !hayMas) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) void cargarMas();
      },
      { rootMargin: "80px" },
    );
    observador.observe(centinela);
    return () => observador.disconnect();
  }, [hayMas, cargarMas]);

  // Sin selección explícita se muestra la primera de la lista.
  const idSeleccion = jornadaSeleccionadaId ?? jornadas[0]?.id ?? null;

  // La seleccionada puede no estar en la lista (filtrada o paginada): por
  // ejemplo al abrir un enlace o al elegir una jornada hermana del grupo.
  const [jornadaFueraDeLista, setJornadaFueraDeLista] =
    useState<Jornada | null>(null);
  const enLista = jornadas.find((j) => j.id === idSeleccion);
  const pidiendoRef = useRef<string | null>(null);
  useEffect(() => {
    if (!idSeleccion || enLista || lista.cargando) return;
    if (pidiendoRef.current === idSeleccion) return;
    pidiendoRef.current = idSeleccion;
    void obtenerJornada(token, idSeleccion)
      .then((j) => setJornadaFueraDeLista(j))
      .catch(() => setJornadaFueraDeLista(null))
      .finally(() => {
        pidiendoRef.current = null;
      });
  }, [token, idSeleccion, enLista, lista.cargando]);

  const jornadaSeleccionada =
    enLista ??
    (jornadaFueraDeLista?.id === idSeleccion ? jornadaFueraDeLista : undefined);

  const grupoActivo = useMemo(
    () => jornadasDelGrupo(jornadas, jornadaSeleccionada),
    [jornadas, jornadaSeleccionada],
  );

  const ejecutadoMeta =
    jornadaSeleccionada?.meta?.ejecutadoTotal != null
      ? Number(jornadaSeleccionada.meta.ejecutadoTotal)
      : jornadaSeleccionada?.meta?.id
        ? sumarEjecutadoMetaLocal(jornadas, jornadaSeleccionada.meta.id)
        : null;

  const agentes = useMemo(
    () =>
      (proyecto.personal ?? []).map((p) => ({
        id: p.id,
        nombre: p.nombreCompleto,
      })),
    [proyecto.personal],
  );

  const buscarBeneficiarios = useCallback(
    async (termino: string) => {
      const respuesta = await listarBeneficiariosProyecto(token, proyecto.id, {
        busqueda: termino || undefined,
        limite: 5,
      });
      return respuesta.datos.map((b) => ({
        id: b.id,
        nombre: `${b.nombres} ${b.apellidos}`.trim(),
        subtitulo: [b.numeroDocumento, b.lineaProductiva]
          .filter(Boolean)
          .join(" · "),
      }));
    },
    [token, proyecto.id],
  );
  const hayBeneficiarios =
    (proyecto.conteoBeneficiarios ?? proyecto.beneficiarios?.length ?? 0) > 0;

  const opcionesAsociaciones = useMemo(
    () =>
      (proyecto.asociaciones ?? []).map((a) => ({
        id: a.id,
        nombre: etiquetaOrganizacion(a),
      })),
    [proyecto.asociaciones],
  );

  async function manejarCrearJornada(datos: {
    fecha: string;
    municipioId?: string | null;
    veredaId?: string | null;
    geocercaId?: string | null;
    nombre?: string;
    observaciones?: string;
    metaId: string;
    tipo: TipoJornada;
    plantillaFormularioId?: string | null;
    tecnicoResponsableIds: string[];
    requiereRevision: boolean;
    beneficiarioIds: string[];
    asociacionIds: string[];
  }) {
    setEnviando(true);
    setError(null);
    try {
      const resultado = await crearJornada(token, {
        proyectoId,
        fecha: datos.fecha,
        municipioId: datos.municipioId,
        veredaId: datos.veredaId,
        geocercaId: datos.geocercaId,
        nombre: datos.nombre,
        observaciones: datos.observaciones,
        metaId: datos.metaId,
        tipo: datos.tipo,
        plantillaFormularioId: datos.plantillaFormularioId,
        tecnicoResponsableIds: datos.tecnicoResponsableIds,
        requiereRevision: datos.requiereRevision,
        beneficiarioIds: datos.beneficiarioIds,
        asociacionIds: datos.asociacionIds,
      });
      const primera = resultado.jornadas[0];
      await actualizar();
      if (primera) {
        setJornadaSeleccionadaId(primera.id);
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", "jornadas");
        params.set("jornadaId", primera.id);
        router.replace(`/proyectos/${proyectoId}?${params.toString()}`, {
          scroll: false,
        });
      }
      setMostrarFormulario(false);
      setEditandoId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear jornada");
    } finally {
      setEnviando(false);
    }
  }

  async function manejarEditarJornada(
    jornadaId: string,
    datos: {
      fecha: string;
      municipioId?: string | null;
      veredaId?: string | null;
      geocercaId?: string | null;
      nombre?: string;
      observaciones?: string;
      metaId: string;
      tipo: TipoJornada;
      plantillaFormularioId?: string | null;
      beneficiarioIds?: string[];
      asociacionIds?: string[];
    },
  ) {
    setEnviando(true);
    setError(null);
    try {
      await actualizarJornada(token, jornadaId, datos);
      await actualizar();
      setEditandoId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al editar jornada");
    } finally {
      setEnviando(false);
    }
  }

  async function manejarCancelar() {
    if (!idSeleccion) return;
    const n = grupoActivo.length;
    const confirmado = await confirmarEliminacionSimple({
      titulo: "Cancelar jornada",
      texto:
        n > 1
          ? `¿Cancelar las ${n} jornadas del grupo? Todas quedarán marcadas como CANCELADA.`
          : "¿Cancelar esta jornada? Quedará marcada como CANCELADA.",
      textoConfirmar: "Sí, cancelar",
    });
    if (!confirmado) return;
    setError(null);
    try {
      await cancelarJornada(token, idSeleccion);
      await actualizar();
      setEditandoId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cancelar");
    }
  }

  async function finalizarEliminacion() {
    if (!idSeleccion) return;
    await actualizar();
    setJornadaSeleccionadaId(null);
    setEditandoId(null);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "jornadas");
    params.delete("jornadaId");
    router.replace(`/proyectos/${proyectoId}?${params.toString()}`, {
      scroll: false,
    });
  }

  async function manejarEliminar() {
    if (!idSeleccion) return;
    const n = grupoActivo.length;
    const confirmado = await confirmarEliminacionSimple({
      titulo: "Eliminar jornada",
      texto:
        n > 1
          ? `¿Eliminar permanentemente las ${n} jornadas del grupo? Esta acción no se puede deshacer.`
          : "¿Eliminar permanentemente esta jornada? Esta acción no se puede deshacer.",
    });
    if (!confirmado) return;

    setError(null);
    try {
      await eliminarJornada(token, idSeleccion);
      await finalizarEliminacion();
      return;
    } catch (err) {
      if (!(err instanceof ErrorApi) || err.statusCode !== 400) {
        setError(err instanceof Error ? err.message : "Error al eliminar");
        return;
      }

      const forzar = await confirmarEliminacionForzada({
        titulo: "No se puede eliminar",
        mensajeBloqueo: err.message,
      });
      if (!forzar) return;

      try {
        await eliminarJornada(token, idSeleccion, true);
        await finalizarEliminacion();
      } catch (err2) {
        const mensaje =
          err2 instanceof Error ? err2.message : "Error al eliminar";
        await mostrarErrorApi(mensaje);
      }
    }
  }

  function seleccionarJornada(id: string) {
    setJornadaSeleccionadaId(id);
    setEditandoId(null);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "jornadas");
    params.set("jornadaId", id);
    router.replace(`/proyectos/${proyectoId}?${params.toString()}`, {
      scroll: false,
    });
  }

  return (
    <div className="space-y-4">
      {error ? <Alerta mensaje={error} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-zinc-600">
          Registra visitas de campo contra una meta del plan. Configura primero
          subactividades, procesos y metas en la pestaña{" "}
          <strong>Plan del proyecto</strong>.
        </p>
        {puedeGestionar ? (
          <button
            type="button"
            onClick={() => {
              setMostrarFormulario((v) => !v);
              setEditandoId(null);
            }}
            className="rounded-xl bg-ruralia-teal px-4 py-2 text-sm font-semibold text-white hover:bg-ruralia-teal-hover"
          >
            {mostrarFormulario ? "Ver jornadas" : "+ Nueva jornada"}
          </button>
        ) : null}
      </div>

      {mostrarFormulario && puedeGestionar ? (
        <section className="rounded-2xl border border-ruralia-teal-border bg-ruralia-teal-soft/30 p-6">
          <h3 className="mb-4 font-semibold text-zinc-900">Nueva jornada</h3>
          <FormularioJornada
            proyectoId={proyecto.id}
            esAgricola={proyecto.tipo === "AGRICOLA"}
            municipios={proyecto.municipios ?? []}
            veredas={proyecto.veredas ?? []}
            geocercas={geocercas}
            actividadesPlan={plan?.actividades ?? []}
            agentes={agentes}
            buscarBeneficiarios={buscarBeneficiarios}
            hayBeneficiarios={hayBeneficiarios}
            asociaciones={opcionesAsociaciones}
            fechaInicioProyecto={proyecto.fechaInicio}
            fechaFinProyecto={proyecto.fechaFin}
            enviando={enviando}
            onSubmit={manejarCrearJornada}
          />
        </section>
      ) : (
        <>
          {totalJornadasProyecto > 0 ? (
            <BarraFiltrosJornadas
              filtros={filtros}
              onCambiar={cambiarFiltros}
              plan={plan}
              proyecto={proyecto}
              resumen={lista.resumen}
              total={lista.total}
              totalProyecto={totalJornadasProyecto}
              cargando={lista.cargando}
              puedeDescargar={puedeDescargar}
              descargando={zip.activo}
              onDescargar={() => void descargarFiltradas()}
            />
          ) : null}
          {lista.error ? <Alerta mensaje={lista.error} /> : null}
          <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
            <aside className="self-start rounded-2xl border border-ruralia-teal-border bg-white p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-semibold text-zinc-900">Jornadas</h3>
                {!lista.cargando && lista.total > 0 ? (
                  <span className="text-xs text-zinc-500">
                    {jornadas.length} de {lista.total}
                  </span>
                ) : null}
              </div>
              {lista.cargando ? (
                <div className="space-y-2" aria-busy="true">
                  {Array.from({ length: 4 }, (_, i) => (
                    <div
                      key={i}
                      className="h-10 animate-pulse rounded-xl bg-zinc-100"
                    />
                  ))}
                </div>
              ) : !jornadas.length ? (
                <div className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-600">
                  {totalJornadasProyecto === 0
                    ? "El proyecto todavía no tiene jornadas."
                    : "Ninguna jornada coincide con los filtros."}
                  {totalJornadasProyecto > 0 &&
                  (filtros.desde || filtros.hasta) ? (
                    <button
                      type="button"
                      onClick={() =>
                        cambiarFiltros({ ...filtros, desde: "", hasta: "" })
                      }
                      className="mt-2 block font-semibold text-ruralia-teal-text hover:underline"
                    >
                      Buscar en todo el periodo
                    </button>
                  ) : null}
                  {hayFiltrosActivos(filtros) ? (
                    <button
                      type="button"
                      onClick={() => cambiarFiltros(filtrosPorDefecto())}
                      className="mt-2 block font-semibold text-ruralia-teal-text hover:underline"
                    >
                      Restablecer filtros
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  <ArbolJornadas
                    jornadas={jornadas}
                    jornadaSeleccionadaId={idSeleccion}
                    onSeleccionarJornada={seleccionarJornada}
                  />
                  <div
                    ref={centinelaRef}
                    className="mt-3 flex justify-center border-t border-zinc-100 pt-3"
                  >
                    {lista.cargandoMas ? (
                      <span className="inline-flex items-center gap-2 text-sm font-medium text-ruralia-teal-text">
                        <Loader2 className="h-4 w-4 animate-spin text-ruralia-teal" />
                        Cargando más jornadas...
                      </span>
                    ) : lista.hayMas ? (
                      <button
                        type="button"
                        onClick={() => void lista.cargarMas()}
                        className="rounded-xl border border-ruralia-teal-border bg-white px-3 py-2 text-sm font-semibold text-ruralia-teal-text transition hover:bg-ruralia-teal-soft"
                      >
                        Cargar más ({jornadas.length} de {lista.total})
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-500">
                        {lista.total === 1
                          ? "Esta es la única jornada"
                          : `Son todas: ${lista.total} jornadas`}
                      </span>
                    )}
                  </div>
                </>
              )}
            </aside>

            <section className="rounded-2xl border border-ruralia-teal-border bg-white p-6">
              {!jornadaSeleccionada ? (
                <p className="text-zinc-500">
                  Selecciona una jornada del árbol o crea una nueva.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-xl font-semibold text-zinc-900">
                        {jornadaSeleccionada.nombre?.trim()
                          ? jornadaSeleccionada.nombre
                          : `Jornada del ${formatearFechaJornada(
                              jornadaSeleccionada.fecha,
                              "larga",
                            )}`}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <SituacionJornadaPill jornada={jornadaSeleccionada} />
                        {jornadaSeleccionada.requiereRevision !== false ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Requiere revisión
                          </span>
                        ) : (
                          <span className="rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-[11px] font-semibold text-ruralia-teal-text">
                            Sin revisión
                          </span>
                        )}
                        {jornadaSeleccionada.tipo === "GRUPAL" ? (
                          <span className="rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-[11px] font-semibold text-ruralia-teal-text">
                            Grupal · asistencia
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {puedeGestionar ? (
                      <div className="flex flex-wrap gap-2">
                        {editandoId !== jornadaSeleccionada.id &&
                        jornadaSeleccionada.estadoFuncional !== "EN_REVISION" &&
                        jornadaSeleccionada.estadoFuncional !== "APROBADO" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setEditandoId(jornadaSeleccionada.id)
                            }
                            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
                          >
                            Editar
                          </button>
                        ) : null}
                        {jornadaSeleccionada.estadoFuncional ===
                          "EN_REVISION" ||
                        jornadaSeleccionada.estadoFuncional === "APROBADO" ? (
                          <span className="self-center text-xs text-zinc-500">
                            {jornadaSeleccionada.estadoFuncional === "APROBADO"
                              ? "Completada: sin edición"
                              : "En revisión: sin edición"}
                          </span>
                        ) : null}
                        {jornadaSeleccionada.estado !== "CANCELADA" ? (
                          <button
                            type="button"
                            onClick={() => void manejarCancelar()}
                            className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-600 hover:text-white"
                          >
                            Cancelar jornada
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void manejarEliminar()}
                          className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-red-700"
                        >
                          Eliminar
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <dl className="mt-5 grid gap-x-6 gap-y-4 rounded-xl border border-ruralia-teal-border bg-ruralia-teal-soft/30 p-4 sm:grid-cols-2 xl:grid-cols-3">
                    <DatoJornada icono={Calendar} etiqueta="Fecha">
                      <span className="first-letter:uppercase">
                        {formatearFechaJornada(
                          jornadaSeleccionada.fecha,
                          "larga",
                        )}
                      </span>
                      {jornadaSeleccionada.fechaOriginal ? (
                        <span
                          className="mt-0.5 block text-xs font-normal text-amber-800"
                          title={
                            jornadaSeleccionada.motivoCambioFecha
                              ? `Motivo: ${jornadaSeleccionada.motivoCambioFecha}`
                              : undefined
                          }
                        >
                          Movida desde el{" "}
                          {formatearFechaJornada(
                            jornadaSeleccionada.fechaOriginal,
                          )}
                          {jornadaSeleccionada.fechaCambiadaPorNombre
                            ? ` por ${jornadaSeleccionada.fechaCambiadaPorNombre}`
                            : ""}
                        </span>
                      ) : null}
                      {puede("jornadas.cambiar_fecha") &&
                      jornadaSeleccionada.estado !== "CANCELADA" ? (
                        <button
                          type="button"
                          onClick={() => setCambiandoFecha(true)}
                          className="mt-1 inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft"
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Cambiar fecha
                        </button>
                      ) : null}
                    </DatoJornada>
                    <DatoJornada
                      icono={MapPin}
                      etiqueta={
                        jornadaSeleccionada.geocerca
                          ? "Geocerca"
                          : jornadaSeleccionada.vereda
                            ? "Vereda"
                            : "Municipio"
                      }
                    >
                      {nombreLugarJornada(jornadaSeleccionada)}
                    </DatoJornada>
                    <DatoJornada icono={UserRound} etiqueta="Agente de campo">
                      {jornadaSeleccionada.tecnicoResponsable?.nombre ??
                        "Sin asignar"}
                    </DatoJornada>
                    {jornadaSeleccionada.beneficiarios?.length ? (
                      <DatoJornada
                        icono={Users}
                        etiqueta={
                          jornadaSeleccionada.beneficiarios.length > 1
                            ? "Beneficiarios"
                            : "Beneficiario"
                        }
                      >
                        {jornadaSeleccionada.beneficiarios
                          .map((b) => b.nombre)
                          .join(", ")}
                      </DatoJornada>
                    ) : null}
                    {jornadaSeleccionada.asociaciones?.length ? (
                      <DatoJornada
                        icono={Building2}
                        etiqueta={etiquetaAsignacionOrganizacion(
                          jornadaSeleccionada.asociaciones,
                        )}
                      >
                        {jornadaSeleccionada.asociaciones
                          .map((a) => etiquetaOrganizacion(a))
                          .join(", ")}
                      </DatoJornada>
                    ) : null}
                    {jornadaSeleccionada.plantillaFormulario?.nombre ? (
                      <DatoJornada icono={FileText} etiqueta="Formulario">
                        {jornadaSeleccionada.plantillaFormulario.nombre}
                      </DatoJornada>
                    ) : null}
                  </dl>

                  {grupoActivo.length > 1 ? (
                    <GrupoJornadas
                      key={
                        jornadaSeleccionada.grupoJornadaId ??
                        jornadaSeleccionada.id
                      }
                      miembros={grupoActivo}
                      seleccionadaId={jornadaSeleccionada.id}
                      onSeleccionar={seleccionarJornada}
                    />
                  ) : null}

                  {editandoId === jornadaSeleccionada.id &&
                  puedeGestionar &&
                  jornadaSeleccionada.estadoFuncional !== "EN_REVISION" &&
                  jornadaSeleccionada.estadoFuncional !== "APROBADO" ? (
                    <FormularioEditarJornada
                      key={jornadaSeleccionada.id}
                      jornada={jornadaSeleccionada}
                      municipios={proyecto.municipios ?? []}
                      veredas={proyecto.veredas ?? []}
                      geocercas={geocercas}
                      actividadesPlan={plan?.actividades ?? []}
                      buscarBeneficiarios={buscarBeneficiarios}
                      hayBeneficiarios={hayBeneficiarios}
                      asociaciones={opcionesAsociaciones}
                      fechaInicioProyecto={proyecto.fechaInicio}
                      fechaFinProyecto={proyecto.fechaFin}
                      enviando={enviando}
                      tamanoGrupo={grupoActivo.length}
                      onSubmit={(datos) =>
                        manejarEditarJornada(jornadaSeleccionada.id, datos)
                      }
                      onCancelar={() => setEditandoId(null)}
                    />
                  ) : (
                    <>
                      {jornadaSeleccionada.observaciones ? (
                        <p className="mt-4 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600">
                          {jornadaSeleccionada.observaciones}
                        </p>
                      ) : null}

                      {jornadaSeleccionada.meta ? (
                        <div className="mt-4">
                          <h4 className="mb-2 text-sm font-semibold text-zinc-800">
                            Meta del plan
                          </h4>
                          <div className="rounded-xl border border-zinc-100 px-4 py-3 text-sm">
                            {jornadaSeleccionada.meta.actividadNombre ? (
                              <p className="text-xs text-zinc-400">
                                {jornadaSeleccionada.meta.actividadNombre}
                                {jornadaSeleccionada.meta.subactividadNombre
                                  ? ` › ${jornadaSeleccionada.meta.subactividadNombre}`
                                  : ""}
                                {jornadaSeleccionada.meta.procesoNombre
                                  ? ` › ${jornadaSeleccionada.meta.procesoNombre}`
                                  : ""}
                              </p>
                            ) : null}
                            <p className="font-medium text-zinc-900">
                              {jornadaSeleccionada.meta.nombre}
                              <span className="ml-2 text-xs font-normal text-zinc-500">
                                ({jornadaSeleccionada.meta.unidadMedida})
                              </span>
                            </p>
                            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-zinc-100 pt-3">
                              <div>
                                <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                                  Unidades en esta jornada
                                </p>
                                <p className="mt-0.5 text-base font-semibold text-ruralia-teal-text">
                                  {jornadaSeleccionada.cantidadEjecutada != null
                                    ? `${Number(jornadaSeleccionada.cantidadEjecutada)} ${jornadaSeleccionada.meta.unidadMedida}`
                                    : "Sin registrar"}
                                </p>
                              </div>
                              {ejecutadoMeta != null &&
                              jornadaSeleccionada.meta.cantidadTotal != null ? (
                                <div>
                                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                                    Acumulado del plan
                                  </p>
                                  <p className="mt-0.5 text-sm font-medium text-zinc-700">
                                    {ejecutadoMeta} /{" "}
                                    {Number(
                                      jornadaSeleccionada.meta.cantidadTotal,
                                    )}{" "}
                                    {jornadaSeleccionada.meta.unidadMedida}
                                  </p>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      ) : jornadaSeleccionada.actividades?.length ? (
                        <div className="mt-4">
                          <h4 className="mb-2 text-sm font-semibold text-zinc-800">
                            Actividades (legacy)
                          </h4>
                          <ul className="space-y-2">
                            {jornadaSeleccionada.actividades.map((ja) => (
                              <li
                                key={ja.id}
                                className="flex items-center justify-between rounded-xl border border-zinc-100 px-4 py-3 text-sm"
                              >
                                <div>
                                  <p className="font-medium text-zinc-900">
                                    {ja.actividad.nombre}
                                  </p>
                                  {ja.subactividad ? (
                                    <p className="text-xs text-zinc-500">
                                      Subactividad: {ja.subactividad.nombre}
                                    </p>
                                  ) : null}
                                </div>
                                <span className="rounded-full bg-ruralia-teal-soft px-2 py-0.5 text-xs text-ruralia-teal-text">
                                  {ja.estadoEjecucion}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                          <p className="text-sm font-medium text-amber-900">
                            Esta jornada no tiene meta vinculada
                          </p>
                          <p className="mt-1 text-xs text-amber-800">
                            Sin meta no se pueden mostrar formularios en el
                            celular. Usa <strong>Editar</strong> para vincular
                            la meta del plan.
                          </p>
                        </div>
                      )}

                      {verDatosFicha ? (
                        <div
                          role="tablist"
                          aria-label="Detalle del formulario"
                          className="mt-6 inline-flex rounded-xl border border-ruralia-teal-border bg-ruralia-teal-soft/40 p-1"
                        >
                          {(
                            [
                              ["respuestas", "Respuestas", ClipboardList],
                              ["ficha", "Datos de la ficha", Link2],
                            ] as const
                          ).map(([valor, etiqueta, Icono]) => {
                            const activa = pestanaDetalle === valor;
                            return (
                              <button
                                key={valor}
                                type="button"
                                role="tab"
                                aria-selected={activa}
                                onClick={() => setPestanaDetalle(valor)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                                  activa
                                    ? "bg-white text-ruralia-teal-text shadow-sm"
                                    : "text-zinc-600 hover:text-ruralia-teal-text"
                                }`}
                              >
                                <Icono className="h-4 w-4" />
                                {etiqueta}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}

                      {verDatosFicha && pestanaDetalle === "ficha" ? (
                        <div className="mt-4">
                          <AutocompletadoJornadaVista
                            key={jornadaSeleccionada.id}
                            token={token}
                            jornada={jornadaSeleccionada}
                          />
                        </div>
                      ) : jornadaSeleccionada.tipo === "GRUPAL" ? (
                        <ControlAsistenciaJornada
                          token={token}
                          jornada={jornadaSeleccionada}
                          puedeEditar={puedeGestionar}
                          onCambio={() => void actualizar()}
                        />
                      ) : (
                        <ResultadosJornada
                          token={token}
                          jornada={jornadaSeleccionada}
                        />
                      )}

                      <EvidenciasJornada
                        token={token}
                        jornadaId={jornadaSeleccionada.id}
                      />
                    </>
                  )}
                </>
              )}
            </section>
          </div>
        </>
      )}
      {cambiandoFecha && jornadaSeleccionada ? (
        <ModalCambiarFecha
          key={jornadaSeleccionada.id}
          abierto
          onCerrar={() => setCambiandoFecha(false)}
          token={token}
          jornada={jornadaSeleccionada}
          fechaInicioProyecto={proyecto.fechaInicio}
          fechaFinProyecto={proyecto.fechaFin}
          onCambiada={async () => {
            // Puede quedar fuera del periodo filtrado: sigue abierta en el
            // detalle aunque ya no esté en la lista.
            setJornadaFueraDeLista(null);
            await actualizar();
          }}
        />
      ) : null}
      <ProgresoDescargaZip
        activo={zip.activo}
        progreso={zip.progreso}
        inicio={zip.inicio}
        onCancelar={zip.cancelar}
      />
    </div>
  );
}
