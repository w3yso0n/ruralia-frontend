"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileImage,
  FolderDown,
  Info,
} from "lucide-react";
import { Alerta, Spinner } from "@/components/ui/modal";
import {
  guardarDatosConvenio,
  guardarDatosMesConvenio,
  obtenerInformeConvenio,
  obtenerInformeMensual,
} from "@/lib/api";
import { confirmarEliminacionSimple } from "@/lib/swal";
import type { InformeConvenio, InformeMensual } from "@/lib/types";
import { FormularioConvenio } from "./informe/formulario-convenio";
import { FormularioMes } from "./informe/formulario-mes";
import {
  resumirDesembolsos,
  TablaEstadoEjecucion,
  TablaFinanciera,
  TablaInformacion,
  TablaLocalizacion,
  TablaObligaciones,
  TablaPolizas,
  TablaPresupuesto,
} from "./informe/tablas-convenio";

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

type Fila = InformeMensual["filas"][number];

function numero(valor: number): string {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(
    valor,
  );
}

/** Como en el informe: entero, y 0% cuando no había nada programado ni hecho. */
function porcentaje(parte: number, total: number): string {
  if (total <= 0) return parte > 0 ? "—" : "0%";
  const pct = (parte / total) * 100;
  // 99,5 no se redondea a 100: diría que ya se cumplió.
  return pct > 99 && pct < 100
    ? `${numero(Math.floor(pct * 10) / 10)}%`
    : `${Math.round(pct)}%`;
}

function slug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

/** Captura un nodo como PNG (2x para que se vea nítido al pegarlo en Word). */
async function nodoAPng(nodo: HTMLElement): Promise<Blob> {
  const { toBlob } = await import("html-to-image");
  const blob = await toBlob(nodo, {
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    cacheBust: true,
  });
  if (!blob) throw new Error("No se pudo generar la imagen");
  return blob;
}

function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/** "1.1.1.6 - ... en cultivos de ñame" -> "1.1.1.6-name". */
function nombreArchivo(grupo: GrupoSubactividad): string {
  const corto = grupo.texto.split(/cultivos? de /i).pop() ?? grupo.texto;
  return [grupo.codigo, slug(corto)].filter(Boolean).join("-");
}

/** Filas de laboratorio, insumos, etc., que no salen de jornadas. */
function filasManuales(c: InformeConvenio | null): Fila[] {
  if (!c) return [];
  const delMes = new Map(c.datosMes.filas.map((f) => [f.id, f]));
  return c.datos.filas.map((f) => {
    const v = delMes.get(f.id);
    const ejecutadoMes = v?.ejecutado ?? 0;
    return {
      actividad: "",
      subactividad: f.subactividad,
      proceso: "",
      meta: f.nombre,
      unidad: "",
      metaTotal: f.total ?? 0,
      planMes: v?.programado ?? null,
      ejecutadoMes,
      ejecutadoAcumulado:
        (f.anterior ?? 0) + (c.ejecutadoPrevio[f.id] ?? 0) + ejecutadoMes,
    };
  });
}

interface TablaInforme {
  id: string;
  titulo: string;
  nombre: string;
  contenido: ReactNode;
}

/** Cabe en una hoja; con más filas la imagen quedaría ilegible en Word. */
const OBLIGACIONES_POR_IMAGEN = 5;

/** Todas las tablas del informe, en su mismo orden. Sin datos, no salen. */
function armarTablas(
  grupos: GrupoSubactividad[],
  c: InformeConvenio | null,
): TablaInforme[] {
  const tablas: TablaInforme[] = [];
  const agregar = (
    id: string,
    titulo: string,
    nombre: string,
    contenido: ReactNode,
  ) => tablas.push({ id, titulo, nombre, contenido });

  const d = c?.datos;
  if (d?.general.numero.trim()) {
    agregar(
      "informacion",
      "Información del convenio",
      "informacion-convenio",
      <TablaInformacion g={d.general} />,
    );
    agregar(
      "presupuesto",
      "Información del convenio: presupuesto y valores",
      "presupuesto-convenio",
      <TablaPresupuesto g={d.general} />,
    );
  }
  for (const tipo of ["RESPONSABILIDAD", "CUMPLIMIENTO"] as const) {
    const polizas = d?.polizas.filter((p) => p.tipo === tipo) ?? [];
    if (!polizas.length) continue;
    const texto =
      tipo === "RESPONSABILIDAD"
        ? "responsabilidad extracontractual"
        : "cumplimiento contractual";
    agregar(
      `polizas-${tipo}`,
      `Pólizas de ${texto}`,
      `polizas-${slug(texto)}`,
      <TablaPolizas tipo={tipo} polizas={polizas} />,
    );
  }
  if (d?.municipios.length) {
    agregar(
      "localizacion",
      "Localización específica",
      "localizacion-especifica",
      <TablaLocalizacion municipios={d.municipios} />,
    );
  }

  for (const grupo of grupos.filter((g) => g.conMovimiento)) {
    agregar(
      `avance-${grupo.nombre}`,
      grupo.nombre,
      nombreArchivo(grupo),
      <TablaSubactividad grupo={grupo} />,
    );
  }

  // Lo del mes solo sale confirmado: sin guardar es copia del mes anterior.
  if (!c?.mesGuardado || !d) return tablas;
  const resumen = resumirDesembolsos(
    d.desembolsos,
    c.datosMes.desembolsosPagados,
  );
  if (c.datosMes.avanceFisico != null || d.desembolsos.length) {
    agregar(
      "estado",
      "Estado de ejecución",
      "estado-de-ejecucion",
      <TablaEstadoEjecucion
        fisico={c.datosMes.avanceFisico}
        financiero={d.desembolsos.length ? resumen.avance : null}
      />,
    );
  }
  const partes = Math.ceil(d.obligaciones.length / OBLIGACIONES_POR_IMAGEN);
  for (let i = 0; i < partes; i++) {
    const desde = i * OBLIGACIONES_POR_IMAGEN;
    agregar(
      `obligaciones-${i}`,
      `Avance de las obligaciones${partes > 1 ? ` (${i + 1} de ${partes})` : ""}`,
      `obligaciones${partes > 1 ? `-${i + 1}` : ""}`,
      <TablaObligaciones
        obligaciones={d.obligaciones.slice(
          desde,
          desde + OBLIGACIONES_POR_IMAGEN,
        )}
        desde={desde + 1}
        mes={c.datosMes.obligaciones}
      />,
    );
  }
  if (d.desembolsos.length) {
    agregar(
      "financiero",
      "Resumen financiero",
      "resumen-financiero",
      <TablaFinanciera g={d.general} resumen={resumen} />,
    );
  }
  return tablas;
}

type Vista = "tablas" | "convenio" | "mes";

interface GrupoSubactividad {
  nombre: string;
  /** Numeral del convenio ("1.1.1.6"), si el nombre lo trae. */
  codigo: string | null;
  /** Nombre sin el numeral. */
  texto: string;
  filas: Fila[];
  conMovimiento: boolean;
}

/** Una tabla por subactividad, en el orden de los numerales del convenio. */
function agruparPorSubactividad(filas: Fila[]): GrupoSubactividad[] {
  const grupos = new Map<string, GrupoSubactividad>();
  for (const f of filas) {
    const nombre = f.subactividad.replace(/\s+/g, " ").trim();
    let grupo = grupos.get(nombre);
    if (!grupo) {
      const partes = /^(\d+(?:\.\d+)+)\.?\s*[-–]?\s*(.+)$/.exec(nombre);
      grupo = {
        nombre,
        codigo: partes?.[1] ?? null,
        texto: partes?.[2] ?? nombre,
        filas: [],
        conMovimiento: false,
      };
      grupos.set(nombre, grupo);
    }
    grupo.filas.push(f);
    if ((f.planMes ?? 0) > 0 || f.ejecutadoMes > 0) grupo.conMovimiento = true;
  }
  return [...grupos.values()].sort((a, b) => {
    if (a.codigo && b.codigo) {
      return a.codigo.localeCompare(b.codigo, "es", { numeric: true });
    }
    if (a.codigo) return -1;
    return b.codigo ? 1 : 0;
  });
}

/**
 * Las visitas se nombran como en el informe ("Visitas Técnicas para ...");
 * las demás metas (insumos, material vegetal) con su propio nombre.
 */
function etiquetaFila(fila: Fila, grupo: GrupoSubactividad): string {
  const esVisita = (f: Fila) => /^visita/i.test(f.unidad.trim());
  if (!esVisita(fila)) return fila.meta;
  const base = `Visitas Técnicas para ${grupo.texto}`;
  return grupo.filas.filter(esVisita).length > 1
    ? `${base} (${fila.meta})`
    : base;
}

/**
 * Pestaña Informe: las tablas del informe mensual del convenio, listas para
 * descargar como imagen (o todas en ZIP) y pegar en Word, y la captura de los
 * datos que no salen de las jornadas ni del Plan.
 */
export function PanelInforme({
  token,
  proyectoId,
  puedeGestionar,
}: {
  token: string;
  proyectoId: string;
  puedeGestionar: boolean;
}) {
  const hoy = new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const [datos, setDatos] = useState<InformeMensual | null>(null);
  const [convenio, setConvenio] = useState<InformeConvenio | null>(null);
  const [vista, setVista] = useState<Vista>("tablas");
  const [mesSucio, setMesSucio] = useState(false);
  const [convenioSucio, setConvenioSucio] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [descargando, setDescargando] = useState<string | null>(null);
  const lienzos = useRef<Record<string, HTMLDivElement | null>>({});

  const esMesActual = anio === hoy.getFullYear() && mes === hoy.getMonth() + 1;

  useEffect(() => {
    let cancelado = false;
    async function cargar() {
      setCargando(true);
      setError(null);
      try {
        const [r, c] = await Promise.all([
          obtenerInformeMensual(token, proyectoId, anio, mes),
          // Solo lo consulta quien ve el proyecto completo: para el resto se
          // muestran las tablas de avance, pero sin ocultarle la falla a quien
          // sí captura, porque guardar encima borraría lo que no cargó.
          obtenerInformeConvenio(token, proyectoId, anio, mes).catch(
            (err: unknown) => {
              if (puedeGestionar) throw err;
              return null;
            },
          ),
        ]);
        if (!cancelado) {
          setDatos(r);
          setConvenio(c);
        }
      } catch (err) {
        if (!cancelado) {
          setError(
            err instanceof Error ? err.message : "No se pudo cargar el informe",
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
  }, [token, proyectoId, anio, mes, puedeGestionar, recarga]);

  async function guardar(accion: () => Promise<void>): Promise<boolean> {
    setError(null);
    try {
      await accion();
      setRecarga((n) => n + 1);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron guardar los datos",
      );
      return false;
    }
  }

  async function moverMes(delta: -1 | 1) {
    if (mesSucio) {
      const salir = await confirmarEliminacionSimple({
        titulo: "Cambios sin guardar",
        texto: `Si cambias de mes se pierde lo que escribiste en ${periodo.toLowerCase()}.`,
        textoConfirmar: "Sí, cambiar de mes",
      });
      if (!salir) return;
      setMesSucio(false);
    }
    const f = new Date(anio, mes - 1 + delta, 1);
    setAnio(f.getFullYear());
    setMes(f.getMonth() + 1);
  }

  const periodo = `${MESES[mes - 1]} ${anio}`;
  const sufijo = `${MESES[mes - 1].toLowerCase()}-${anio}`;

  const grupos = useMemo(
    () =>
      agruparPorSubactividad([
        ...(datos?.filas ?? []),
        ...filasManuales(convenio),
      ]),
    [datos, convenio],
  );
  const nombresSubactividades = grupos.map((g) => g.nombre);
  // Si un mes no cargó, no se muestra el anterior con el título nuevo.
  const datosAlDia = datos?.anio === anio && datos.mes === mes;
  const convenioAlDia = convenio?.anio === anio && convenio.mes === mes;
  const sinMovimiento = grupos.filter((g) => !g.conMovimiento);
  const tablas = armarTablas(grupos, convenio).map((t, i) => ({
    ...t,
    archivo: `${String(i + 1).padStart(2, "0")}-${t.nombre}-${sufijo}.png`,
  }));

  async function descargarUna(id: string, archivo: string) {
    const nodo = lienzos.current[id];
    if (!nodo) return;
    setDescargando(id);
    setError(null);
    try {
      descargarBlob(await nodoAPng(nodo), archivo);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo generar la imagen",
      );
    } finally {
      setDescargando(null);
    }
  }

  async function descargarTodas() {
    if (!datos) return;
    setDescargando("todas");
    setError(null);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const carpeta = zip.folder(`informe-${sufijo}`)!;
      for (const t of tablas) {
        const nodo = lienzos.current[t.id];
        if (nodo) carpeta.file(t.archivo, await nodoAPng(nodo));
      }
      const blob = await zip.generateAsync({ type: "blob" });
      descargarBlob(
        blob,
        `informe-${slug(datos.proyecto.nombre)}-${anio}-${String(mes).padStart(2, "0")}.zip`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron generar las imágenes",
      );
    } finally {
      setDescargando(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-zinc-900">Informe mensual</h3>
            <p className="text-xs text-zinc-500">
              Las tablas del informe del convenio, en su mismo orden.
              Descárgalas una por una como imagen o todas en un ZIP.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() => void moverMes(-1)}
                disabled={cargando}
                aria-label="Mes anterior"
                className="rounded-l-xl px-2.5 py-2.5 text-zinc-500 transition hover:bg-ruralia-teal-soft hover:text-ruralia-teal-text"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[140px] px-2 text-center text-sm font-semibold text-zinc-900">
                {periodo}
              </span>
              <button
                type="button"
                onClick={() => void moverMes(1)}
                disabled={esMesActual || cargando}
                aria-label="Mes siguiente"
                className="rounded-r-xl px-2.5 py-2.5 text-zinc-500 transition hover:bg-ruralia-teal-soft hover:text-ruralia-teal-text disabled:cursor-not-allowed disabled:text-zinc-300 disabled:hover:bg-transparent"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => void descargarTodas()}
              disabled={
                vista !== "tablas" ||
                !datosAlDia ||
                !tablas.length ||
                cargando ||
                descargando !== null
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-ruralia-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-ruralia-teal-hover disabled:opacity-50"
            >
              <FolderDown className="h-4 w-4" />
              {descargando === "todas"
                ? "Generando..."
                : "Descargar todas (ZIP)"}
            </button>
          </div>
        </div>
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-ruralia-teal-soft/50 px-3 py-2 text-xs text-ruralia-teal-text">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Lo ejecutado cuenta solo jornadas aprobadas. El acumulado anterior y
          el total del convenio se llenan en el Plan, en cada meta, en
          &ldquo;Datos para el informe&rdquo;.
        </p>
        {puedeGestionar ? (
          <div className="mt-4 flex flex-wrap gap-5 border-b border-zinc-100">
            {(
              [
                ["tablas", "Tablas", false],
                ["mes", "Datos del mes", mesSucio],
                ["convenio", "Datos del convenio", convenioSucio],
              ] as const
            ).map(([id, texto, sucio]) => (
              <button
                key={id}
                type="button"
                onClick={() => setVista(id)}
                className={`-mb-px border-b-2 pb-2 text-sm font-semibold ${
                  vista === id
                    ? "border-ruralia-teal text-ruralia-teal-text"
                    : "border-transparent text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {texto}
                {sucio ? (
                  <span className="ml-1.5 text-xs font-medium text-amber-800">
                    sin guardar
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {error ? <Alerta mensaje={error} /> : null}

      {/* Ocultos y no desmontados: cambiar de vista no pierde lo escrito. */}
      {puedeGestionar && convenio ? (
        <>
          <div className={vista === "convenio" ? "" : "hidden"}>
            <FormularioConvenio
              inicial={convenio.datos}
              subactividades={nombresSubactividades}
              onSucio={setConvenioSucio}
              onGuardar={(d) =>
                guardar(() => guardarDatosConvenio(token, proyectoId, d))
              }
            />
          </div>
          <div className={vista === "mes" && convenioAlDia ? "" : "hidden"}>
            <FormularioMes
              key={`${convenio.anio}-${convenio.mes}`}
              informe={convenio}
              periodo={`${MESES[convenio.mes - 1]} ${convenio.anio}`}
              onSucio={setMesSucio}
              onGuardar={(d) =>
                guardar(() =>
                  guardarDatosMesConvenio(
                    token,
                    proyectoId,
                    convenio.anio,
                    convenio.mes,
                    d,
                  ),
                )
              }
            />
          </div>
        </>
      ) : null}

      {vista === "tablas" &&
      !cargando &&
      puedeGestionar &&
      convenio &&
      !convenio.mesGuardado ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Faltan el estado de ejecución, las obligaciones y el resumen
          financiero: salen al guardar &ldquo;Datos del mes&rdquo; de{" "}
          {periodo.toLowerCase()}.
        </p>
      ) : null}

      {vista !== "tablas" ? (
        cargando && !convenioAlDia ? (
          <Spinner />
        ) : null
      ) : cargando ? (
        <Spinner />
      ) : !datosAlDia ? null : !tablas.length ? (
        <p className="rounded-2xl border border-dashed border-ruralia-teal-border bg-white px-4 py-8 text-center text-sm text-zinc-500">
          Ninguna subactividad tiene cantidad programada ni jornadas aprobadas
          en {periodo.toLowerCase()} y no hay datos del convenio. Lo programado
          se define en el Plan, en el desglose mensual de cada meta.
        </p>
      ) : (
        tablas.map((t) => (
          <section
            key={t.id}
            className="rounded-2xl border border-ruralia-teal-border bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-3">
              <span className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                <FileImage className="h-4 w-4 shrink-0 text-ruralia-teal" />
                {t.titulo}
              </span>
              <button
                type="button"
                onClick={() => void descargarUna(t.id, t.archivo)}
                disabled={descargando !== null}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {descargando === t.id ? "Generando..." : "Descargar imagen"}
              </button>
            </div>
            <div className="overflow-x-auto p-4">
              {/* Lienzo: lo que queda en la imagen. Ancho fijo para que todas salgan iguales. */}
              <div
                ref={(n) => {
                  lienzos.current[t.id] = n;
                }}
                className="w-[760px] bg-white p-2"
              >
                {t.contenido}
              </div>
            </div>
          </section>
        ))
      )}

      {vista === "tablas" &&
      !cargando &&
      datosAlDia &&
      sinMovimiento.length > 0 ? (
        <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
          <p className="text-sm font-semibold text-zinc-900">
            Sin acciones en {periodo.toLowerCase()}
          </p>
          <p className="text-xs text-zinc-500">
            No tenían nada programado ni aprobado, por eso no llevan tabla.
          </p>
          <ul className="mt-2 space-y-1 text-sm text-zinc-600">
            {sinMovimiento.map((g) => (
              <li key={g.nombre}>{g.nombre}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

const COLUMNAS = [
  "Subactividad",
  "Actividades programadas en el periodo",
  "Actividades ejecutadas en el periodo",
  "% Avance en el periodo",
  "Actividades acumuladas",
  "Actividades totales del proyecto",
  "% Avance acumulado",
];

/** Mismo formato que el informe: blanco, bordes finos y todo centrado. */
function TablaSubactividad({ grupo }: { grupo: GrupoSubactividad }) {
  return (
    <table className="w-full table-fixed border-collapse text-center text-sm text-black">
      <colgroup>
        <col className="w-[28%]" />
        {COLUMNAS.slice(1).map((c) => (
          <col key={c} className="w-[12%]" />
        ))}
      </colgroup>
      <thead>
        <tr>
          {COLUMNAS.map((c) => (
            <th
              key={c}
              className="border border-zinc-500 px-1 py-2 align-middle text-[13px] font-bold leading-snug"
            >
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {grupo.filas.map((f, i) => {
          const valores = [
            numero(f.planMes ?? 0),
            numero(f.ejecutadoMes),
            porcentaje(f.ejecutadoMes, f.planMes ?? 0),
            numero(f.ejecutadoAcumulado),
            numero(f.metaTotal),
            porcentaje(f.ejecutadoAcumulado, f.metaTotal),
          ];
          return (
            <tr key={i}>
              <td className="border border-zinc-500 px-2 py-2.5 align-middle leading-snug">
                {etiquetaFila(f, grupo)}
              </td>
              {valores.map((v, j) => (
                <td
                  key={j}
                  className="border border-zinc-500 px-1 py-2.5 align-middle tabular-nums"
                >
                  {v}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
