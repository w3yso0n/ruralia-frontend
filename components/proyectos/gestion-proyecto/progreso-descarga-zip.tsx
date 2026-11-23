"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileArchive, Loader2 } from "lucide-react";
import {
  descargarExpedienteZip,
  type ProgresoDescargaZip,
} from "@/lib/api";

type FiltrosZip = Parameters<typeof descargarExpedienteZip>[2];

interface EstadoDescarga {
  activo: boolean;
  /** null mientras el servidor junta los archivos y aún no empieza a enviar. */
  progreso: ProgresoDescargaZip | null;
  inicio: number;
}

function guardarArchivo(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  // Se libera después: algunos navegadores leen el blob tras el click.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Descarga el ZIP del expediente mostrando el avance. Devuelve `true` si se
 * guardó el archivo, `false` si la persona canceló; lanza el error del servidor.
 */
export function useDescargaZip(token: string, proyectoId: string) {
  const [estado, setEstado] = useState<EstadoDescarga>({
    activo: false,
    progreso: null,
    inicio: 0,
  });
  const controlador = useRef<AbortController | null>(null);

  useEffect(() => () => controlador.current?.abort(), []);

  const descargar = useCallback(
    async (filtros: FiltrosZip): Promise<boolean> => {
      const control = new AbortController();
      controlador.current = control;
      setEstado({ activo: true, progreso: null, inicio: Date.now() });
      try {
        const { blob, nombre } = await descargarExpedienteZip(
          token,
          proyectoId,
          filtros,
          {
            signal: control.signal,
            onProgreso: (progreso) =>
              setEstado((actual) => ({ ...actual, progreso })),
          },
        );
        guardarArchivo(blob, nombre);
        return true;
      } catch (err) {
        if (control.signal.aborted) return false;
        throw err;
      } finally {
        controlador.current = null;
        setEstado({ activo: false, progreso: null, inicio: 0 });
      }
    },
    [token, proyectoId],
  );

  const cancelar = useCallback(() => controlador.current?.abort(), []);

  return { ...estado, descargar, cancelar };
}

function formatearTamano(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatearTiempo(segundos: number) {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return m ? `${m} min ${s.toString().padStart(2, "0")} s` : `${s} s`;
}

export function ProgresoDescargaZip({
  activo,
  progreso,
  inicio,
  onCancelar,
}: {
  activo: boolean;
  progreso: ProgresoDescargaZip | null;
  inicio: number;
  onCancelar: () => void;
}) {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    if (!activo) return;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [activo]);

  if (!activo) return null;

  const transcurrido = Math.max(0, Math.round((ahora - inicio) / 1000));
  const preparando = !progreso || progreso.recibidos === 0;
  // Las fotos y PDF van sin recomprimir, así que el ZIP pesa casi lo mismo que
  // la suma de los archivos. Se deja en 99 % hasta que termine de verdad.
  const porcentaje =
    progreso?.estimados && progreso.recibidos > 0
      ? Math.min(99, Math.round((progreso.recibidos / progreso.estimados) * 100))
      : null;

  const resumen = [
    progreso?.jornadas
      ? `${progreso.jornadas} ${progreso.jornadas === 1 ? "jornada" : "jornadas"}`
      : null,
    progreso?.archivos
      ? `${progreso.archivos} ${progreso.archivos === 1 ? "archivo" : "archivos"}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-progreso-zip"
    >
      <div className="absolute inset-0 bg-zinc-900/40" />
      <div className="relative w-full max-w-md rounded-2xl border border-ruralia-teal-border bg-white p-6 shadow-lg shadow-zinc-900/10">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ruralia-teal-soft text-ruralia-teal-text">
            <FileArchive className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="titulo-progreso-zip"
              className="text-lg font-semibold text-zinc-900"
            >
              {preparando ? "Preparando el ZIP" : "Descargando el ZIP"}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-500">
              {preparando
                ? "Estamos reuniendo los PDF, fotos y adjuntos de cada jornada."
                : resumen || "Recibiendo los archivos."}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-ruralia-teal-soft"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentaje ?? undefined}
          >
            {porcentaje != null ? (
              <div
                className="h-full rounded-full bg-ruralia-teal transition-[width] duration-300"
                style={{ width: `${Math.max(3, porcentaje)}%` }}
              />
            ) : (
              <div className="h-full w-1/3 animate-pulse rounded-full bg-ruralia-teal/70" />
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-ruralia-teal" />
              {progreso && progreso.recibidos > 0
                ? progreso.estimados
                  ? `${formatearTamano(progreso.recibidos)} de ~${formatearTamano(progreso.estimados)}`
                  : formatearTamano(progreso.recibidos)
                : "Esperando al servidor"}
            </span>
            <span>
              {porcentaje != null ? `${porcentaje} % · ` : ""}
              {formatearTiempo(transcurrido)}
            </span>
          </div>
        </div>

        <p className="mt-4 rounded-xl bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
          Con muchas jornadas puede tardar unos minutos. No cierres ni recargues
          esta pestaña: el archivo se guardará solo al terminar.
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Cancelar descarga
          </button>
        </div>
      </div>
    </div>
  );
}
