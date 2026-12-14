"use client";

import {
  ArrowLeft,
  CalendarCheck,
  Download,
  RotateCcw,
  Target,
  Users,
} from "lucide-react";
import {
  BadgeEstadoCuota,
  BarraAvance,
  esCuotaTotal,
  estadoCuota,
  formatearNumero,
  MESES,
  textoRitmo,
} from "@/components/evaluaciones/indicadores-evaluacion";
import { TarjetaIndicador } from "@/components/evaluaciones/vista-equipo";
import { AvatarUsuario } from "@/components/ui/avatar-usuario";
import { Spinner } from "@/components/ui/modal";
import type {
  ProductividadPersona,
  ProductividadUsuarioDetalle,
} from "@/lib/types";

export function FichaEvaluacion({
  detalle,
  resumen,
  anio,
  mes,
  descargandoPdf,
  onDescargarPdf,
  onVolver,
  onIrACuotas,
}: {
  detalle: ProductividadUsuarioDetalle | null;
  /** Fila del equipo para el estado general y las jornadas aprobadas; puede no existir. */
  resumen?: ProductividadPersona;
  anio: number;
  mes: number;
  descargandoPdf: boolean;
  onDescargarPdf: () => void;
  onVolver: () => void;
  onIrACuotas?: () => void;
}) {
  const volver = (
    <button
      type="button"
      onClick={onVolver}
      className="mb-4 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft"
    >
      <ArrowLeft className="h-4 w-4" />
      Volver al equipo
    </button>
  );

  if (!detalle) {
    return (
      <div>
        {volver}
        <Spinner />
      </div>
    );
  }

  const cuotas = detalle.asignaciones.filter((a) => a.cantidadAsignada > 0);
  const otrosMeses = detalle.cuotasEnOtrosMeses ?? [];
  const hoy = new Date();
  const esMesActual = anio === hoy.getFullYear() && mes === hoy.getMonth() + 1;
  const atrasadas = cuotas.filter(
    (a) =>
      a.estado === "ATRASADA" ||
      a.estado === "INCUMPLIDA" ||
      a.estado === "SIN_EJECUCION",
  ).length;
  const esperadoTotal = cuotas.some((a) => a.esperadoAlCorte != null)
    ? cuotas.reduce((s, a) => s + (a.esperadoAlCorte ?? 0), 0)
    : null;
  const ritmoGeneral = textoRitmo({
    ejecutado: detalle.totalEjecutado,
    esperadoAlCorte: esperadoTotal,
    esMesActual,
  });
  const devueltas = detalle.rechazosRevision ?? 0;

  return (
    <div>
      {volver}

      <section className="mb-4 flex flex-wrap items-center gap-4 rounded-2xl border border-ruralia-teal-border bg-white p-5">
        <AvatarUsuario nombre={detalle.usuario.nombreCompleto} tamano="md" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold text-zinc-900">
            {detalle.usuario.nombreCompleto}
          </h3>
          <p className="truncate text-sm text-zinc-500">
            {detalle.usuario.correo}
            {" · "}
            {MESES[mes - 1]} {anio}
          </p>
        </div>
        {resumen?.estadoCuotas ? (
          <div className="text-right">
            <p className="text-xs text-zinc-500">Cuotas del mes</p>
            <BadgeEstadoCuota estado={resumen.estadoCuotas} />
          </div>
        ) : null}
        <button
          type="button"
          disabled={descargandoPdf}
          onClick={onDescargarPdf}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {descargandoPdf ? "Generando…" : "PDF"}
        </button>
      </section>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaIndicador
          icono={Target}
          etiqueta="Lleva de su cuota"
          valor={
            cuotas.length
              ? `${formatearNumero(detalle.totalEjecutado)} de ${formatearNumero(detalle.totalAsignado)}`
              : "—"
          }
          detalle={
            cuotas.length
              ? (ritmoGeneral ?? "Sin fechas para calcular el ritmo")
              : "Sin cuotas en este periodo"
          }
        >
          {cuotas.length && detalle.totalAsignado > 0 ? (
            <BarraAvance
              porcentaje={
                (detalle.totalEjecutado / detalle.totalAsignado) * 100
              }
            />
          ) : null}
        </TarjetaIndicador>
        <TarjetaIndicador
          icono={CalendarCheck}
          etiqueta="Jornadas"
          valor={String(detalle.conteoJornadas)}
          detalle={
            resumen
              ? `${resumen.jornadasAprobadas} aprobadas · ${resumen.jornadasEnRevision} en revisión`
              : undefined
          }
        />
        <TarjetaIndicador
          icono={Users}
          etiqueta="Beneficiarios"
          valor={formatearNumero(detalle.beneficiariosAtendidos)}
        />
        <TarjetaIndicador
          icono={RotateCcw}
          etiqueta="Devueltas a corrección"
          valor={String(devueltas)}
          detalle="Veces que le rechazaron una jornada"
        />
      </div>

      <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
        <div className="mb-4">
          <h3 className="font-semibold text-zinc-900">Avance por meta</h3>
          <p className="text-xs text-zinc-500">
            {cuotas.length === 0
              ? otrosMeses.length
                ? `No tiene cuota en ${MESES[mes - 1].toLowerCase()}; abajo, las metas donde sí tiene en otros meses.`
                : "No tiene cuotas personales en este periodo."
              : atrasadas > 0
                ? `${atrasadas} cuota${atrasadas === 1 ? "" : "s"} por debajo de lo que debería llevar.`
                : "Va al día con sus cuotas."}
          </p>
        </div>

        {cuotas.length === 0 ? (
          <div className="rounded-xl bg-ruralia-teal-soft/40 px-4 py-6 text-center text-sm text-zinc-600">
            Sus jornadas y cobertura sí cuentan en los indicadores de arriba.
            {onIrACuotas ? (
              <>
                {" "}
                <button
                  type="button"
                  onClick={onIrACuotas}
                  className="font-semibold text-ruralia-teal-text hover:underline"
                >
                  Asignar cuotas
                </button>
              </>
            ) : null}
          </div>
        ) : (
          <ul className="space-y-4">
            {cuotas.map((a) => {
              const estado = estadoCuota(a);
              const Icono = estado.icono;
              return (
                <li key={a.id}>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-medium text-zinc-900">
                        {a.metaNombre}
                      </span>
                      <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600">
                        {esCuotaTotal(a)
                          ? "Cuota de todo el proyecto"
                          : `Cuota de ${MESES[(a.mes ?? 1) - 1].toLowerCase()}`}
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${estado.clase}`}
                    >
                      <Icono className="h-3 w-3" />
                      {estado.texto}
                    </span>
                  </div>
                  <BarraAvance porcentaje={a.cumplimientoPorcentaje} />
                  <p className="mt-1 text-xs text-zinc-500">
                    <span className="font-semibold text-zinc-900">
                      {formatearNumero(a.ejecutado)}
                    </span>{" "}
                    de {formatearNumero(a.cantidadAsignada)} {a.unidadMedida} (
                    {formatearNumero(a.cumplimientoPorcentaje)}%)
                    {a.enRevision > 0 ? ` · ${a.enRevision} en revisión` : ""}
                    {(() => {
                      const ritmo =
                        a.estado === "AL_DIA" || a.estado === "ATRASADA"
                          ? textoRitmo({
                              ejecutado: a.ejecutado,
                              esperadoAlCorte: a.esperadoAlCorte,
                              esMesActual,
                            })
                          : null;
                      return ritmo ? ` · ${ritmo}` : null;
                    })()}
                  </p>
                </li>
              );
            })}
          </ul>
        )}

        {otrosMeses.length ? (
          <ul className="mt-4 space-y-2 border-t border-zinc-100 pt-4">
            {otrosMeses.map((o) => (
              <li
                key={o.metaId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2"
              >
                <span className="text-sm font-medium text-zinc-500">
                  {o.metaNombre}
                </span>
                <span className="text-xs text-zinc-500">
                  Sin cuota en {MESES[mes - 1].toLowerCase()} ·{" "}
                  {o.meses
                    .map(
                      (m) =>
                        `${MESES[m.mes - 1].toLowerCase()}${m.anio !== anio ? ` ${m.anio}` : ""}: ${m.cantidad}`,
                    )
                    .join(", ")}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
