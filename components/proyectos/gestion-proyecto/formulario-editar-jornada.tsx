"use client";

import { useEffect, useState } from "react";
import {
  SelectorLugarJornada,
  type TipoLugarJornada,
} from "./selector-lugar-jornada";
import {
  AsignacionJornada,
  destinoInicialAsignacion,
  errorAsignacionJornada,
  type DestinoAsignacionJornada,
} from "./asignacion-jornada";
import {
  fechaFueraDeProyecto,
  SelectorFechaJornada,
} from "@/components/ui/selector-fecha-jornada";
import { listarCatalogoFormulariosJornada } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type {
  ActividadPlan,
  Geocerca,
  Jornada,
  MunicipioResumen,
  PlantillaFormularioCatalogo,
  TipoJornada,
  VeredaResumen,
} from "@/lib/types";
import { SelectorMetaPlan } from "./selector-meta-plan";
import {
  claveDesdeJornada,
  resolverSeleccionFormulario,
  SelectorFormularioJornada,
} from "./selector-formulario-jornada";

interface FormularioEditarJornadaProps {
  jornada: Jornada;
  municipios: MunicipioResumen[];
  veredas: VeredaResumen[];
  geocercas: Geocerca[];
  actividadesPlan: ActividadPlan[];
  beneficiarios?: { id: string; nombre: string; subtitulo?: string }[];
  buscarBeneficiarios?: (
    termino: string,
  ) => Promise<{ id: string; nombre: string; subtitulo?: string }[]>;
  hayBeneficiarios?: boolean;
  asociaciones?: { id: string; nombre: string }[];
  fechaInicioProyecto?: string;
  fechaFinProyecto?: string;
  enviando: boolean;
  tamanoGrupo?: number;
  onSubmit: (datos: {
    fecha: string;
    municipioId?: string | null;
    veredaId?: string | null;
    geocercaId?: string | null;
    nombre?: string;
    observaciones?: string;
    metaId: string;
    tipo: TipoJornada;
    plantillaFormularioId?: string | null;
    beneficiarioIds: string[];
    asociacionIds: string[];
  }) => Promise<void>;
  onCancelar: () => void;
}

function fechaParaInput(fecha: string) {
  return fecha.slice(0, 10);
}

export function FormularioEditarJornada({
  jornada,
  municipios,
  veredas,
  geocercas,
  actividadesPlan,
  beneficiarios = [],
  buscarBeneficiarios,
  hayBeneficiarios,
  asociaciones = [],
  fechaInicioProyecto,
  fechaFinProyecto,
  enviando,
  tamanoGrupo = 1,
  onSubmit,
  onCancelar,
}: FormularioEditarJornadaProps) {
  const { token } = useAuth();
  const [nombre, setNombre] = useState(jornada.nombre ?? "");
  const [fecha, setFecha] = useState(fechaParaInput(jornada.fecha));
  // Reprogramar solo mientras no haya trabajo de campo; después es un cambio
  // excepcional del administrador (el backend también lo valida).
  const fechaBloqueada =
    jornada.estado !== "PLANIFICADA" || Boolean(jornada.fechaCambiadaEn);
  const [tipoLugar, setTipoLugar] = useState<TipoLugarJornada>(
    jornada.geocerca?.id
      ? "geocerca"
      : jornada.vereda?.id && !jornada.municipio?.id
        ? "vereda"
        : "municipio",
  );
  const [municipioId, setMunicipioId] = useState(
    jornada.municipio?.id ?? municipios[0]?.id ?? "",
  );
  const [veredaId, setVeredaId] = useState(jornada.vereda?.id ?? "");
  const [geocercaId, setGeocercaId] = useState(
    jornada.geocerca?.id ?? geocercas[0]?.id ?? "",
  );
  const [observaciones, setObservaciones] = useState(
    jornada.observaciones ?? "",
  );
  const [metaId, setMetaId] = useState(jornada.meta?.id ?? "");
  const [claveFormulario, setClaveFormulario] = useState(
    claveDesdeJornada(jornada),
  );
  const [plantillas, setPlantillas] = useState<PlantillaFormularioCatalogo[]>(
    [],
  );
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const beneficiariosIniciales = jornada.beneficiarios?.map((b) => b.id) ?? [];
  const asociacionesIniciales = jornada.asociaciones?.map((a) => a.id) ?? [];
  const [destino, setDestino] = useState<DestinoAsignacionJornada>(
    destinoInicialAsignacion(beneficiariosIniciales, asociacionesIniciales),
  );
  const [beneficiarioIds, setBeneficiarioIds] = useState<string[]>(
    beneficiariosIniciales,
  );
  const [asociacionIds, setAsociacionIds] = useState<string[]>(
    asociacionesIniciales,
  );

  useEffect(() => {
    if (!token) return;
    void listarCatalogoFormulariosJornada(token)
      .then((lista) => {
        if (
          jornada.plantillaFormulario &&
          !lista.some((p) => p.id === jornada.plantillaFormulario?.id)
        ) {
          setPlantillas([
            {
              id: jornada.plantillaFormulario.id,
              nombre: jornada.plantillaFormulario.nombre,
              tipoPlantilla:
                jornada.plantillaFormulario.tipoPlantilla ?? "INDIVIDUAL",
              version: jornada.plantillaFormulario.version ?? 1,
            },
            ...lista,
          ]);
          return;
        }
        setPlantillas(lista);
      })
      .catch(() => setPlantillas([]));
  }, [token, jornada.plantillaFormulario]);

  async function manejarSubmit(evento: React.FormEvent) {
    evento.preventDefault();
    setErrorLocal(null);

    if (!fecha) {
      setErrorLocal("La fecha es obligatoria");
      return;
    }
    if (tipoLugar === "municipio" && !municipioId) {
      setErrorLocal("Selecciona el municipio de la jornada");
      return;
    }
    if (tipoLugar === "vereda" && !veredaId) {
      setErrorLocal("Selecciona la vereda de la jornada");
      return;
    }
    if (tipoLugar === "geocerca" && !geocercaId) {
      setErrorLocal("Selecciona la geocerca de la jornada");
      return;
    }

    const errorFecha = fechaFueraDeProyecto(
      fecha,
      fechaInicioProyecto,
      fechaFinProyecto,
    );
    if (errorFecha) {
      setErrorLocal(errorFecha);
      return;
    }

    if (!metaId) {
      setErrorLocal(
        "Debes seleccionar la meta del plan (Actividad → Subactividad → Proceso → Meta)",
      );
      return;
    }

    const errorAsignacion = errorAsignacionJornada(
      destino,
      beneficiarioIds,
      asociacionIds,
    );
    if (errorAsignacion) {
      setErrorLocal(errorAsignacion);
      return;
    }

    const seleccion = resolverSeleccionFormulario(claveFormulario, plantillas);
    await onSubmit({
      fecha,
      municipioId: tipoLugar === "municipio" ? municipioId : null,
      veredaId: tipoLugar === "geocerca" ? null : veredaId || null,
      geocercaId: tipoLugar === "geocerca" ? geocercaId : null,
      nombre: nombre.trim(),
      observaciones: observaciones.trim() || undefined,
      metaId,
      tipo: seleccion.tipo,
      plantillaFormularioId: seleccion.plantillaFormularioId,
      beneficiarioIds: destino === "beneficiario" ? beneficiarioIds : [],
      asociacionIds: destino === "asociacion" ? asociacionIds : [],
    });
  }

  return (
    <form onSubmit={(e) => void manejarSubmit(e)} className="mt-4 space-y-4">
      {tamanoGrupo > 1 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Esta jornada pertenece a un grupo de {tamanoGrupo} jornadas. Los
          cambios de fecha, meta, lugar, nombre, formulario y observaciones se
          aplicarán a todas; la asignación solo cambia en esta.
        </p>
      ) : null}

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">
          Nombre de identificación
        </label>
        <input
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={200}
          placeholder="Ej: Jornada 1"
          className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none transition hover:border-ruralia-teal-border focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
        />
        <p className="mt-1 text-xs text-zinc-500">
          Opcional. Déjalo vacío para quitar el nombre.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">
          Fecha *
        </label>
        <SelectorFechaJornada
          required
          value={fecha}
          onChange={setFecha}
          fechaInicioProyecto={fechaInicioProyecto}
          fechaFinProyecto={fechaFinProyecto}
          disabled={enviando || fechaBloqueada}
        />
        {fechaBloqueada ? (
          <p className="mt-1 text-xs text-zinc-500">
            Ya tiene trabajo de campo registrado: la fecha solo la cambia un
            administrador con &quot;Cambiar fecha&quot;.
          </p>
        ) : null}
      </div>

      <SelectorLugarJornada
        tipo={tipoLugar}
        onTipo={setTipoLugar}
        municipios={municipios}
        veredas={veredas}
        geocercas={geocercas}
        municipioId={municipioId}
        veredaId={veredaId}
        geocercaId={geocercaId}
        onMunicipioId={setMunicipioId}
        onVeredaId={setVeredaId}
        onGeocercaId={setGeocercaId}
        disabled={enviando}
      />

      <AsignacionJornada
        beneficiarios={
          beneficiarios.length
            ? beneficiarios
            : (jornada.beneficiarios ?? []).map((b) => ({
                id: b.id,
                nombre: b.nombre,
              }))
        }
        buscarBeneficiarios={buscarBeneficiarios}
        hayBeneficiarios={hayBeneficiarios}
        asociaciones={asociaciones}
        destino={destino}
        beneficiarioIds={beneficiarioIds}
        asociacionIds={asociacionIds}
        disabled={enviando}
        onDestino={(siguiente) => {
          setDestino(siguiente);
          if (siguiente === "beneficiario") setAsociacionIds([]);
          else setBeneficiarioIds([]);
        }}
        onBeneficiarioIds={setBeneficiarioIds}
        onAsociacionIds={setAsociacionIds}
      />

      <div className="space-y-3 rounded-2xl border border-ruralia-teal-border bg-white p-4">
        <p className="text-sm font-medium text-zinc-800">Meta del plan *</p>
        <SelectorMetaPlan
          actividadesPlan={actividadesPlan}
          metaId={metaId}
          onChange={setMetaId}
          disabled={enviando}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700">
          Observaciones
        </label>
        <textarea
          rows={2}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none transition hover:border-ruralia-teal-border focus:border-ruralia-teal focus:ring-2 focus:ring-ruralia-teal/20"
        />
      </div>

      <SelectorFormularioJornada
        value={claveFormulario}
        onChange={setClaveFormulario}
        plantillas={plantillas}
        disabled={enviando}
      />

      {errorLocal ? <p className="text-sm text-red-600">{errorLocal}</p> : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-xl bg-ruralia-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {enviando ? "Guardando..." : "Guardar cambios"}
        </button>
        <button
          type="button"
          disabled={enviando}
          onClick={onCancelar}
          className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700"
        >
          Cancelar edición
        </button>
      </div>
    </form>
  );
}
