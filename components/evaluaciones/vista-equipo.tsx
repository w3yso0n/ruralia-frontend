"use client";

import {
  CalendarCheck,
  ChevronRight,
  Info,
  RotateCcw,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  BadgeEstadoCuota,
  BarraAvance,
  formatearNumero,
  textoRitmo,
} from "@/components/evaluaciones/indicadores-evaluacion";
import { AvatarUsuario } from "@/components/ui/avatar-usuario";
import type { EstadoCuota, ProductividadPersona } from "@/lib/types";

export function TarjetaIndicador({
  icono: Icono,
  etiqueta,
  valor,
  detalle,
  children,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  detalle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-ruralia-teal-border bg-white p-4">
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Icono className="h-4 w-4 text-ruralia-teal" />
        {etiqueta}
      </div>
      <p className="mt-2 text-2xl font-semibold text-zinc-900">{valor}</p>
      {children ? <div className="mt-2">{children}</div> : null}
      {detalle ? <p className="mt-1 text-xs text-zinc-500">{detalle}</p> : null}
    </div>
  );
}

/** De peor a mejor: arriba quien más necesita atención. */
const ORDEN_ESTADO: EstadoCuota[] = [
  "SIN_EJECUCION",
  "INCUMPLIDA",
  "ATRASADA",
  "EN_CURSO",
  "AL_DIA",
  "CUMPLIDA",
];

function ordenarPorRitmo(personas: ProductividadPersona[]) {
  const peso = (e: EstadoCuota | null) =>
    e ? ORDEN_ESTADO.indexOf(e) : ORDEN_ESTADO.length;
  return [...personas].sort(
    (a, b) =>
      peso(a.estadoCuotas) - peso(b.estadoCuotas) ||
      b.conteoJornadas - a.conteoJornadas,
  );
}

function plural(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`;
}

export function VistaEquipo({
  personas,
  mostrarProyecto,
  esMesActual,
  onSeleccionar,
  onIrACuotas,
}: {
  personas: ProductividadPersona[];
  mostrarProyecto: boolean;
  esMesActual: boolean;
  onSeleccionar: (usuarioId: string) => void;
  onIrACuotas?: () => void;
}) {
  if (personas.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-ruralia-teal-border bg-white px-6 py-14 text-center">
        <Users className="mx-auto h-8 w-8 text-ruralia-teal-muted" />
        <p className="mt-3 font-semibold text-zinc-900">
          Sin actividad en este periodo
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
          Ningún técnico ni socioempresarial registró jornadas ni tiene cuotas
          en este mes. Prueba con otro mes u otro proyecto.
        </p>
      </div>
    );
  }

  const ordenadas = ordenarPorRitmo(personas);
  const jornadas = personas.reduce((s, p) => s + p.conteoJornadas, 0);
  const aprobadas = personas.reduce((s, p) => s + p.jornadasAprobadas, 0);
  const enRevision = personas.reduce(
    (s, p) => s + (p.jornadasEnRevision ?? 0),
    0,
  );
  const devueltas = personas.reduce((s, p) => s + (p.rechazosRevision ?? 0), 0);
  const conCuota = personas.filter((p) => p.cuotasAsignadas > 0);
  const alDia = conCuota.filter(
    (p) => p.estadoCuotas === "AL_DIA" || p.estadoCuotas === "CUMPLIDA",
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaIndicador
          icono={Users}
          etiqueta="Personas evaluadas"
          valor={String(personas.length)}
          detalle="Técnicos y socioempresariales"
        />
        <TarjetaIndicador
          icono={CalendarCheck}
          etiqueta="Jornadas del mes"
          valor={String(jornadas)}
          detalle={`${aprobadas} aprobadas · ${enRevision} en revisión`}
        />
        <TarjetaIndicador
          icono={RotateCcw}
          etiqueta="Devueltas a corrección"
          valor={String(devueltas)}
          detalle="Veces que se rechazó una jornada"
        />
        <TarjetaIndicador
          icono={Target}
          etiqueta="Al día con su cuota"
          valor={
            conCuota.length ? `${alDia} de ${conCuota.length}` : "Sin cuotas"
          }
          detalle={
            conCuota.length
              ? esMesActual
                ? "Llevan lo que deberían llevar hoy"
                : "Cumplieron su cuota del mes"
              : undefined
          }
        >
          {!conCuota.length && onIrACuotas ? (
            <button
              type="button"
              onClick={onIrACuotas}
              className="text-xs font-semibold text-ruralia-teal-text hover:underline"
            >
              Asignar cuotas
            </button>
          ) : null}
        </TarjetaIndicador>
      </div>

      <section className="rounded-2xl border border-ruralia-teal-border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-4">
          <div>
            <h3 className="font-semibold text-zinc-900">Equipo de campo</h3>
            <p className="text-xs text-zinc-500">
              Primero quien va más atrasado. Haz clic en una persona para ver su
              ficha.
            </p>
          </div>
          <details className="group relative text-xs">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-lg px-2 py-1 font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft">
              <Info className="h-3.5 w-3.5" />
              ¿Cómo se lee?
            </summary>
            <div className="absolute right-0 z-10 mt-2 w-72 rounded-2xl border border-ruralia-teal-border bg-white p-4 text-zinc-600 shadow-lg shadow-zinc-900/10">
              <p>
                <span className="font-semibold text-zinc-900">Lleva:</span>{" "}
                jornadas aprobadas que cuentan para su cuota.
              </p>
              <p className="mt-2">
                <span className="font-semibold text-zinc-900">
                  Debería llevar:
                </span>{" "}
                la parte de la cuota que corresponde al tiempo ya pasado. Cuota
                del mes: con 30, el día 15 debería llevar 15. Cuota de todo el
                proyecto: se mide contra la duración del proyecto, por eso al
                final del proyecto debería llevar casi toda.
              </p>
              <p className="mt-2">
                <span className="font-semibold text-zinc-900">Devueltas:</span>{" "}
                veces que le rechazaron una jornada en revisión.
              </p>
            </div>
          </details>
        </div>

        <ul className="divide-y divide-zinc-100">
          {ordenadas.map((p) => {
            const devueltasPersona = p.rechazosRevision ?? 0;
            return (
              <li key={`${p.usuarioId}-${p.proyectoId ?? ""}`}>
                <button
                  type="button"
                  onClick={() => onSeleccionar(p.usuarioId)}
                  className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 px-5 py-4 text-left transition hover:bg-ruralia-teal-soft/40 md:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1.4fr)_auto]"
                >
                  <AvatarUsuario nombre={p.nombreCompleto} />

                  <span className="min-w-0">
                    <span className="block truncate font-medium text-zinc-900">
                      {p.nombreCompleto}
                    </span>
                    <span className="block truncate text-xs text-zinc-500">
                      {plural(p.conteoJornadas, "jornada", "jornadas")} ·{" "}
                      {p.jornadasAprobadas} aprobadas
                      {p.jornadasEnRevision > 0
                        ? ` · ${p.jornadasEnRevision} en revisión`
                        : ""}
                      {devueltasPersona > 0 ? (
                        <span className="font-semibold text-amber-800">
                          {" "}
                          · {plural(devueltasPersona, "devuelta", "devueltas")}
                        </span>
                      ) : null}
                      {mostrarProyecto && p.proyectoNombre
                        ? ` · ${p.proyectoNombre}`
                        : ""}
                    </span>
                  </span>

                  <span className="col-span-3 min-w-0 md:col-span-1">
                    {p.cuotas?.length ? (
                      <span className="block space-y-2">
                        {p.cuotas.slice(0, 2).map((c, idx) => (
                          <span key={idx} className="block">
                            <span className="flex items-center justify-between gap-2 text-xs">
                              <span className="min-w-0 truncate text-zinc-700">
                                <span className="font-semibold text-zinc-900">
                                  {c.metaNombre}
                                </span>{" "}
                                <span className="text-zinc-500">
                                  (
                                  {c.delMes
                                    ? "cuota del mes"
                                    : "todo el proyecto"}
                                  )
                                </span>
                                : {formatearNumero(c.ejecutado)} de{" "}
                                {formatearNumero(c.cantidad)} aprobadas
                                {c.enRevision > 0
                                  ? ` · ${c.enRevision} en revisión`
                                  : ""}
                              </span>
                              <BadgeEstadoCuota estado={c.estado} />
                            </span>
                            <BarraAvance
                              grosor="h-1.5"
                              porcentaje={
                                c.cantidad > 0
                                  ? (c.ejecutado / c.cantidad) * 100
                                  : 0
                              }
                            />
                            {c.esperadoAlCorte != null &&
                            (c.estado === "AL_DIA" ||
                              c.estado === "ATRASADA") ? (
                              <span className="mt-0.5 block text-xs text-zinc-500">
                                {textoRitmo({
                                  ejecutado: c.ejecutado,
                                  esperadoAlCorte: c.esperadoAlCorte,
                                  esMesActual,
                                })}
                              </span>
                            ) : null}
                          </span>
                        ))}
                        {p.cuotas.length > 2 ? (
                          <span className="block text-xs text-zinc-500">
                            y {p.cuotas.length - 2} cuota
                            {p.cuotas.length - 2 === 1 ? "" : "s"} más en su
                            ficha
                          </span>
                        ) : null}
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-400">
                        Sin cuota en este mes
                      </span>
                    )}
                  </span>

                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
