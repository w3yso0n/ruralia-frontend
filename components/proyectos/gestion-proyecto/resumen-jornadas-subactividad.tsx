"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  Users,
} from "lucide-react";
import {
  SITUACIONES,
  urlJornadasFiltradas,
} from "@/components/proyectos/gestion-proyecto/filtros-jornadas";
import { obtenerResumenJornadas } from "@/lib/api";
import type { ResumenJornadas, SituacionJornada } from "@/lib/types";

const formatoNumero = new Intl.NumberFormat("es-CO");
const numero = (n: number) => formatoNumero.format(n);

/** "2026-12-07" -> "7 dic 2026" sin desfase de zona horaria. */
function fechaCorta(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ayer() {
  const f = new Date();
  f.setDate(f.getDate() - 1);
  const m = String(f.getMonth() + 1).padStart(2, "0");
  const d = String(f.getDate()).padStart(2, "0");
  return `${f.getFullYear()}-${m}-${d}`;
}

/**
 * Tarjeta del Plan con el estado de las jornadas de una subactividad y acceso
 * directo a la pestaña Jornadas ya filtrada.
 */
export function ResumenJornadasSubactividad({
  token,
  proyectoId,
  actividadId,
  subactividadId,
}: {
  token: string;
  proyectoId: string;
  actividadId: string;
  subactividadId: string;
}) {
  return (
    <TarjetaResumenJornadas
      token={token}
      proyectoId={proyectoId}
      actividadId={actividadId}
      subactividadId={subactividadId}
      titulo="Jornadas de esta subactividad"
      mensajeVacio="Todavía no hay jornadas registradas en esta subactividad."
    />
  );
}

/**
 * Estado de las jornadas (del proyecto o de una subactividad) con acceso a la
 * pestaña Jornadas ya filtrada. Cada beneficiario de una jornada grupal cuenta
 * como una jornada. Solo muestra lo que sirve para decidir: cuántas hay en
 * cada estado, qué está atrasado o esperando, y cuándo es la próxima.
 */
export function TarjetaResumenJornadas({
  token,
  proyectoId,
  actividadId = "",
  subactividadId = "",
  titulo,
  mensajeVacio,
}: {
  token: string;
  proyectoId: string;
  actividadId?: string;
  subactividadId?: string;
  titulo: string;
  mensajeVacio: string;
}) {
  const clave = `${proyectoId}|${subactividadId}`;
  const [resumen, setResumen] = useState<{
    clave: string;
    datos: ResumenJornadas | null;
  } | null>(null);

  useEffect(() => {
    let cancelado = false;
    void obtenerResumenJornadas(token, {
      proyectoId,
      subactividadId: subactividadId || undefined,
    })
      .then((datos) => {
        if (!cancelado) setResumen({ clave, datos });
      })
      .catch(() => {
        if (!cancelado) setResumen({ clave, datos: null });
      });
    return () => {
      cancelado = true;
    };
  }, [token, proyectoId, subactividadId, clave]);

  const base = { actividadId, subactividadId };
  const url = (extra: Parameters<typeof urlJornadasFiltradas>[1] = {}) =>
    urlJornadasFiltradas(proyectoId, { ...base, ...extra });
  const urlSituacion = (s: SituacionJornada) => url({ situaciones: [s] });

  const datos = resumen?.clave === clave ? resumen.datos : undefined;

  return (
    <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-ruralia-teal" />
          <h3 className="font-semibold text-zinc-900">{titulo}</h3>
        </div>
        <Link
          href={url()}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft"
        >
          Ver jornadas
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {datos === undefined ? (
        <div className="space-y-3" aria-busy="true">
          <div className="h-8 w-40 animate-pulse rounded-lg bg-zinc-100" />
          <div className="h-2.5 animate-pulse rounded-full bg-zinc-100" />
          <div className="h-4 w-2/3 animate-pulse rounded-md bg-zinc-100" />
        </div>
      ) : datos === null ? (
        <p className="text-sm text-zinc-500">
          No se pudo cargar el resumen de jornadas.
        </p>
      ) : datos.total === 0 && datos.porSituacion.CANCELADA === 0 ? (
        <p className="text-sm text-zinc-500">{mensajeVacio}</p>
      ) : (
        <ContenidoResumen datos={datos} url={url} urlSituacion={urlSituacion} />
      )}
    </section>
  );
}

function ContenidoResumen({
  datos,
  url,
  urlSituacion,
}: {
  datos: ResumenJornadas;
  url: (extra?: Parameters<typeof urlJornadasFiltradas>[1]) => string;
  urlSituacion: (s: SituacionJornada) => string;
}) {
  // Canceladas fuera de la barra: no son trabajo pendiente ni hecho.
  const enBarra = SITUACIONES.filter(
    (s) => s.id !== "CANCELADA" && datos.porSituacion[s.id] > 0,
  );
  const aprobadas = datos.porSituacion.APROBADA;
  const porcentajeAprobadas = datos.total
    ? Math.round((aprobadas / datos.total) * 100)
    : 0;

  const avisos: { texto: string; href: string; tono: "ambar" | "rojo" | "teal" }[] =
    [];
  if (datos.planificadasVencidas > 0) {
    avisos.push({
      texto: `${datos.planificadasVencidas} planificada${datos.planificadasVencidas === 1 ? "" : "s"} con fecha vencida y sin trabajo de campo`,
      href: url({ situaciones: ["PLANIFICADA"], desde: "", hasta: ayer() }),
      tono: "ambar",
    });
  }
  if (datos.porSituacion.EN_CORRECCION > 0) {
    const n = datos.porSituacion.EN_CORRECCION;
    avisos.push({
      texto: `${n} en corrección: el técnico debe corregir${n === 1 ? "la" : "las"} y reenviar${n === 1 ? "la" : "las"}`,
      href: urlSituacion("EN_CORRECCION"),
      tono: "rojo",
    });
  }
  if (datos.porSituacion.EN_REVISION > 0) {
    const n = datos.porSituacion.EN_REVISION;
    avisos.push({
      texto: `${n} esperando aprobación de un supervisor`,
      href: urlSituacion("EN_REVISION"),
      tono: "teal",
    });
  }

  const estiloAviso = {
    ambar: "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100/70",
    rojo: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100/70",
    teal: "border-ruralia-teal-border bg-ruralia-teal-soft/50 text-ruralia-teal-text hover:bg-ruralia-teal-soft",
  } as const;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <div>
          <p className="text-2xl font-semibold tabular-nums text-zinc-900">
            {numero(datos.total)}
          </p>
          <p className="text-xs text-zinc-500">
            jornadas, una por beneficiario
            {datos.porSituacion.CANCELADA > 0
              ? ` (sin contar ${datos.porSituacion.CANCELADA} cancelada${datos.porSituacion.CANCELADA === 1 ? "" : "s"})`
              : ""}
          </p>
        </div>
        <div>
          <p className="text-2xl font-semibold text-zinc-900">
            {porcentajeAprobadas}%
          </p>
          <p className="text-xs text-zinc-500">
            aprobadas ({numero(aprobadas)} de {numero(datos.total)})
          </p>
        </div>
        <div>
          <p className="inline-flex items-center gap-1.5 text-2xl font-semibold text-zinc-900">
            <Users className="h-5 w-5 text-ruralia-teal-muted" />
            {datos.agentes}
          </p>
          <p className="text-xs text-zinc-500">
            agente{datos.agentes === 1 ? "" : "s"} con jornadas
          </p>
        </div>
      </div>

      {datos.total > 0 ? (
        <div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-zinc-100">
            {enBarra.map((s) => (
              <div
                key={s.id}
                className={s.punto}
                style={{
                  width: `${(datos.porSituacion[s.id] / datos.total) * 100}%`,
                }}
                title={`${s.etiqueta}: ${datos.porSituacion[s.id]}`}
              />
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
            {enBarra.map((s) => (
              <Link
                key={s.id}
                href={urlSituacion(s.id)}
                title={s.ayuda}
                className="inline-flex items-center gap-1.5 rounded-md text-xs text-zinc-600 hover:text-ruralia-teal-text hover:underline"
              >
                <span className={`h-2 w-2 rounded-full ${s.punto}`} />
                {s.etiqueta}
                <span className="font-semibold tabular-nums text-zinc-900">
                  {numero(datos.porSituacion[s.id])}
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {avisos.length ? (
        <div className="space-y-2">
          {avisos.map((aviso) => (
            <Link
              key={aviso.texto}
              href={aviso.href}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${estiloAviso[aviso.tono]}`}
            >
              {aviso.tono === "teal" ? (
                <ClipboardList className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span className="flex-1">{aviso.texto}</span>
              <ArrowRight className="h-4 w-4 shrink-0 opacity-60" />
            </Link>
          ))}
        </div>
      ) : null}

      {datos.proxima || datos.ultimaAprobada ? (
        <dl className="grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2">
          {datos.proxima ? (
            <div className="flex gap-2.5">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-ruralia-teal" />
              <div className="min-w-0">
                <dt className="text-xs text-zinc-500">Próxima planificada</dt>
                <dd className="truncate text-sm font-medium text-zinc-900">
                  {fechaCorta(datos.proxima.fecha)}
                  {datos.proxima.nombre ? ` · ${datos.proxima.nombre}` : ""}
                </dd>
              </div>
            </div>
          ) : null}
          {datos.ultimaAprobada ? (
            <div className="flex gap-2.5">
              <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-ruralia-teal" />
              <div className="min-w-0">
                <dt className="text-xs text-zinc-500">Última aprobada</dt>
                <dd className="truncate text-sm font-medium text-zinc-900">
                  {fechaCorta(datos.ultimaAprobada.fecha)}
                  {datos.ultimaAprobada.nombre
                    ? ` · ${datos.ultimaAprobada.nombre}`
                    : ""}
                </dd>
              </div>
            </div>
          ) : null}
        </dl>
      ) : null}
    </div>
  );
}
