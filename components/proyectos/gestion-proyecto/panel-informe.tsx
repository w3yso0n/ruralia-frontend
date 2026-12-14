"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileImage,
  FolderDown,
  Info,
} from "lucide-react";
import { ETIQUETA_SITUACION } from "@/components/proyectos/gestion-proyecto/estado-jornada";
import { Alerta, Spinner } from "@/components/ui/modal";
import { obtenerInformeMensual } from "@/lib/api";
import type { InformeMensual, SituacionJornada } from "@/lib/types";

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

const ORDEN_SITUACIONES: SituacionJornada[] = [
  "APROBADA",
  "EN_REVISION",
  "EN_CORRECCION",
  "EN_CURSO",
  "PLANIFICADA",
];

type Fila = InformeMensual["filas"][number];

function numero(valor: number): string {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(
    valor,
  );
}

function porcentaje(parte: number, total: number): string {
  if (total <= 0) return "—";
  return `${numero(Math.round((parte / total) * 1000) / 10)}%`;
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

/** Primera columna agrupada: la subactividad solo en su primera fila. */
function conGrupo(filas: Fila[]) {
  return filas.map((f, i) => ({
    fila: f,
    primeraDelGrupo: i === 0 || filas[i - 1].subactividad !== f.subactividad,
  }));
}

/**
 * Pestaña Informe: tablas del informe mensual del convenio listas para
 * descargar como imagen (una por una o todas en un ZIP) y pegar en Word.
 */
export function PanelInforme({
  token,
  proyectoId,
}: {
  token: string;
  proyectoId: string;
}) {
  const hoy = new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const [datos, setDatos] = useState<InformeMensual | null>(null);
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
        const r = await obtenerInformeMensual(token, proyectoId, anio, mes);
        if (!cancelado) setDatos(r);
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
  }, [token, proyectoId, anio, mes]);

  function moverMes(delta: -1 | 1) {
    const f = new Date(anio, mes - 1 + delta, 1);
    setAnio(f.getFullYear());
    setMes(f.getMonth() + 1);
  }

  const periodo = `${MESES[mes - 1]} ${anio}`;
  const sufijo = `${MESES[mes - 1].toLowerCase()}-${anio}`;

  const tablas: { id: string; titulo: string; archivo: string }[] = [
    {
      id: "programadas",
      titulo: "Actividades programadas en el periodo",
      archivo: `01-actividades-programadas-${sufijo}.png`,
    },
    {
      id: "ejecutado",
      titulo: "Ejecutado en el periodo",
      archivo: `02-ejecutado-en-el-periodo-${sufijo}.png`,
    },
    {
      id: "avance",
      titulo: "Avance acumulado del convenio",
      archivo: `03-avance-acumulado-${sufijo}.png`,
    },
    {
      id: "jornadas",
      titulo: "Jornadas del periodo por estado",
      archivo: `04-jornadas-por-estado-${sufijo}.png`,
    },
  ];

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

  const filas = datos?.filas ?? [];
  const programadas = filas.filter((f) => f.planMes != null);
  const conMovimiento = filas.filter(
    (f) => f.planMes != null || f.ejecutadoMes > 0,
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-zinc-900">Informe mensual</h3>
            <p className="text-xs text-zinc-500">
              Tablas listas para pegar en el informe del convenio. Descarga cada
              una como imagen o todas juntas en un ZIP.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() => moverMes(-1)}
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
                onClick={() => moverMes(1)}
                disabled={esMesActual}
                aria-label="Mes siguiente"
                className="rounded-r-xl px-2.5 py-2.5 text-zinc-500 transition hover:bg-ruralia-teal-soft hover:text-ruralia-teal-text disabled:cursor-not-allowed disabled:text-zinc-300 disabled:hover:bg-transparent"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => void descargarTodas()}
              disabled={!datos || cargando || descargando !== null}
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
          Lo ejecutado cuenta solo jornadas aprobadas, igual que el avance del
          Plan. Lo programado sale del desglose mensual de cada meta en el Plan.
        </p>
      </section>

      {error ? <Alerta mensaje={error} /> : null}

      {cargando || !datos ? (
        <Spinner />
      ) : (
        tablas.map((t) => (
          <section
            key={t.id}
            className="rounded-2xl border border-ruralia-teal-border bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-3">
              <span className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                <FileImage className="h-4 w-4 text-ruralia-teal" />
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
                className="w-[1000px] bg-white p-6"
              >
                <Encabezado
                  titulo={t.titulo}
                  proyecto={datos.proyecto.nombre}
                  periodo={periodo}
                />
                {t.id === "programadas" ? (
                  <TablaProgramadas filas={programadas} />
                ) : t.id === "ejecutado" ? (
                  <TablaEjecutado filas={conMovimiento} />
                ) : t.id === "avance" ? (
                  <TablaAvance filas={filas} />
                ) : (
                  <TablaJornadas datos={datos.jornadasPorSituacion} />
                )}
              </div>
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function Encabezado({
  titulo,
  proyecto,
  periodo,
}: {
  titulo: string;
  proyecto: string;
  periodo: string;
}) {
  return (
    <div className="mb-4 border-b-2 border-ruralia-teal pb-3">
      <p className="text-lg font-semibold text-zinc-900">{titulo}</p>
      <p className="text-sm text-zinc-600">
        {proyecto} · {periodo}
      </p>
    </div>
  );
}

function Celda({
  children,
  derecha,
  fuerte,
}: {
  children: ReactNode;
  derecha?: boolean;
  fuerte?: boolean;
}) {
  return (
    <td
      className={`border border-zinc-200 px-3 py-2 align-top text-sm ${
        derecha ? "text-right tabular-nums" : ""
      } ${fuerte ? "font-semibold text-zinc-900" : "text-zinc-800"}`}
    >
      {children}
    </td>
  );
}

function Cabecera({
  columnas,
}: {
  columnas: { texto: string; derecha?: boolean }[];
}) {
  return (
    <thead>
      <tr className="bg-ruralia-teal text-white">
        {columnas.map((c) => (
          <th
            key={c.texto}
            className={`border border-ruralia-teal px-3 py-2 text-xs font-semibold ${
              c.derecha ? "text-right" : "text-left"
            }`}
          >
            {c.texto}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function SinDatos({ texto }: { texto: string }) {
  return (
    <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500">
      {texto}
    </p>
  );
}

function TablaProgramadas({ filas }: { filas: Fila[] }) {
  if (!filas.length) {
    return (
      <SinDatos texto="Ninguna meta tiene cantidad programada para este mes. Se programa en el Plan, en el desglose mensual de cada meta." />
    );
  }
  const total = filas.reduce((s, f) => s + (f.planMes ?? 0), 0);
  return (
    <table className="w-full border-collapse">
      <Cabecera
        columnas={[
          { texto: "Subactividad" },
          { texto: "Proceso" },
          { texto: "Meta" },
          { texto: "Unidad" },
          { texto: "Programado en el mes", derecha: true },
        ]}
      />
      <tbody>
        {conGrupo(filas).map(({ fila, primeraDelGrupo }, i) => (
          <tr key={i}>
            <Celda fuerte>{primeraDelGrupo ? fila.subactividad : ""}</Celda>
            <Celda>{fila.proceso}</Celda>
            <Celda>{fila.meta}</Celda>
            <Celda>{fila.unidad}</Celda>
            <Celda derecha>{numero(fila.planMes ?? 0)}</Celda>
          </tr>
        ))}
        <tr className="bg-ruralia-teal-soft">
          <Celda fuerte>Total</Celda>
          <Celda>{""}</Celda>
          <Celda>{""}</Celda>
          <Celda>{""}</Celda>
          <Celda derecha fuerte>
            {numero(total)}
          </Celda>
        </tr>
      </tbody>
    </table>
  );
}

function TablaEjecutado({ filas }: { filas: Fila[] }) {
  if (!filas.length) {
    return (
      <SinDatos texto="No hay metas programadas ni jornadas aprobadas en este mes." />
    );
  }
  const plan = filas.reduce((s, f) => s + (f.planMes ?? 0), 0);
  const hecho = filas.reduce((s, f) => s + f.ejecutadoMes, 0);
  return (
    <table className="w-full border-collapse">
      <Cabecera
        columnas={[
          { texto: "Subactividad" },
          { texto: "Meta" },
          { texto: "Unidad" },
          { texto: "Programado", derecha: true },
          { texto: "Ejecutado", derecha: true },
          { texto: "% de lo programado", derecha: true },
        ]}
      />
      <tbody>
        {conGrupo(filas).map(({ fila, primeraDelGrupo }, i) => (
          <tr key={i}>
            <Celda fuerte>{primeraDelGrupo ? fila.subactividad : ""}</Celda>
            <Celda>{fila.meta}</Celda>
            <Celda>{fila.unidad}</Celda>
            <Celda derecha>
              {fila.planMes != null ? numero(fila.planMes) : "—"}
            </Celda>
            <Celda derecha>{numero(fila.ejecutadoMes)}</Celda>
            <Celda derecha>
              {fila.planMes != null
                ? porcentaje(fila.ejecutadoMes, fila.planMes)
                : "—"}
            </Celda>
          </tr>
        ))}
        <tr className="bg-ruralia-teal-soft">
          <Celda fuerte>Total</Celda>
          <Celda>{""}</Celda>
          <Celda>{""}</Celda>
          <Celda derecha fuerte>
            {numero(plan)}
          </Celda>
          <Celda derecha fuerte>
            {numero(hecho)}
          </Celda>
          <Celda derecha fuerte>
            {porcentaje(hecho, plan)}
          </Celda>
        </tr>
      </tbody>
    </table>
  );
}

function TablaAvance({ filas }: { filas: Fila[] }) {
  if (!filas.length) {
    return <SinDatos texto="El proyecto no tiene metas en el Plan." />;
  }
  return (
    <table className="w-full border-collapse">
      <Cabecera
        columnas={[
          { texto: "Subactividad" },
          { texto: "Meta" },
          { texto: "Unidad" },
          { texto: "Meta total", derecha: true },
          { texto: "Ejecutado acumulado", derecha: true },
          { texto: "Avance" },
        ]}
      />
      <tbody>
        {conGrupo(filas).map(({ fila, primeraDelGrupo }, i) => {
          const pct =
            fila.metaTotal > 0
              ? Math.min((fila.ejecutadoAcumulado / fila.metaTotal) * 100, 100)
              : 0;
          return (
            <tr key={i}>
              <Celda fuerte>{primeraDelGrupo ? fila.subactividad : ""}</Celda>
              <Celda>{fila.meta}</Celda>
              <Celda>{fila.unidad}</Celda>
              <Celda derecha>{numero(fila.metaTotal)}</Celda>
              <Celda derecha>{numero(fila.ejecutadoAcumulado)}</Celda>
              <td className="w-48 border border-zinc-200 px-3 py-2">
                <span className="flex items-center gap-2">
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-ruralia-teal-soft">
                    <span
                      className="block h-full rounded-full bg-ruralia-teal"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="w-12 text-right text-sm font-semibold tabular-nums text-zinc-900">
                    {porcentaje(fila.ejecutadoAcumulado, fila.metaTotal)}
                  </span>
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function TablaJornadas({
  datos,
}: {
  datos: InformeMensual["jornadasPorSituacion"];
}) {
  const filas = ORDEN_SITUACIONES.map((s) => ({
    situacion: s,
    total: datos[s] ?? 0,
  }));
  const total = filas.reduce((s, f) => s + f.total, 0);
  if (!total) {
    return <SinDatos texto="No hay jornadas en este mes." />;
  }
  return (
    <table className="w-full max-w-xl border-collapse">
      <Cabecera
        columnas={[
          { texto: "Estado" },
          { texto: "Jornadas", derecha: true },
          { texto: "% del total", derecha: true },
        ]}
      />
      <tbody>
        {filas.map((f) => (
          <tr key={f.situacion}>
            <Celda>{ETIQUETA_SITUACION[f.situacion]}</Celda>
            <Celda derecha>{numero(f.total)}</Celda>
            <Celda derecha>{porcentaje(f.total, total)}</Celda>
          </tr>
        ))}
        <tr className="bg-ruralia-teal-soft">
          <Celda fuerte>Total (sin canceladas)</Celda>
          <Celda derecha fuerte>
            {numero(total)}
          </Celda>
          <Celda derecha fuerte>
            100%
          </Celda>
        </tr>
      </tbody>
    </table>
  );
}
