"use client";

import { useState } from "react";
import { SelectorDesplegable } from "@/components/ui/selector-desplegable";
import type { DatosMesConvenio, InformeConvenio } from "@/lib/types";
import { BarraGuardar, Campo, Seccion } from "./campos";

/** Lo que cambia cada mes. Un mes nuevo arranca con los textos del anterior. */
export function FormularioMes({
  informe,
  periodo,
  onGuardar,
  onSucio,
}: {
  informe: InformeConvenio;
  periodo: string;
  onGuardar: (datos: DatosMesConvenio) => Promise<boolean>;
  onSucio: (sucio: boolean) => void;
}) {
  const { datos: convenio, datosMes, mesGuardado } = informe;
  const [datos, setDatos] = useState(datosMes);
  const [sucio, setSucio] = useState(false);
  const [guardando, setGuardando] = useState(false);

  function cambiar(parte: Partial<DatosMesConvenio>) {
    setDatos((d) => ({ ...d, ...parte }));
    setSucio(true);
    onSucio(true);
  }

  function cambiarFila(
    id: string,
    parte: Partial<DatosMesConvenio["filas"][number]>,
  ) {
    const actual = datos.filas.find((f) => f.id === id) ?? {
      id,
      programado: null,
      ejecutado: null,
    };
    cambiar({
      filas: [
        ...datos.filas.filter((f) => f.id !== id),
        { ...actual, ...parte },
      ],
    });
  }

  function cambiarObligacion(
    id: string,
    parte: Partial<DatosMesConvenio["obligaciones"][number]>,
  ) {
    const actual = datos.obligaciones.find((o) => o.id === id) ?? {
      id,
      actividades: "",
      soportes: "",
    };
    cambiar({
      obligaciones: [
        ...datos.obligaciones.filter((o) => o.id !== id),
        { ...actual, ...parte },
      ],
    });
  }

  async function guardar() {
    setGuardando(true);
    // Lo que se quitó del convenio tampoco se guarda en el mes.
    const filas = new Set(convenio.filas.map((f) => f.id));
    const obligaciones = new Set(convenio.obligaciones.map((o) => o.id));
    const ok = await onGuardar({
      ...datos,
      desembolsosPagados: Math.min(
        datos.desembolsosPagados,
        convenio.desembolsos.length,
      ),
      filas: datos.filas.filter((f) => filas.has(f.id)),
      obligaciones: datos.obligaciones.filter((o) => obligaciones.has(o.id)),
    });
    if (ok) {
      setSucio(false);
      onSucio(false);
    }
    setGuardando(false);
  }

  const subactividades = [
    ...new Set(convenio.filas.map((f) => f.subactividad)),
  ];
  const vacio = (texto: string) => (
    <p className="text-sm text-zinc-500">{texto}</p>
  );

  return (
    <div className="space-y-5">
      <Seccion titulo={`Estado de ejecución a ${periodo.toLowerCase()}`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo
            etiqueta="Avance físico (%)"
            tipo="numero"
            valor={datos.avanceFisico}
            onCambio={(v) =>
              cambiar({
                avanceFisico: v == null ? null : Math.min(Number(v), 100),
              })
            }
          />
          <div>
            <p className="mb-1 text-sm font-medium text-zinc-700">
              Desembolsos pagados
            </p>
            <SelectorDesplegable
              value={String(datos.desembolsosPagados)}
              onChange={(v) => cambiar({ desembolsosPagados: Number(v) })}
              opciones={[
                { id: "0", nombre: "Ninguno" },
                ...convenio.desembolsos.map((_, i) => ({
                  id: String(i + 1),
                  nombre: i === 0 ? "El N° 1" : `Hasta el N° ${i + 1}`,
                })),
              ]}
            />
            <p className="mt-1 text-xs text-zinc-500">
              De aquí sale el avance financiero.
            </p>
          </div>
        </div>
      </Seccion>

      <Seccion titulo="Otras filas de avance">
        {convenio.filas.length === 0
          ? vacio("Agrégalas primero en Datos del convenio.")
          : subactividades.map((sub) => (
              <div key={sub} className="mb-5">
                <p className="mb-2 text-sm font-semibold text-zinc-900">
                  {sub}
                </p>
                <div className="space-y-2">
                  {convenio.filas
                    .filter((f) => f.subactividad === sub)
                    .map((f) => {
                      const v = datos.filas.find((x) => x.id === f.id);
                      return (
                        <div
                          key={f.id}
                          className="grid items-end gap-3 rounded-xl bg-ruralia-teal-soft/30 p-3 sm:grid-cols-3"
                        >
                          <span className="text-sm text-zinc-800 sm:pb-2.5">
                            {f.nombre}
                          </span>
                          <Campo
                            etiqueta="Programado"
                            tipo="numero"
                            placeholder="0"
                            valor={v?.programado ?? null}
                            onCambio={(n) =>
                              cambiarFila(f.id, {
                                programado: n == null ? null : Number(n),
                              })
                            }
                          />
                          <Campo
                            etiqueta="Ejecutado"
                            tipo="numero"
                            placeholder="0"
                            valor={v?.ejecutado ?? null}
                            onCambio={(n) =>
                              cambiarFila(f.id, {
                                ejecutado: n == null ? null : Number(n),
                              })
                            }
                          />
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
      </Seccion>

      <Seccion titulo="Avance de las obligaciones">
        {convenio.obligaciones.length === 0
          ? vacio("Agrégalas primero en Datos del convenio.")
          : convenio.obligaciones.map((o, i) => {
              const v = datos.obligaciones.find((x) => x.id === o.id);
              return (
                <div
                  key={o.id}
                  className="mb-3 rounded-2xl border border-ruralia-teal-border bg-ruralia-teal-soft/30 p-4"
                >
                  <p className="mb-2 line-clamp-2 text-sm text-zinc-800">
                    <strong>{i + 1}.</strong> {o.texto}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Campo
                      etiqueta="Actividades realizadas"
                      tipo="area"
                      valor={v?.actividades ?? ""}
                      onCambio={(t) =>
                        cambiarObligacion(o.id, {
                          actividades: String(t ?? ""),
                        })
                      }
                    />
                    <Campo
                      etiqueta="Anexos y soportes"
                      tipo="area"
                      valor={v?.soportes ?? ""}
                      onCambio={(t) =>
                        cambiarObligacion(o.id, { soportes: String(t ?? "") })
                      }
                    />
                  </div>
                </div>
              );
            })}
      </Seccion>

      <BarraGuardar
        // Un mes heredado se puede guardar tal cual para dejarlo confirmado.
        sucio={sucio || !mesGuardado}
        guardando={guardando}
        texto={
          sucio
            ? "Hay cambios sin guardar."
            : mesGuardado
              ? "Todo guardado."
              : `${periodo} no se ha guardado. Si había un mes anterior, sus textos ya están puestos.`
        }
        onGuardar={() => void guardar()}
      />
    </div>
  );
}
