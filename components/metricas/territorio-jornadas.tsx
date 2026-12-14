"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, MapPinned } from "lucide-react";
import { COLOR } from "@/components/metricas/colores";
import { numero, type PeriodoMetricas } from "@/components/metricas/periodo";
import { useMetrica } from "@/components/metricas/use-metrica";
import { ETIQUETA_SITUACION } from "@/components/proyectos/gestion-proyecto/estado-jornada";
import { Spinner } from "@/components/ui/modal";
import { obtenerMetricaTerritorio } from "@/lib/api";
import {
  GOOGLE_MAP_ID,
  cargarGoogleMapsDashboard,
  crearContenidoMarcadorCircular,
} from "@/lib/google-maps";
import type { MetricaTerritorio, SituacionJornada } from "@/lib/types";

const COLOR_SITUACION: Record<SituacionJornada, string> = {
  APROBADA: COLOR.teal,
  EN_REVISION: COLOR.tealSuave,
  EN_CORRECCION: COLOR.ambar,
  EN_CURSO: COLOR.gris,
  PLANIFICADA: "#d4d4d8",
  CANCELADA: "#dc2626",
};

function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * Territorio de un proyecto: dónde se hicieron las jornadas del periodo
 * (puntos GPS) y cuántas visitas hubo en cada municipio.
 */
export function TerritorioJornadas({
  proyectoId,
  periodo,
}: {
  proyectoId: string;
  periodo: PeriodoMetricas;
}) {
  const { datos, cargando, error } = useMetrica(
    `territorio|${proyectoId}|${periodo.desde}|${periodo.hasta}`,
    (token) =>
      obtenerMetricaTerritorio(token, proyectoId, {
        desde: periodo.desde,
        hasta: periodo.hasta,
      }),
  );

  if (cargando) return <Spinner className="py-8" />;
  if (error || !datos) {
    return <p className="text-sm text-red-600">No se pudo cargar.</p>;
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-zinc-900">
              <MapPinned className="h-4 w-4 text-ruralia-teal" />
              Dónde se hicieron las jornadas
            </h3>
            <p className="text-xs text-zinc-500">
              {periodo.etiqueta} · se ven {numero(datos.conUbicacion)} de{" "}
              {numero(datos.total)} jornadas: las demás no tienen ubicación GPS.
            </p>
          </div>
        </div>
        <MapaPuntos puntos={datos.puntos} />
        <LeyendaSituaciones />
      </section>

      <VisitasPorMunicipio datos={datos} periodo={periodo} />
    </div>
  );
}

function LeyendaSituaciones() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
      {(
        [
          "APROBADA",
          "EN_REVISION",
          "EN_CORRECCION",
          "EN_CURSO",
          "PLANIFICADA",
        ] as const
      ).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: COLOR_SITUACION[s] }}
          />
          {ETIQUETA_SITUACION[s]}
        </span>
      ))}
    </div>
  );
}

/**
 * Widget del dashboard: jornadas del periodo de todos los proyectos (o del
 * filtrado) con su ubicación GPS. Clic en un punto: proyecto, beneficiario y
 * enlace a la jornada.
 */
export function MapaJornadasPeriodo({
  periodo,
  proyectoId,
}: {
  periodo: PeriodoMetricas;
  proyectoId?: string;
}) {
  const { datos, cargando, error } = useMetrica(
    `territorio|${proyectoId ?? ""}|${periodo.desde}|${periodo.hasta}`,
    (token) =>
      obtenerMetricaTerritorio(token, proyectoId, {
        desde: periodo.desde,
        hasta: periodo.hasta,
      }),
  );
  if (cargando) return <Spinner className="py-8" />;
  if (error || !datos) {
    return <p className="text-sm text-red-600">No se pudo cargar.</p>;
  }
  const proyectos = new Set(datos.puntos.map((p) => p.proyectoId)).size;
  return (
    <div>
      <p className="mb-3 text-xs text-zinc-500">
        {periodo.etiqueta} · {numero(datos.conUbicacion)} de{" "}
        {numero(datos.total)} jornadas tienen ubicación GPS
        {proyectoId
          ? ""
          : ` (${proyectos} ${proyectos === 1 ? "proyecto" : "proyectos"})`}
        . Las demás no se pueden ubicar en el mapa.
      </p>
      <MapaPuntos puntos={datos.puntos} mostrarProyecto={!proyectoId} />
      <LeyendaSituaciones />
    </div>
  );
}

function VisitasPorMunicipio({
  datos,
  periodo,
}: {
  datos: MetricaTerritorio;
  periodo: PeriodoMetricas;
}) {
  const maximo = Math.max(...datos.porMunicipio.map((m) => m.total), 1);
  return (
    <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
      <h3 className="font-semibold text-zinc-900">Visitas por municipio</h3>
      <p className="mb-4 text-xs text-zinc-500">
        {periodo.etiqueta} · municipio del beneficiario visitado.
      </p>
      {datos.porMunicipio.length === 0 ? (
        <p className="text-sm text-zinc-500">
          No hay jornadas en este periodo.
        </p>
      ) : (
        <ul className="space-y-3">
          {datos.porMunicipio.map((m) => (
            <li key={m.municipio}>
              <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium text-zinc-900">
                  {m.municipio}
                </span>
                <span className="shrink-0 text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-900">
                    {numero(m.total)}
                  </span>{" "}
                  · {numero(m.aprobadas)} aprobadas
                </span>
              </div>
              <div
                className="flex h-2.5 overflow-hidden rounded-full bg-ruralia-teal-soft"
                style={{ width: `${Math.max((m.total / maximo) * 100, 4)}%` }}
              >
                <span
                  className="h-full bg-ruralia-teal"
                  style={{
                    width: `${m.total ? (m.aprobadas / m.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MapaPuntos({
  puntos,
  mostrarProyecto = false,
}: {
  puntos: MetricaTerritorio["puntos"];
  mostrarProyecto?: boolean;
}) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    if (!contenedorRef.current || puntos.length === 0) return;
    let cancelado = false;
    const marcadores: google.maps.marker.AdvancedMarkerElement[] = [];
    let info: google.maps.InfoWindow | null = null;

    cargarGoogleMapsDashboard()
      .then(({ Map, InfoWindow, LatLngBounds, AdvancedMarkerElement }) => {
        if (cancelado || !contenedorRef.current) return;
        const bounds = new LatLngBounds();
        puntos.forEach((p) =>
          bounds.extend({ lat: p.latitud, lng: p.longitud }),
        );
        const mapa = new Map(contenedorRef.current, {
          center: bounds.getCenter(),
          zoom: 10,
          mapId: GOOGLE_MAP_ID,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        info = new InfoWindow();
        for (const p of puntos) {
          const marcador = new AdvancedMarkerElement({
            map: mapa,
            position: { lat: p.latitud, lng: p.longitud },
            title: p.beneficiario ?? p.meta ?? "Jornada",
            content: crearContenidoMarcadorCircular(
              COLOR_SITUACION[p.situacion] ?? COLOR.gris,
              { tamano: 14 },
            ),
          });
          marcador.addListener("click", () => {
            info?.setContent(`
              <div style="font-family:system-ui;max-width:240px;padding:2px">
                ${mostrarProyecto ? `<p style="font-size:11px;color:#2d524d;font-weight:600;margin:0 0 2px">${escapar(p.proyecto)}</p>` : ""}
                <p style="font-weight:600;margin:0 0 4px">${escapar(p.beneficiario ?? "Jornada")}</p>
                <p style="font-size:12px;color:#52525b;margin:0 0 2px">${escapar(ETIQUETA_SITUACION[p.situacion] ?? p.situacion)} · ${escapar(p.fecha)}</p>
                ${p.meta ? `<p style="font-size:12px;margin:0 0 2px">${escapar(p.meta)}</p>` : ""}
                ${p.tecnico ? `<p style="font-size:12px;color:#52525b;margin:0 0 6px">${escapar(p.tecnico)}</p>` : ""}
                <a href="/proyectos/${p.proyectoId}?tab=jornadas&jornadaId=${p.id}" style="font-size:12px;color:#2d524d;font-weight:600">Ver jornada</a>
              </div>`);
            info?.open({ map: mapa, anchor: marcador });
          });
          marcadores.push(marcador);
        }
        mapa.fitBounds(bounds, 48);
        setListo(true);
      })
      .catch((err: unknown) => {
        if (!cancelado) {
          setError(
            err instanceof Error ? err.message : "No se pudo cargar el mapa",
          );
        }
      });

    return () => {
      cancelado = true;
      info?.close();
      marcadores.forEach((m) => {
        m.map = null;
      });
    };
  }, [puntos, mostrarProyecto]);

  if (puntos.length === 0) {
    return (
      <div className="flex h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-ruralia-teal-border bg-zinc-50 text-center">
        <MapPin className="h-6 w-6 text-ruralia-teal-muted" />
        <p className="mt-2 text-sm text-zinc-600">
          Ninguna jornada de este periodo tiene ubicación GPS.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {!listo && !error ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-zinc-50/80">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-ruralia-teal-border border-t-ruralia-teal" />
        </div>
      ) : null}
      {error ? (
        <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Mapa no disponible: {error}
        </p>
      ) : null}
      <div
        ref={contenedorRef}
        className="h-[360px] w-full rounded-xl border border-ruralia-teal-border bg-zinc-100 lg:h-[420px]"
        aria-label="Mapa de jornadas del periodo"
      />
    </div>
  );
}
