"use client";

import { useState } from "react";
import type { DatosConvenio, GeneralConvenio } from "@/lib/types";
import {
  BarraGuardar,
  Campo,
  ListaEditable,
  nuevoId,
  Seccion,
  type TipoCampo,
} from "./campos";

type CampoGeneral = Exclude<keyof GeneralConvenio, "modificatorios">;

const FECHA = "dd/mm/aaaa";
const GENERALES: [CampoGeneral, string, TipoCampo?, string?][] = [
  ["numero", "Convenio interadministrativo No.", "texto", "N°. CI-001-2025"],
  ["contratista", "Contratista"],
  ["nit", "NIT"],
  ["direccion", "Dirección"],
  ["bpin", "Código BPIN"],
  ["lugar", "Lugar de ejecución"],
  ["fechaSuscripcion", "Fecha de suscripción", "texto", FECHA],
  ["fechaInicio", "Fecha de inicio", "texto", FECHA],
  ["fechaFin", "Fecha de finalización", "texto", FECHA],
  ["plazo", "Plazo inicial de ejecución", "texto", "Dieciocho (18) meses"],
];
const PRESUPUESTO: [CampoGeneral, string, TipoCampo?, string?][] = [
  ["cdpNumero", "CDP: número"],
  ["cdpFecha", "CDP: fecha", "texto", FECHA],
  ["cdpValor", "CDP: valor", "dinero"],
  ["rpNumero", "Registro presupuestal: número"],
  ["rpFecha", "Registro presupuestal: fecha", "texto", FECHA],
  ["rpValor", "Registro presupuestal: valor", "dinero"],
  ["valorInicial", "Valor inicial del convenio", "dinero"],
  ["valorFinal", "Valor final del convenio", "dinero"],
  ["nombreAporte", "Nombre del aporte"],
  ["aporte", "Valor del aporte", "dinero"],
  ["nombreContrapartida", "Nombre de la contrapartida"],
  ["contrapartida", "Valor de la contrapartida", "dinero"],
  ["suspensionNumero", "Suspensión: número"],
  ["suspensionFecha", "Suspensión: fecha"],
  ["suspensionPeriodo", "Suspensión: periodo"],
  ["reinicio", "Reinicio No."],
];

/** Lo fijo del convenio: se llena una vez y sirve para todos los meses. */
export function FormularioConvenio({
  inicial,
  subactividades,
  onGuardar,
  onSucio,
}: {
  inicial: DatosConvenio;
  subactividades: string[];
  onGuardar: (datos: DatosConvenio) => Promise<boolean>;
  onSucio: (sucio: boolean) => void;
}) {
  const [datos, setDatos] = useState(inicial);
  const [sucio, setSucio] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function cambiar(parte: Partial<DatosConvenio>) {
    setDatos((d) => ({ ...d, ...parte }));
    setSucio(true);
    onSucio(true);
  }
  function cambiarGeneral(parte: Partial<GeneralConvenio>) {
    cambiar({ general: { ...datos.general, ...parte } });
  }

  async function guardar() {
    if (datos.filas.some((f) => !f.subactividad.trim() || !f.nombre.trim())) {
      setError("Cada fila de avance necesita subactividad y nombre.");
      return;
    }
    setError(null);
    setGuardando(true);
    if (await onGuardar(datos)) {
      setSucio(false);
      onSucio(false);
    }
    setGuardando(false);
  }

  const campos = (lista: typeof GENERALES) => (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {lista.map(([clave, etiqueta, tipo, placeholder]) => (
        <Campo
          key={clave}
          etiqueta={etiqueta}
          tipo={tipo}
          placeholder={placeholder}
          valor={datos.general[clave]}
          onCambio={(v) => cambiarGeneral({ [clave]: v })}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <Seccion titulo="Información del convenio">
        {campos(GENERALES)}
        <Campo
          className="mt-3"
          etiqueta="Objeto del convenio"
          tipo="area"
          valor={datos.general.objeto}
          onCambio={(v) => cambiarGeneral({ objeto: String(v ?? "") })}
        />
        <p className="mb-2 mt-4 text-sm font-medium text-zinc-700">
          Modificatorios y prórrogas
        </p>
        <ListaEditable
          filas={datos.general.modificatorios}
          columnas={[
            {
              clave: "nombre",
              etiqueta: "Nombre",
              placeholder: "Modificatorio No. 001",
            },
            { clave: "detalle", etiqueta: "Detalle", ancho: "sm:col-span-4" },
          ]}
          titulo={(i) => `Modificatorio ${i + 1}`}
          textoAgregar="Agregar modificatorio"
          nueva={() => ({ nombre: "", detalle: "" })}
          onCambio={(modificatorios) => cambiarGeneral({ modificatorios })}
        />
      </Seccion>

      <Seccion
        titulo="Presupuesto y valores"
        ayuda="Escribe los valores solo con números; en la tabla salen también en letras."
      >
        {campos(PRESUPUESTO)}
      </Seccion>

      <Seccion
        titulo="Pólizas"
        ayuda="Una fila por amparo. Las de la misma compañía y número se juntan en la tabla."
      >
        {(["RESPONSABILIDAD", "CUMPLIMIENTO"] as const).map((tipo) => (
          <div key={tipo} className="mb-4">
            <p className="mb-2 text-sm font-medium text-zinc-700">
              {tipo === "RESPONSABILIDAD"
                ? "Responsabilidad extracontractual"
                : "Cumplimiento contractual"}
            </p>
            <ListaEditable
              filas={datos.polizas.filter((p) => p.tipo === tipo)}
              columnas={[
                { clave: "compania", etiqueta: "Compañía" },
                { clave: "numero", etiqueta: "No. de póliza" },
                { clave: "anexo", etiqueta: "No. de anexo" },
                {
                  clave: "amparo",
                  etiqueta: "Amparo",
                  ancho: "sm:col-span-3",
                },
                {
                  clave: "valor",
                  etiqueta: "Valor",
                  tipo: "dinero",
                  ancho: "sm:col-span-3",
                },
                {
                  clave: "desde",
                  etiqueta: "Vigencia desde",
                  placeholder: FECHA,
                  ancho: "sm:col-span-3",
                },
                {
                  clave: "hasta",
                  etiqueta: "Vigencia hasta",
                  placeholder: FECHA,
                  ancho: "sm:col-span-3",
                },
              ]}
              titulo={(i) => `Amparo ${i + 1}`}
              textoAgregar="Agregar amparo"
              nueva={() => {
                // Casi siempre es otro amparo de la misma póliza.
                const ultima = datos.polizas
                  .filter((p) => p.tipo === tipo)
                  .at(-1);
                return {
                  tipo,
                  compania: ultima?.compania ?? "",
                  numero: ultima?.numero ?? "",
                  anexo: ultima?.anexo ?? "",
                  amparo: "",
                  valor: null,
                  desde: ultima?.desde ?? "",
                  hasta: ultima?.hasta ?? "",
                };
              }}
              onCambio={(filas) =>
                cambiar({
                  polizas: [
                    ...datos.polizas.filter((p) => p.tipo !== tipo),
                    ...filas,
                  ],
                })
              }
            />
          </div>
        ))}
      </Seccion>

      <Seccion titulo="Localización específica">
        <ListaEditable
          filas={datos.municipios}
          columnas={[
            { clave: "nombre", etiqueta: "Nombre", ancho: "sm:col-span-3" },
            {
              clave: "clasificacion",
              etiqueta: "Clasificación",
              ancho: "sm:col-span-3",
            },
            {
              clave: "latitud",
              etiqueta: "Latitud",
              placeholder: "9°34'59\" N",
              ancho: "sm:col-span-3",
            },
            {
              clave: "longitud",
              etiqueta: "Longitud",
              placeholder: "74°49'59\" O",
              ancho: "sm:col-span-3",
            },
          ]}
          titulo={(i) => `Municipio ${i + 1}`}
          textoAgregar="Agregar municipio"
          nueva={() => ({
            nombre: "",
            clasificacion: "Municipio",
            latitud: "",
            longitud: "",
          })}
          onCambio={(municipios) => cambiar({ municipios })}
        />
      </Seccion>

      <Seccion
        titulo="Otras filas de avance"
        ayuda="Lo que no sale de jornadas: laboratorio, abono, material vegetal, insumos y predios demostrativos. Lo programado y ejecutado se llena cada mes en Datos del mes."
      >
        <ListaEditable
          filas={datos.filas}
          columnas={[
            {
              clave: "subactividad",
              etiqueta: "Subactividad",
              ancho: "sm:col-span-6",
              placeholder: "Elige una del Plan o escribe otra",
              sugerencias: subactividades,
            },
            {
              clave: "nombre",
              etiqueta: "Fila",
              placeholder: "Análisis de laboratorio",
            },
            {
              clave: "anterior",
              etiqueta: "Acumulado anterior",
              tipo: "numero",
            },
            { clave: "total", etiqueta: "Total del convenio", tipo: "numero" },
          ]}
          titulo={(i) => datos.filas[i].nombre || `Fila ${i + 1}`}
          textoAgregar="Agregar fila"
          nueva={() => ({
            id: nuevoId(),
            subactividad: datos.filas.at(-1)?.subactividad ?? "",
            nombre: "",
            anterior: null,
            total: null,
          })}
          onCambio={(filas) => cambiar({ filas })}
        />
      </Seccion>

      <Seccion
        titulo="Obligaciones contractuales"
        ayuda="Solo el texto de cada obligación. Lo realizado se llena en Datos del mes."
      >
        <ListaEditable
          filas={datos.obligaciones}
          columnas={[
            {
              clave: "texto",
              etiqueta: "Obligación",
              tipo: "area",
              ancho: "sm:col-span-6",
            },
          ]}
          titulo={(i) => `Obligación ${i + 1}`}
          textoAgregar="Agregar obligación"
          nueva={() => ({ id: nuevoId(), texto: "" })}
          onCambio={(obligaciones) => cambiar({ obligaciones })}
        />
      </Seccion>

      <Seccion
        titulo="Desembolsos"
        ayuda="En orden. Los porcentajes y el avance financiero se calculan solos."
      >
        <ListaEditable
          filas={datos.desembolsos}
          columnas={[{ clave: "valor", etiqueta: "Valor", tipo: "dinero" }]}
          titulo={(i) => `Desembolso N° ${i + 1}`}
          textoAgregar="Agregar desembolso"
          nueva={() => ({ valor: null })}
          onCambio={(desembolsos) => cambiar({ desembolsos })}
        />
      </Seccion>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <BarraGuardar
        sucio={sucio}
        guardando={guardando}
        texto={sucio ? "Hay cambios sin guardar." : "Todo guardado."}
        onGuardar={() => void guardar()}
      />
    </div>
  );
}
