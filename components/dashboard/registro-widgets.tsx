"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  LineChart as IconoTendencia,
  Map,
  MapPinned,
  Sparkles,
  Sprout,
  Users,
} from "lucide-react";
import { GraficaEstadoGrupos } from "@/components/metricas/grafica-estado-grupos";
import { GraficaLineas } from "@/components/metricas/grafica-lineas";
import { GraficaTendencia } from "@/components/metricas/grafica-tendencia";
import { MetasRiesgo } from "@/components/metricas/metas-riesgo";
import { MapaJornadasPeriodo } from "@/components/metricas/territorio-jornadas";
import {
  TarjetaJornadas,
  type CampoTarjetaJornadas,
} from "@/components/metricas/tarjetas-jornadas";
import { useFiltroDashboard } from "@/components/dashboard/filtro-dashboard-context";
import { ListaAgentesEficientes } from "@/components/evaluaciones/lista-agentes-eficientes";
import { GraficaActividadMensual } from "@/components/dashboard/grafica-actividad-mensual";
import { GraficaProgresoProyectos } from "@/components/dashboard/grafica-progreso-proyectos";
import { MapaCoberturaVeredas } from "@/components/dashboard/mapa-cobertura-veredas";
import { MedidorCircular } from "@/components/dashboard/medidor-circular";
import { MetricaNumerica } from "@/components/dashboard/metrica-numerica";
import { TablaJornadasRecientes } from "@/components/dashboard/tabla-jornadas-recientes";
import {
  ListaProyectosRecientes,
  TarjetaKpi,
} from "@/components/dashboard/tarjeta-kpi";
import { Spinner } from "@/components/ui/modal";
import {
  obtenerActividadMensualDashboard,
  obtenerCumplimientoDashboard,
  obtenerCumplimientoEquipoDashboard,
  obtenerJornadasRecientesDashboard,
  obtenerKpisDashboard,
  obtenerMapaCoberturaDashboard,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type {
  ProductividadPersona,
  SerieMensualDashboard,
  VeredaCobertura,
} from "@/lib/types";

/**
 * Varios widgets (los 4 KPI, progreso y proyectos recientes) leen el mismo
 * /dashboard/resumen. Se comparte la petición en curso durante unos segundos
 * para que el backend no calcule el resumen varias veces a la vez.
 * (Objeto y no Map: el icono `Map` de Lucide oculta el Map global aquí.)
 */
const VIGENCIA_KPIS_MS = 5_000;
const kpisCompartidos: Record<
  string,
  { promesa: ReturnType<typeof obtenerKpisDashboard>; en: number }
> = {};

function obtenerKpisCompartidos(token: string, proyectoId?: string) {
  const clave = `${token}|${proyectoId ?? ""}`;
  const previo = kpisCompartidos[clave];
  if (previo && Date.now() - previo.en < VIGENCIA_KPIS_MS) {
    return previo.promesa;
  }
  const promesa = obtenerKpisDashboard(token, proyectoId);
  kpisCompartidos[clave] = { promesa, en: Date.now() };
  promesa.catch(() => {
    if (kpisCompartidos[clave]?.promesa === promesa) {
      delete kpisCompartidos[clave];
    }
  });
  return promesa;
}

/**
 * Hook genérico para que cada widget pida su propio dato de forma autocontenida,
 * en vez de depender del blob /dashboard completo.
 */
function useDatoWidget<T>(
  cargar: (token: string) => Promise<T>,
  deps: unknown[] = [],
) {
  const { token } = useAuth();
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!token) return;
    let vivo = true;
    setCargando(true);
    setError(false);
    cargar(token)
      .then((res) => {
        if (!vivo) return;
        setDatos(res);
        setError(false);
      })
      .catch(() => {
        if (vivo) setError(true);
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, ...deps]);

  return { datos, cargando, error };
}

function EstadoCargaWidget({
  cargando,
  error,
  children,
}: {
  cargando: boolean;
  error: boolean;
  children: React.ReactNode;
}) {
  if (cargando) return <Spinner className="py-8" />;
  if (error) {
    return (
      <p className="text-sm text-red-600">
        No se pudo cargar la información de este widget.
      </p>
    );
  }
  return <>{children}</>;
}

type CampoKpiNumerico =
  | "proyectosActivos"
  | "totalProyectos"
  | "jornadasRegistradas"
  | "agentesEnCampo";

function WidgetKpisResumen({ campo }: { campo: CampoKpiNumerico }) {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget(
    (token) => obtenerKpisCompartidos(token, proyectoId || undefined),
    [proyectoId],
  );
  const etiquetas = proyectoId ? ETIQUETAS_KPI_PROYECTO : ETIQUETAS_KPI;
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      {datos ? (
        <TarjetaKpi
          etiqueta={etiquetas[campo].etiqueta}
          valor={datos[campo]}
          descripcion={etiquetas[campo].descripcion}
          destacado={campo === "proyectosActivos"}
        />
      ) : null}
    </EstadoCargaWidget>
  );
}

const ETIQUETAS_KPI: Record<
  CampoKpiNumerico,
  { etiqueta: string; descripcion: string }
> = {
  proyectosActivos: {
    etiqueta: "Proyectos activos",
    descripcion: "En ejecución actualmente",
  },
  totalProyectos: {
    etiqueta: "Total proyectos",
    descripcion: "Todos los estados",
  },
  jornadasRegistradas: {
    etiqueta: "Jornadas de campo",
    descripcion: "Actividades registradas",
  },
  agentesEnCampo: {
    etiqueta: "Agentes en campo",
    descripcion: "Técnicos con jornadas registradas",
  },
};

const ETIQUETAS_KPI_PROYECTO: Record<
  CampoKpiNumerico,
  { etiqueta: string; descripcion: string }
> = {
  proyectosActivos: {
    etiqueta: "En ejecución",
    descripcion: "1 si este proyecto está activo",
  },
  totalProyectos: {
    etiqueta: "Proyectos en vista",
    descripcion: "Filtro actual",
  },
  jornadasRegistradas: {
    etiqueta: "Jornadas de campo",
    descripcion: "De este proyecto",
  },
  agentesEnCampo: {
    etiqueta: "Agentes en campo",
    descripcion: "Técnicos con jornadas en este proyecto",
  },
};

/**
 * Los 4 indicadores de cumplimiento operativo son un único widget: siempre se
 * calculan y muestran juntos, no tiene sentido dejarlos como piezas sueltas.
 */
function WidgetCumplimientoOperativo() {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget(
    (token) => obtenerCumplimientoDashboard(token, proyectoId || undefined),
    [proyectoId],
  );
  const filtrado = Boolean(proyectoId);
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      {datos ? (
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          <MedidorCircular
            valor={datos.cumplimientoPlan}
            etiqueta="Avance del plan"
            subetiqueta={
              filtrado ? "De este proyecto" : "Promedio proyectos activos"
            }
          />
          <MedidorCircular
            valor={datos.coberturaTerritorial}
            etiqueta="Cobertura territorial"
            subetiqueta="Veredas con jornada registrada"
            color="#0d9488"
          />
          <MedidorCircular
            valor={datos.jornadasConEvidencia}
            etiqueta="Jornadas con evidencia"
            subetiqueta="Completadas con foto adjunta"
            color="#356960"
          />
          <MetricaNumerica
            valor={datos.jornadasMesActual}
            etiqueta="Jornadas del mes"
            subetiqueta="Periodo calendario actual"
          />
        </div>
      ) : null}
    </EstadoCargaWidget>
  );
}

function WidgetAgentesEficientes() {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget<ProductividadPersona[]>(
    (token) =>
      obtenerCumplimientoEquipoDashboard(token, {
        proyectoId: proyectoId || undefined,
      }),
    [proyectoId],
  );
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      {datos && datos.length > 0 ? (
        <>
          <ListaAgentesEficientes personas={datos} limite={6} />
          <Link
            href={
              proyectoId
                ? `/evaluaciones?proyectoId=${encodeURIComponent(proyectoId)}`
                : "/evaluaciones"
            }
            className="mt-4 inline-block text-sm font-semibold text-ruralia-teal-text hover:underline"
          >
            Ver módulo Evaluaciones →
          </Link>
        </>
      ) : (
        <p className="text-sm text-zinc-500">
          Sin datos de eficiencia todavía.
        </p>
      )}
    </EstadoCargaWidget>
  );
}

function WidgetActividadMensual() {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget<SerieMensualDashboard[]>(
    (token) =>
      obtenerActividadMensualDashboard(token, 6, proyectoId || undefined),
    [proyectoId],
  );
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      {datos ? <GraficaActividadMensual datos={datos} /> : null}
    </EstadoCargaWidget>
  );
}

function WidgetProgresoProyectos() {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget(
    (token) => obtenerKpisCompartidos(token, proyectoId || undefined),
    [proyectoId],
  );
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      {datos ? (
        <GraficaProgresoProyectos
          datos={datos.proyectosRecientes.map((p) => ({
            proyectoId: p.id,
            nombre: p.nombre,
            tipo: p.tipo,
            progresoPorcentaje: p.progresoPorcentaje ?? 0,
            conteoBeneficiarios: p.conteoBeneficiarios ?? 0,
          }))}
        />
      ) : null}
    </EstadoCargaWidget>
  );
}

function WidgetMapaCobertura() {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget<VeredaCobertura[]>(
    (token) => obtenerMapaCoberturaDashboard(token, proyectoId || undefined),
    [proyectoId],
  );
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      <MapaCoberturaVeredas veredas={datos ?? []} />
    </EstadoCargaWidget>
  );
}

function WidgetProyectosRecientes() {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget(
    (token) => obtenerKpisCompartidos(token, proyectoId || undefined),
    [proyectoId],
  );
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      {datos ? (
        <ListaProyectosRecientes proyectos={datos.proyectosRecientes} />
      ) : null}
    </EstadoCargaWidget>
  );
}

function WidgetJornadasRecientes() {
  const { proyectoId } = useFiltroDashboard();
  const { datos, cargando, error } = useDatoWidget(
    (token) =>
      obtenerJornadasRecientesDashboard(token, 5, proyectoId || undefined),
    [proyectoId],
  );
  return (
    <EstadoCargaWidget cargando={cargando} error={error}>
      <TablaJornadasRecientes jornadas={datos ?? []} />
    </EstadoCargaWidget>
  );
}

/** Icono por widget para el marco de sección (widgets tipo GRAFICA/MAPA/LISTA). */
export const ICONO_WIDGET: Record<string, typeof Activity> = {
  "medidor.cumplimiento_operativo": Activity,
  "lista.agentes_eficientes": Users,
  "mapa.cobertura_veredas": Map,
  "grafica.jornadas_estado": BarChart3,
  "grafica.lineas_productivas": Sprout,
  "lista.metas_riesgo": AlertTriangle,
  "grafica.tendencia": IconoTendencia,
  "mapa.jornadas": MapPinned,
};

/**
 * Widgets agregados con el rediseño de métricas (diciembre 2026). Llevan la
 * etiqueta "Nuevo" en el dashboard y en Configuración para distinguirlos.
 */
export const WIDGETS_NUEVOS = new Set([
  "kpi.jornadas_realizadas",
  "kpi.jornadas_aprobadas",
  "kpi.jornadas_en_revision",
  "kpi.jornadas_devueltas",
  "grafica.jornadas_estado",
  "grafica.lineas_productivas",
  "lista.metas_riesgo",
  "grafica.tendencia",
  "mapa.jornadas",
]);

/** Etiqueta "Nuevo" para widgets recién agregados. */
export function EtiquetaNuevo() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-ruralia-teal px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
      <Sparkles className="h-3 w-3" />
      Nuevo
    </span>
  );
}

function WidgetTarjetaJornadas({ campo }: { campo: CampoTarjetaJornadas }) {
  const { proyectoId, periodo } = useFiltroDashboard();
  return (
    <div className="relative h-full">
      <span className="absolute right-3 top-3 z-10">
        <EtiquetaNuevo />
      </span>
      <TarjetaJornadas
        campo={campo}
        periodo={periodo}
        proyectoId={proyectoId || undefined}
      />
    </div>
  );
}

function WidgetJornadasEstado() {
  const { proyectoId, periodo } = useFiltroDashboard();
  return (
    <GraficaEstadoGrupos
      periodo={periodo}
      proyectoId={proyectoId || undefined}
    />
  );
}

function WidgetLineasProductivas() {
  const { proyectoId, periodo } = useFiltroDashboard();
  return (
    <GraficaLineas periodo={periodo} proyectoId={proyectoId || undefined} />
  );
}

function WidgetMetasRiesgo() {
  const { proyectoId } = useFiltroDashboard();
  return <MetasRiesgo proyectoId={proyectoId || undefined} limite={6} />;
}

function WidgetMapaJornadas() {
  const { proyectoId, periodo } = useFiltroDashboard();
  return (
    <MapaJornadasPeriodo
      periodo={periodo}
      proyectoId={proyectoId || undefined}
    />
  );
}

function WidgetTendencia() {
  const { proyectoId } = useFiltroDashboard();
  return <GraficaTendencia proyectoId={proyectoId || undefined} />;
}

/** Registro clave del catálogo → componente autocontenido. */
export const REGISTRO_WIDGETS: Record<string, React.ComponentType> = {
  "kpi.jornadas_realizadas": () => <WidgetTarjetaJornadas campo="realizadas" />,
  "kpi.jornadas_aprobadas": () => <WidgetTarjetaJornadas campo="aprobadas" />,
  "kpi.jornadas_en_revision": () => (
    <WidgetTarjetaJornadas campo="enRevision" />
  ),
  "kpi.jornadas_devueltas": () => (
    <WidgetTarjetaJornadas campo="enCorreccion" />
  ),
  "grafica.jornadas_estado": WidgetJornadasEstado,
  "grafica.lineas_productivas": WidgetLineasProductivas,
  "lista.metas_riesgo": WidgetMetasRiesgo,
  "grafica.tendencia": WidgetTendencia,
  "mapa.jornadas": WidgetMapaJornadas,
  "kpi.proyectos_activos": () => <WidgetKpisResumen campo="proyectosActivos" />,
  "kpi.total_proyectos": () => <WidgetKpisResumen campo="totalProyectos" />,
  "kpi.jornadas_registradas": () => (
    <WidgetKpisResumen campo="jornadasRegistradas" />
  ),
  "kpi.agentes_en_campo": () => <WidgetKpisResumen campo="agentesEnCampo" />,
  "medidor.cumplimiento_operativo": WidgetCumplimientoOperativo,
  "lista.agentes_eficientes": WidgetAgentesEficientes,
  "grafica.actividad_mensual": WidgetActividadMensual,
  "grafica.progreso_proyectos": WidgetProgresoProyectos,
  "mapa.cobertura_veredas": WidgetMapaCobertura,
  "tabla.proyectos_recientes": WidgetProyectosRecientes,
  "tabla.jornadas_recientes": WidgetJornadasRecientes,
};
