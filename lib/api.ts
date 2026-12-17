import { firebaseConfigurado, obtenerAuth } from "@/lib/firebase";
import type {
  ResumenJornadas,
  AnalisisVeredasPdet,
  CatalogoVeredasPdet,
  DestinoVinculo,
  DestinosVinculo,
  DetalleJornadaLineaBase,
  EstadoLineaBase,
  EstadoLineaBaseProyecto,
  FaseFormulario,
  FilaBeneficiarioLineaBase,
  FilaPreviewPdet,
  MapeoVeredasPdet,
  PaginaBeneficiariosLineaBase,
  ResultadoAsignacionLineaBase,
  TotalesImportacionPdet,
  VeredaPdet,
  TipoCampoBeneficiario,
  AdministracionLineasProductivas,
  LineaProductiva,
  LineaProductivaProyecto,
  ResultadoUnificarLineas,
  ActividadPlan,
  ActualizarPlantillaFormularioPayload,
  ActualizarProyectoPayload,
  ActualizarUsuarioPayload,
  ActualizarRolPayload,
  AsignacionAsociacionesPayload,
  AsignacionBeneficiariosPayload,
  AsignacionPersonalPayload,
  AsignacionPlantillasProceso,
  AsignacionTerritoriosPayload,
  Asociacion,
  ActualizarAsociacionPayload,
  ActualizarBeneficiarioPayload,
  AuditLogItem,
  AvancePeriodo,
  BandejaAprobacion,
  Beneficiario,
  RespuestaTerritorioBeneficiarios,
  BeneficiarioResumen,
  EstadoFiltroBeneficiario,
  UsoBeneficiario,
  CompletarNodoPayload,
  ContadoresAprobacion,
  CrearActividadPayload,
  CrearAsociacionPayload,
  CrearBeneficiarioPayload,
  CrearJornadaPayload,
  CrearJornadasResultado,
  ActualizarJornadaPayload,
  ActualizarAsistentePayload,
  CrearAsistentePayload,
  GuardarAsistenciaPayload,
  JornadaAsistente,
  CrearMetaPayload,
  CrearMetaPeriodoPayload,
  CrearPlantillaFormularioPayload,
  CrearProcesoPayload,
  CrearProyectoPayload,
  CrearRolPayload,
  CrearSubactividadPayload,
  CrearUsuarioPayload,
  CategoriaRechazo,
  DocumentoJornada,
  DocumentoExterno,
  ExpedienteProyecto,
  SubirDocumentoExternoPayload,
  EnviarFormularioPayload,
  EnvioFormularioResumen,
  EntidadRevisable,
  EstadisticasProyecto,
  ResumenProyecto,
  MiembroEquipoResumen,
  Jornada,
  KpisDashboard,
  DashboardCompleto,
  MedidoresCumplimiento,
  SerieMensualDashboard,
  VeredaCobertura,
  JornadaRecienteDashboard,
  ProyectoFiltroDashboard,
  WidgetDisponible,
  ConfiguracionDashboard,
  ItemPreferenciaDashboard,
  PlantillaDashboard,
  CrearPlantillaDashboardPayload,
  ActualizarPlantillaDashboardPayload,
  CompatibilidadRolWidget,
  AsignacionMeta,
  SugerenciaReparto,
  MetricasCoordinador,
  PersonaCampo,
  ResumenCuotasMeses,
  DatosConvenio,
  DatosMesConvenio,
  InformeConvenio,
  InformeMensual,
  MetricaJornadas,
  MetricaLineaProductiva,
  MetricaTendenciaMes,
  MetricaMetaRiesgo,
  MetricaAvanceMensual,
  MetricaTerritorio,
  ProductividadPersona,
  ProductividadUsuarioDetalle,
  UpsertAsignacionesMetaPayload,
  ResumenDesviaciones,
  ModuloPermisos,
  MetaPeriodoPlan,
  MetaPlan,
  OrdenProyecto,
  PlanProyecto,
  PlantillaFormulario,
  PlantillaFormularioCatalogo,
  ProcesoPlan,
  ProgresoProyecto,
  Proyecto,
  RespuestaFormularioDetalle,
  RespuestaPaginada,
  RolDetalle,
  SubactividadPlan,
  Usuario,
  Vereda,
  ResolverVeredaPayload,
  NodoTerritorial,
  ResultadoBusquedaTerritorial,
  CrearNodoTerritorialPayload,
  ActualizarNodoTerritorialPayload,
  EventoCronologia,
  FiltrosCronologia,
  ResumenCronologiaProyecto,
  Geocerca,
  CrearGeocercaPayload,
  ActualizarGeocercaPayload,
  ResultadoCargaMasivaBeneficiarios,
  ReemplazarBeneficiarioPayload,
  HistorialBeneficiarioProyecto,
  AnalisisExcelBeneficiarios,
  CambioDatoBeneficiario,
  CampoBeneficiario,
  DatosAdicionales,
  MapeoColumnasExcel,
  OrigenesAutocompletado,
  AutocompletadoJornada,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export class ErrorApi extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "ErrorApi";
  }
}

const MARGEN_RENOVACION_MS = 2 * 60 * 1000;

/** Lee `exp` del JWT en el navegador. No llama a ningún servidor. */
function tokenPorVencer(token: string): boolean {
  try {
    const parte = token.split(".")[1];
    if (!parte) return false;
    const json = JSON.parse(
      atob(parte.replace(/-/g, "+").replace(/_/g, "/")),
    ) as { exp?: number };
    if (typeof json.exp !== "number") return false;
    return json.exp * 1000 <= Date.now() + MARGEN_RENOVACION_MS;
  } catch {
    return false;
  }
}

async function renovarToken(forzar: boolean): Promise<string | null> {
  try {
    if (!firebaseConfigurado()) return null;
    const usuario = obtenerAuth().currentUser;
    if (!usuario) return null;
    return await usuario.getIdToken(forzar);
  } catch {
    return null;
  }
}

let ultimaRenovacionForzada = 0;

async function fetchConToken(
  token: string,
  url: string,
  init?: RequestInit,
): Promise<Response> {
  const enviar = (bearer: string) => {
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${bearer}`);
    return fetch(url, { ...init, headers });
  };

  let tokenEnvio = token;
  if (tokenPorVencer(token)) {
    const renovado = await renovarToken(false);
    if (renovado) tokenEnvio = renovado;
  }

  const respuesta = await enviar(tokenEnvio);
  if (respuesta.status !== 401) return respuesta;

  const ahora = Date.now();
  if (ahora - ultimaRenovacionForzada < 15_000) return respuesta;
  ultimaRenovacionForzada = ahora;
  const renovado = await renovarToken(true);
  if (!renovado || renovado === tokenEnvio) return respuesta;
  return enviar(renovado);
}

async function fetchConAuth<T>(
  ruta: string,
  token: string,
  init?: RequestInit,
): Promise<T> {
  const tieneBody = init?.body !== undefined;
  const respuesta = await fetchConToken(token, `${API_URL}${ruta}`, {
    ...init,
    headers: {
      ...(tieneBody ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    let mensaje = cuerpo || respuesta.statusText;
    try {
      const json = JSON.parse(cuerpo) as { message?: string | string[] };
      if (json.message) {
        mensaje = Array.isArray(json.message)
          ? json.message.join(" ")
          : json.message;
      }
    } catch {
      // el cuerpo no era JSON, se usa el texto crudo como mensaje
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }

  if (respuesta.status === 204) {
    return undefined as T;
  }

  return respuesta.json() as Promise<T>;
}

function construirQuery(
  params?: Record<string, string | number | boolean | undefined>,
) {
  if (!params) return "";
  const query = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== "") {
      query.set(clave, String(valor));
    }
  }
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

/** El API rechaza `limite` mayor a 100. Recorre las páginas y devuelve el listado completo. */
export async function listarTodasLasPaginas<T>(
  cargar: (pagina: number, limite: number) => Promise<RespuestaPaginada<T>>,
  limite = 100,
): Promise<T[]> {
  const primera = await cargar(1, limite);
  const totalPaginas = primera.totalPaginas ?? 1;
  if (totalPaginas <= 1) return primera.datos;
  const resto = await Promise.all(
    Array.from({ length: totalPaginas - 1 }, (_, indice) =>
      cargar(indice + 2, limite),
    ),
  );
  return [primera.datos, ...resto.map((pagina) => pagina.datos)].flat();
}

export async function obtenerUsuarioActual(token: string): Promise<Usuario> {
  return fetchConAuth<Usuario>("/autenticacion/yo", token);
}

/** Convierte rutas relativas del API (`subidas/...`) en URL absolutas; deja intactas las externas. */
export function urlPublicaArchivo(ruta: string): string {
  if (/^https?:\/\//i.test(ruta) || ruta.startsWith("data:")) return ruta;
  return `${API_URL}/${ruta.replace(/^\//, "")}`;
}

export async function subirFotoPerfil(
  token: string,
  archivo: File,
): Promise<Usuario> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  const respuesta = await fetchConToken(token, `${API_URL}/autenticacion/yo/foto`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    let mensaje = cuerpo || respuesta.statusText;
    try {
      const json = JSON.parse(cuerpo) as { message?: string | string[] };
      if (json.message) {
        mensaje = Array.isArray(json.message)
          ? json.message.join(" ")
          : json.message;
      }
    } catch {
      // texto crudo
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }
  return respuesta.json() as Promise<Usuario>;
}

export async function eliminarFotoPerfil(token: string): Promise<Usuario> {
  return fetchConAuth<Usuario>("/autenticacion/yo/foto", token, {
    method: "DELETE",
  });
}

export async function listarUsuarios(
  token: string,
  params?: {
    busqueda?: string;
    estaActivo?: boolean;
    pagina?: number;
    limite?: number;
  },
): Promise<RespuestaPaginada<Usuario>> {
  return fetchConAuth<RespuestaPaginada<Usuario>>(
    `/usuarios${construirQuery(params)}`,
    token,
  );
}

export async function obtenerUsuario(
  token: string,
  id: string,
): Promise<Usuario> {
  return fetchConAuth<Usuario>(`/usuarios/${id}`, token);
}

export async function crearUsuario(
  token: string,
  payload: CrearUsuarioPayload,
): Promise<Usuario> {
  return fetchConAuth<Usuario>("/usuarios", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarUsuario(
  token: string,
  id: string,
  payload: ActualizarUsuarioPayload,
): Promise<Usuario> {
  return fetchConAuth<Usuario>(`/usuarios/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export type TipoAlcanceTerritorial =
  | "REGION"
  | "DEPARTAMENTO"
  | "MUNICIPIO"
  | "VEREDA";

export interface AlcanceTerritorialItem {
  tipo: TipoAlcanceTerritorial;
  referenciaId: string;
  nombre?: string;
}

export async function listarAlcanceUsuario(
  token: string,
  usuarioId: string,
): Promise<AlcanceTerritorialItem[]> {
  return fetchConAuth<AlcanceTerritorialItem[]>(
    `/usuarios/${usuarioId}/alcance`,
    token,
  );
}

export async function guardarAlcanceUsuario(
  token: string,
  usuarioId: string,
  items: Array<{ tipo: TipoAlcanceTerritorial; referenciaId: string }>,
): Promise<AlcanceTerritorialItem[]> {
  return fetchConAuth<AlcanceTerritorialItem[]>(
    `/usuarios/${usuarioId}/alcance`,
    token,
    { method: "PUT", body: JSON.stringify({ items }) },
  );
}

export interface ProyectoAsignadoUsuario {
  id: string;
  nombre: string;
}

export async function listarProyectosUsuario(
  token: string,
  usuarioId: string,
): Promise<ProyectoAsignadoUsuario[]> {
  return fetchConAuth<ProyectoAsignadoUsuario[]>(
    `/usuarios/${usuarioId}/proyectos`,
    token,
  );
}

export async function guardarProyectosUsuario(
  token: string,
  usuarioId: string,
  proyectoIds: string[],
): Promise<ProyectoAsignadoUsuario[]> {
  return fetchConAuth<ProyectoAsignadoUsuario[]>(
    `/usuarios/${usuarioId}/proyectos`,
    token,
    { method: "PUT", body: JSON.stringify({ proyectoIds }) },
  );
}

export async function desactivarUsuario(
  token: string,
  id: string,
): Promise<Usuario> {
  return fetchConAuth<Usuario>(`/usuarios/${id}/desactivar`, token, {
    method: "POST",
  });
}

export async function reactivarUsuario(
  token: string,
  id: string,
): Promise<Usuario> {
  return fetchConAuth<Usuario>(`/usuarios/${id}/reactivar`, token, {
    method: "POST",
  });
}

export async function eliminarUsuario(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/usuarios/${id}`, token, { method: "DELETE" });
}

export async function listarRoles(token: string): Promise<RolDetalle[]> {
  return fetchConAuth<RolDetalle[]>("/roles", token);
}

export async function obtenerRol(
  token: string,
  id: string,
): Promise<RolDetalle> {
  return fetchConAuth<RolDetalle>(`/roles/${id}`, token);
}

export async function crearRol(
  token: string,
  payload: CrearRolPayload,
): Promise<RolDetalle> {
  return fetchConAuth<RolDetalle>("/roles", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarRol(
  token: string,
  id: string,
  payload: ActualizarRolPayload,
): Promise<RolDetalle> {
  return fetchConAuth<RolDetalle>(`/roles/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function eliminarRol(token: string, id: string): Promise<void> {
  return fetchConAuth<void>(`/roles/${id}`, token, { method: "DELETE" });
}

export async function clonarRol(
  token: string,
  id: string,
): Promise<RolDetalle> {
  return fetchConAuth<RolDetalle>(`/roles/${id}/clonar`, token, {
    method: "POST",
  });
}

export async function restablecerRolAValoresDeFabrica(
  token: string,
  id: string,
): Promise<RolDetalle> {
  return fetchConAuth<RolDetalle>(`/roles/${id}/restablecer`, token, {
    method: "POST",
  });
}

export async function listarPermisos(
  token: string,
): Promise<ModuloPermisos[]> {
  return fetchConAuth<ModuloPermisos[]>("/permisos", token);
}

export async function listarProyectos(
  token: string,
  params?: {
    estado?: string;
    busqueda?: string;
    personalId?: string;
    asociacionId?: string;
    veredaId?: string;
    orden?: OrdenProyecto;
    limite?: number;
    pagina?: number;
  },
): Promise<RespuestaPaginada<Proyecto>> {
  return fetchConAuth<RespuestaPaginada<Proyecto>>(
    `/proyectos${construirQuery(params)}`,
    token,
  );
}

export async function obtenerProyecto(
  token: string,
  id: string,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${id}`, token);
}

export async function crearProyecto(
  token: string,
  payload: CrearProyectoPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>("/proyectos", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarProyecto(
  token: string,
  id: string,
  payload: ActualizarProyectoPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function suspenderProyecto(
  token: string,
  id: string,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${id}`, token, {
    method: "DELETE",
  });
}

export async function eliminarProyecto(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/proyectos/${id}/permanente`, token, {
    method: "DELETE",
  });
}

export async function activarProyecto(
  token: string,
  id: string,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${id}/activar`, token, {
    method: "POST",
  });
}

export async function obtenerEstadisticasProyecto(
  token: string,
  id: string,
): Promise<EstadisticasProyecto> {
  return fetchConAuth<EstadisticasProyecto>(
    `/proyectos/${id}/estadisticas`,
    token,
  );
}

export async function obtenerResumenProyecto(
  token: string,
  id: string,
): Promise<ResumenProyecto> {
  return fetchConAuth<ResumenProyecto>(`/proyectos/${id}/resumen`, token);
}

/** `rolId = "sin-rol"` filtra al personal sin rol. */
export async function listarEquipoResumenProyecto(
  token: string,
  id: string,
  filtros: { rolId?: string } = {},
): Promise<MiembroEquipoResumen[]> {
  const params = new URLSearchParams();
  if (filtros.rolId) params.set("rolId", filtros.rolId);
  const qs = params.toString();
  return fetchConAuth<MiembroEquipoResumen[]>(
    `/proyectos/${id}/resumen/equipo${qs ? `?${qs}` : ""}`,
    token,
  );
}

export async function obtenerPlanProyecto(
  token: string,
  id: string,
): Promise<PlanProyecto> {
  return fetchConAuth<PlanProyecto>(`/proyectos/${id}/plan`, token);
}

export async function obtenerProgresoProyecto(
  token: string,
  id: string,
): Promise<ProgresoProyecto> {
  return fetchConAuth<ProgresoProyecto>(`/proyectos/${id}/progreso`, token);
}

export async function asignarPersonalProyecto(
  token: string,
  proyectoId: string,
  payload: AsignacionPersonalPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${proyectoId}/personal`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function asignarTerritoriosProyecto(
  token: string,
  proyectoId: string,
  payload: AsignacionTerritoriosPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${proyectoId}/territorios`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function asignarBeneficiariosProyecto(
  token: string,
  proyectoId: string,
  payload: AsignacionBeneficiariosPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${proyectoId}/beneficiarios`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listarBeneficiariosProyecto(
  token: string,
  proyectoId: string,
  params?: {
    busqueda?: string;
    pagina?: number;
    limite?: number;
    estado?: "activos" | "reemplazados";
    /** Id de línea productiva o "sin-linea". */
    linea?: string;
  },
): Promise<RespuestaPaginada<BeneficiarioResumen>> {
  return fetchConAuth<RespuestaPaginada<BeneficiarioResumen>>(
    `/proyectos/${proyectoId}/beneficiarios${construirQuery(params)}`,
    token,
  );
}

export async function vincularBeneficiariosProyecto(
  token: string,
  proyectoId: string,
  payload: AsignacionBeneficiariosPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(
    `/proyectos/${proyectoId}/beneficiarios/vincular`,
    token,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function desvincularBeneficiarioProyecto(
  token: string,
  proyectoId: string,
  beneficiarioId: string,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(
    `/proyectos/${proyectoId}/beneficiarios/${beneficiarioId}`,
    token,
    { method: "DELETE" },
  );
}

export async function asignarAsociacionesProyecto(
  token: string,
  proyectoId: string,
  payload: AsignacionAsociacionesPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(`/proyectos/${proyectoId}/asociaciones`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

function dispararDescargaBlob(blob: Blob, nombreArchivo: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

export async function descargarPlantillaBeneficiarios(
  token: string,
): Promise<void> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/proyectos/plantilla-beneficiarios-excel`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new ErrorApi(
      cuerpo || respuesta.statusText,
      respuesta.status,
    );
  }
  dispararDescargaBlob(
    await respuesta.blob(),
    "plantilla-beneficiarios.xlsx",
  );
}

export async function descargarPlantillaBeneficiariosCatalogo(
  token: string,
): Promise<void> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/beneficiarios/plantilla-excel`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new ErrorApi(
      cuerpo || respuesta.statusText,
      respuesta.status,
    );
  }
  dispararDescargaBlob(
    await respuesta.blob(),
    "plantilla-beneficiarios.xlsx",
  );
}

export async function importarBeneficiariosExcelCatalogo(
  token: string,
  archivo: File,
  veredaId: string,
  mapeo?: MapeoColumnasExcel,
): Promise<ResultadoCargaMasivaBeneficiarios> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  if (veredaId) formData.append("veredaId", veredaId);
  if (mapeo) formData.append("mapeo", JSON.stringify(mapeo));
  const respuesta = await fetchConToken(token, `${API_URL}/beneficiarios/importar`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    let mensaje = cuerpo || respuesta.statusText;
    try {
      const json = JSON.parse(cuerpo) as { message?: string | string[] };
      if (json.message) {
        mensaje = Array.isArray(json.message)
          ? json.message.join(". ")
          : json.message;
      }
    } catch {
      /* el cuerpo no es JSON */
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }
  return respuesta.json() as Promise<ResultadoCargaMasivaBeneficiarios>;
}

async function errorDeRespuesta(respuesta: Response): Promise<ErrorApi> {
  const cuerpo = await respuesta.text();
  let mensaje = cuerpo || respuesta.statusText;
  try {
    const json = JSON.parse(cuerpo) as { message?: string | string[] };
    if (json.message) {
      mensaje = Array.isArray(json.message)
        ? json.message.join(". ")
        : json.message;
    }
  } catch {
    /* el cuerpo no es JSON */
  }
  return new ErrorApi(mensaje, respuesta.status);
}

/** Lee las columnas de cualquier Excel y devuelve a qué campo propone llevar cada una. */
export async function analizarBeneficiariosExcel(
  token: string,
  archivo: File,
  contexto: "proyecto" | "catalogo",
  proyectoId?: string,
): Promise<AnalisisExcelBeneficiarios> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  if (proyectoId) formData.append("proyectoId", proyectoId);
  const ruta =
    contexto === "catalogo"
      ? `${API_URL}/beneficiarios/analizar-excel`
      : `${API_URL}/proyectos/beneficiarios-excel/analizar`;
  const respuesta = await fetchConToken(token, ruta, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!respuesta.ok) throw await errorDeRespuesta(respuesta);
  return respuesta.json() as Promise<AnalisisExcelBeneficiarios>;
}

export async function previsualizarBeneficiariosExcel(
  token: string,
  archivo: File,
  contexto: "proyecto" | "catalogo",
  mapeo?: MapeoColumnasExcel,
  proyectoId?: string,
): Promise<FilaExcelBeneficiarioPreview[]> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  if (mapeo) formData.append("mapeo", JSON.stringify(mapeo));
  if (proyectoId) formData.append("proyectoId", proyectoId);
  const ruta =
    contexto === "catalogo"
      ? `${API_URL}/beneficiarios/previsualizar`
      : `${API_URL}/proyectos/beneficiarios-excel/previsualizar`;
  const respuesta = await fetchConToken(token, ruta, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!respuesta.ok) throw await errorDeRespuesta(respuesta);
  const json = (await respuesta.json()) as {
    filas: FilaExcelBeneficiarioPreview[];
  };
  return json.filas;
}

export async function listarCamposBeneficiarioProyecto(
  token: string,
  proyectoId: string,
): Promise<CampoBeneficiario[]> {
  return fetchConAuth<CampoBeneficiario[]>(
    `/proyectos/${proyectoId}/beneficiarios/campos`,
    token,
  );
}

export async function listarCamposBeneficiarioCatalogo(
  token: string,
): Promise<CampoBeneficiario[]> {
  return fetchConAuth<CampoBeneficiario[]>(
    "/beneficiarios/campos-adicionales",
    token,
  );
}

export interface FilaExcelBeneficiarioPreview {
  fila: number;
  nombres: string;
  apellidos: string;
  identificador: string;
  tipoDocumento: string;
  telefono?: string;
  correo?: string;
  genero?: "MASCULINO" | "FEMENINO" | "OTRO" | null;
  edad?: number | null;
  municipio?: string | null;
  lineaProductiva?: string | null;
  nombreAsociacion?: string | null;
  fechaNacimiento?: string | null;
  estaActivo?: boolean;
  extras?: DatosAdicionales;
  /** La cédula ya está en la plataforma: no se duplica, se actualiza. */
  yaExiste?: boolean;
  /** La línea productiva no existe todavía: se creará al cargar. */
  lineaProductivaNueva?: boolean;
  cambios?: CambioDatoBeneficiario[];
}

export async function importarBeneficiariosExcelProyecto(
  token: string,
  proyectoId: string,
  archivo: File,
  veredaId: string,
  mapeo?: MapeoColumnasExcel,
): Promise<ResultadoCargaMasivaBeneficiarios> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  if (veredaId) formData.append("veredaId", veredaId);
  if (mapeo) formData.append("mapeo", JSON.stringify(mapeo));
  const respuesta = await fetchConToken(token, 
    `${API_URL}/proyectos/${proyectoId}/beneficiarios/importar`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    let mensaje = cuerpo || respuesta.statusText;
    try {
      const json = JSON.parse(cuerpo) as { message?: string | string[] };
      if (json.message) {
        mensaje = Array.isArray(json.message)
          ? json.message.join(" ")
          : json.message;
      }
    } catch {
      // texto crudo
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }
  return respuesta.json() as Promise<ResultadoCargaMasivaBeneficiarios>;
}

export async function reemplazarBeneficiarioProyecto(
  token: string,
  proyectoId: string,
  beneficiarioId: string,
  payload: ReemplazarBeneficiarioPayload,
): Promise<Proyecto> {
  return fetchConAuth<Proyecto>(
    `/proyectos/${proyectoId}/beneficiarios/${beneficiarioId}/reemplazar`,
    token,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function historialBeneficiarioProyecto(
  token: string,
  proyectoId: string,
  beneficiarioId: string,
): Promise<HistorialBeneficiarioProyecto> {
  return fetchConAuth<HistorialBeneficiarioProyecto>(
    `/proyectos/${proyectoId}/beneficiarios/${beneficiarioId}/historial`,
    token,
  );
}

export async function listarGeocercasProyecto(
  token: string,
  proyectoId: string,
): Promise<Geocerca[]> {
  return fetchConAuth<Geocerca[]>(
    `/proyectos/${proyectoId}/geocercas`,
    token,
  );
}

export async function crearGeocercaProyecto(
  token: string,
  proyectoId: string,
  payload: CrearGeocercaPayload,
): Promise<Geocerca> {
  return fetchConAuth<Geocerca>(`/proyectos/${proyectoId}/geocercas`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarGeocercaProyecto(
  token: string,
  proyectoId: string,
  geocercaId: string,
  payload: ActualizarGeocercaPayload,
): Promise<Geocerca> {
  return fetchConAuth<Geocerca>(
    `/proyectos/${proyectoId}/geocercas/${geocercaId}`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function eliminarGeocercaProyecto(
  token: string,
  proyectoId: string,
  geocercaId: string,
): Promise<void> {
  return fetchConAuth<void>(
    `/proyectos/${proyectoId}/geocercas/${geocercaId}`,
    token,
    { method: "DELETE" },
  );
}

export async function crearActividad(
  token: string,
  proyectoId: string,
  payload: CrearActividadPayload,
): Promise<ActividadPlan> {
  return fetchConAuth<ActividadPlan>(
    `/proyectos/${proyectoId}/actividades`,
    token,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function actualizarActividad(
  token: string,
  id: string,
  payload: Partial<CrearActividadPayload>,
): Promise<ActividadPlan> {
  return fetchConAuth<ActividadPlan>(`/actividades/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function eliminarActividad(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/actividades/${id}`, token, { method: "DELETE" });
}

export async function completarActividad(
  token: string,
  id: string,
  payload: CompletarNodoPayload,
): Promise<ActividadPlan> {
  return fetchConAuth<ActividadPlan>(`/actividades/${id}/completar`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function reabrirActividad(
  token: string,
  id: string,
): Promise<ActividadPlan> {
  return fetchConAuth<ActividadPlan>(`/actividades/${id}/reabrir`, token, {
    method: "PATCH",
  });
}

export async function crearSubactividad(
  token: string,
  actividadId: string,
  payload: CrearSubactividadPayload,
): Promise<SubactividadPlan> {
  return fetchConAuth<SubactividadPlan>(
    `/actividades/${actividadId}/subactividades`,
    token,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function actualizarSubactividad(
  token: string,
  id: string,
  payload: Partial<CrearSubactividadPayload>,
): Promise<SubactividadPlan> {
  return fetchConAuth<SubactividadPlan>(`/subactividades/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function eliminarSubactividad(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/subactividades/${id}`, token, {
    method: "DELETE",
  });
}

export async function completarSubactividad(
  token: string,
  id: string,
  payload: CompletarNodoPayload,
): Promise<SubactividadPlan> {
  return fetchConAuth<SubactividadPlan>(`/subactividades/${id}/completar`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function reabrirSubactividad(
  token: string,
  id: string,
): Promise<SubactividadPlan> {
  return fetchConAuth<SubactividadPlan>(`/subactividades/${id}/reabrir`, token, {
    method: "PATCH",
  });
}

export async function listarProcesos(
  token: string,
  subactividadId: string,
): Promise<ProcesoPlan[]> {
  return fetchConAuth<ProcesoPlan[]>(
    `/subactividades/${subactividadId}/procesos`,
    token,
  );
}

export async function crearProceso(
  token: string,
  subactividadId: string,
  payload: CrearProcesoPayload,
): Promise<ProcesoPlan> {
  return fetchConAuth<ProcesoPlan>(
    `/subactividades/${subactividadId}/procesos`,
    token,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function actualizarProceso(
  token: string,
  id: string,
  payload: Partial<CrearProcesoPayload>,
): Promise<ProcesoPlan> {
  return fetchConAuth<ProcesoPlan>(`/procesos/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function eliminarProceso(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/procesos/${id}`, token, { method: "DELETE" });
}

export async function crearMeta(
  token: string,
  procesoId: string,
  payload: CrearMetaPayload,
): Promise<MetaPlan> {
  return fetchConAuth<MetaPlan>(`/procesos/${procesoId}/metas`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarMeta(
  token: string,
  id: string,
  payload: Partial<CrearMetaPayload>,
): Promise<MetaPlan> {
  return fetchConAuth<MetaPlan>(`/metas/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function eliminarMeta(token: string, id: string): Promise<void> {
  return fetchConAuth<void>(`/metas/${id}`, token, { method: "DELETE" });
}

export async function crearMetaPeriodo(
  token: string,
  metaId: string,
  payload: CrearMetaPeriodoPayload,
): Promise<MetaPeriodoPlan> {
  return fetchConAuth<MetaPeriodoPlan>(`/metas/${metaId}/periodos`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarMetaPeriodo(
  token: string,
  id: string,
  cantidadPlaneada: number,
): Promise<MetaPeriodoPlan> {
  return fetchConAuth<MetaPeriodoPlan>(`/meta-periodos/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ cantidadPlaneada }),
  });
}

export async function eliminarMetaPeriodo(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/meta-periodos/${id}`, token, { method: "DELETE" });
}

export async function obtenerAvancePeriodo(
  token: string,
  proyectoId: string,
  anio: number,
  mes: number,
): Promise<AvancePeriodo[]> {
  return fetchConAuth<AvancePeriodo[]>(
    `/proyectos/${proyectoId}/avance-periodo${construirQuery({ anio, mes })}`,
    token,
  );
}

/** Excel Plan/Ejec mensual del proyecto (metas, periodos y jornadas). */
export async function descargarExcelSeguimientoProyecto(
  token: string,
  proyectoId: string,
): Promise<Blob> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/reportes/proyecto/${proyectoId}/seguimiento-excel`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new Error(
      `Backend respondió ${respuesta.status}: ${cuerpo || respuesta.statusText}`,
    );
  }
  return respuesta.blob();
}

/** Datos de las tablas del informe mensual (programado, ejecutado, avance). */
export async function obtenerInformeMensual(
  token: string,
  proyectoId: string,
  anio: number,
  mes: number,
): Promise<InformeMensual> {
  return fetchConAuth<InformeMensual>(
    `/reportes/proyecto/${proyectoId}/informe-mensual?anio=${anio}&mes=${mes}`,
    token,
  );
}

export async function obtenerInformeConvenio(
  token: string,
  proyectoId: string,
  anio: number,
  mes: number,
): Promise<InformeConvenio> {
  return fetchConAuth<InformeConvenio>(
    `/reportes/proyecto/${proyectoId}/informe-convenio?anio=${anio}&mes=${mes}`,
    token,
  );
}

export async function guardarDatosConvenio(
  token: string,
  proyectoId: string,
  datos: DatosConvenio,
): Promise<void> {
  await fetchConAuth(
    `/reportes/proyecto/${proyectoId}/informe-convenio`,
    token,
    { method: "PUT", body: JSON.stringify(datos) },
  );
}

export async function guardarDatosMesConvenio(
  token: string,
  proyectoId: string,
  anio: number,
  mes: number,
  datos: DatosMesConvenio,
): Promise<void> {
  await fetchConAuth(
    `/reportes/proyecto/${proyectoId}/informe-convenio/mes?anio=${anio}&mes=${mes}`,
    token,
    { method: "PUT", body: JSON.stringify(datos) },
  );
}

/** Excel Plan/Ejec diario de un mes (avances por jornada/día). */
export async function descargarExcelSeguimientoDiarioProyecto(
  token: string,
  proyectoId: string,
  anio: number,
  mes: number,
): Promise<Blob> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/reportes/proyecto/${proyectoId}/seguimiento-diario-excel${construirQuery({ anio, mes })}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new Error(
      `Backend respondió ${respuesta.status}: ${cuerpo || respuesta.statusText}`,
    );
  }
  return respuesta.blob();
}

/** Filtros del listado de jornadas que entiende el backend. */
export type FiltrosApiJornadas = {
  proyectoId?: string;
  actividadId?: string;
  subactividadId?: string;
  procesoId?: string;
  /** Situaciones separadas por coma (ver SituacionJornada). */
  situaciones?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  usuarioId?: string;
  busqueda?: string;
};

export async function listarJornadas(
  token: string,
  params?: FiltrosApiJornadas & {
    pagina?: number;
    limite?: number;
    /** Por defecto el backend devuelve solo EJECUCION. */
    fase?: FaseFormulario | "TODAS";
  },
): Promise<RespuestaPaginada<Jornada>> {
  return fetchConAuth<RespuestaPaginada<Jornada>>(
    `/jornadas${construirQuery(params)}`,
    token,
  );
}

/** Conteos por situación con los mismos filtros (ignora el de situación). */
export async function obtenerResumenJornadas(
  token: string,
  params: FiltrosApiJornadas,
): Promise<ResumenJornadas> {
  return fetchConAuth<ResumenJornadas>(
    `/jornadas/resumen${construirQuery({ ...params })}`,
    token,
  );
}

/** Ids de todas las jornadas filtradas (máximo 5000), para el ZIP. */
export async function obtenerIdsJornadasFiltradas(
  token: string,
  params: FiltrosApiJornadas,
): Promise<{ ids: string[]; total: number }> {
  return fetchConAuth<{ ids: string[]; total: number }>(
    `/jornadas/ids${construirQuery({ ...params })}`,
    token,
  );
}

export async function crearJornada(
  token: string,
  payload: CrearJornadaPayload,
): Promise<CrearJornadasResultado> {
  return fetchConAuth<CrearJornadasResultado>("/jornadas", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listarCatalogoFormulariosJornada(
  token: string,
): Promise<PlantillaFormularioCatalogo[]> {
  return fetchConAuth<PlantillaFormularioCatalogo[]>(
    "/jornadas/catalogo-formularios",
    token,
  );
}

export async function obtenerJornada(
  token: string,
  id: string,
): Promise<Jornada> {
  return fetchConAuth<Jornada>(`/jornadas/${id}`, token);
}

export async function actualizarJornada(
  token: string,
  id: string,
  payload: ActualizarJornadaPayload,
): Promise<Jornada> {
  return fetchConAuth<Jornada>(`/jornadas/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

/** Solo administrador: mueve una jornada ya capturada a otra fecha. */
export async function cambiarFechaJornada(
  token: string,
  id: string,
  payload: { fecha: string; motivo: string },
): Promise<Jornada> {
  return fetchConAuth<Jornada>(`/jornadas/${id}/fecha`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function cancelarJornada(
  token: string,
  id: string,
): Promise<Jornada> {
  return fetchConAuth<Jornada>(`/jornadas/${id}`, token, { method: "DELETE" });
}

export async function eliminarJornada(
  token: string,
  id: string,
  forzar = false,
): Promise<void> {
  const query = forzar ? "?force=true" : "";
  return fetchConAuth<void>(`/jornadas/${id}/permanente${query}`, token, {
    method: "DELETE",
  });
}

export async function listarAsistenciaJornada(
  token: string,
  jornadaId: string,
): Promise<JornadaAsistente[]> {
  return fetchConAuth<JornadaAsistente[]>(
    `/jornadas/${jornadaId}/asistencia`,
    token,
  );
}

export async function guardarAsistenciaJornada(
  token: string,
  jornadaId: string,
  payload: GuardarAsistenciaPayload,
): Promise<JornadaAsistente[]> {
  return fetchConAuth<JornadaAsistente[]>(
    `/jornadas/${jornadaId}/asistencia`,
    token,
    { method: "PUT", body: JSON.stringify(payload) },
  );
}

export async function agregarAsistenteJornada(
  token: string,
  jornadaId: string,
  payload: CrearAsistentePayload,
): Promise<JornadaAsistente> {
  return fetchConAuth<JornadaAsistente>(
    `/jornadas/${jornadaId}/asistencia`,
    token,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function actualizarAsistenteJornada(
  token: string,
  jornadaId: string,
  asistenteId: string,
  payload: ActualizarAsistentePayload,
): Promise<JornadaAsistente> {
  return fetchConAuth<JornadaAsistente>(
    `/jornadas/${jornadaId}/asistencia/${asistenteId}`,
    token,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
}

export async function eliminarAsistenteJornada(
  token: string,
  jornadaId: string,
  asistenteId: string,
): Promise<void> {
  await fetchConAuth<void>(
    `/jornadas/${jornadaId}/asistencia/${asistenteId}`,
    token,
    { method: "DELETE" },
  );
}

export async function descargarPdfAsistenciaJornada(
  token: string,
  jornadaId: string,
): Promise<Blob> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/jornadas/${jornadaId}/asistencia/pdf`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new Error(
      `Backend respondió ${respuesta.status}: ${cuerpo || respuesta.statusText}`,
    );
  }
  return respuesta.blob();
}

export async function descargarPdfFormularioJornada(
  token: string,
  jornadaId: string,
): Promise<Blob> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/jornadas/${jornadaId}/formulario/pdf`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new Error(
      `Backend respondió ${respuesta.status}: ${cuerpo || respuesta.statusText}`,
    );
  }
  return respuesta.blob();
}

export async function listarBeneficiarios(
  token: string,
  params?: {
    busqueda?: string;
    veredaId?: string;
    estado?: EstadoFiltroBeneficiario;
    pagina?: number;
    limite?: number;
  },
): Promise<RespuestaPaginada<Beneficiario>> {
  return fetchConAuth<RespuestaPaginada<Beneficiario>>(
    `/beneficiarios${construirQuery(params)}`,
    token,
  );
}

export async function listarAsociaciones(
  token: string,
  params?: {
    busqueda?: string;
    veredaId?: string;
    tipo?: "ASOCIACION" | "OAM";
    pagina?: number;
    limite?: number;
  },
): Promise<RespuestaPaginada<Asociacion>> {
  return fetchConAuth<RespuestaPaginada<Asociacion>>(
    `/asociaciones${construirQuery(params)}`,
    token,
  );
}

export async function obtenerBeneficiario(
  token: string,
  id: string,
): Promise<Beneficiario> {
  return fetchConAuth<Beneficiario>(`/beneficiarios/${id}`, token);
}

export async function crearBeneficiario(
  token: string,
  payload: CrearBeneficiarioPayload,
): Promise<Beneficiario> {
  return fetchConAuth<Beneficiario>("/beneficiarios", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarBeneficiario(
  token: string,
  id: string,
  payload: ActualizarBeneficiarioPayload,
): Promise<Beneficiario> {
  return fetchConAuth<Beneficiario>(`/beneficiarios/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

/** Reversible: se puede reactivar desde la pestaña Desactivados. */
export async function desactivarBeneficiario(
  token: string,
  id: string,
): Promise<Beneficiario> {
  return fetchConAuth<Beneficiario>(`/beneficiarios/${id}/desactivar`, token, {
    method: "POST",
  });
}

export async function reactivarBeneficiario(
  token: string,
  id: string,
): Promise<Beneficiario> {
  return fetchConAuth<Beneficiario>(`/beneficiarios/${id}/reactivar`, token, {
    method: "POST",
  });
}

export async function obtenerUsoBeneficiario(
  token: string,
  id: string,
): Promise<UsoBeneficiario> {
  return fetchConAuth<UsoBeneficiario>(`/beneficiarios/${id}/uso`, token);
}

/** No reversible. */
export async function eliminarBeneficiario(
  token: string,
  id: string,
): Promise<void> {
  await fetchConAuth<void>(`/beneficiarios/${id}`, token, { method: "DELETE" });
}

export async function obtenerAsociacion(
  token: string,
  id: string,
): Promise<Asociacion> {
  return fetchConAuth<Asociacion>(`/asociaciones/${id}`, token);
}

export async function crearAsociacion(
  token: string,
  payload: CrearAsociacionPayload,
): Promise<Asociacion> {
  return fetchConAuth<Asociacion>("/asociaciones", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarAsociacion(
  token: string,
  id: string,
  payload: ActualizarAsociacionPayload,
): Promise<Asociacion> {
  return fetchConAuth<Asociacion>(`/asociaciones/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function eliminarAsociacion(
  token: string,
  id: string,
): Promise<void> {
  await fetchConAuth<void>(`/asociaciones/${id}`, token, { method: "DELETE" });
}

export async function listarVeredas(
  token: string,
  params?: {
    busqueda?: string;
    pagina?: number;
    limite?: number;
    soloDane?: boolean;
  },
): Promise<RespuestaPaginada<Vereda>> {
  return fetchConAuth<RespuestaPaginada<Vereda>>(
    `/territorios/veredas${construirQuery(params)}`,
    token,
  );
}

export async function resolverVereda(
  token: string,
  payload: ResolverVeredaPayload,
): Promise<Vereda> {
  return fetchConAuth<Vereda>("/territorios/veredas/resolver", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listarRegiones(
  token: string,
  incluirInactivos = true,
): Promise<NodoTerritorial[]> {
  return fetchConAuth<NodoTerritorial[]>(
    `/territorios/regiones${construirQuery({ incluirInactivos })}`,
    token,
  );
}

export async function buscarTerritorios(
  token: string,
  params: { q: string; limite?: number; incluirInactivos?: boolean },
): Promise<ResultadoBusquedaTerritorial[]> {
  return fetchConAuth<ResultadoBusquedaTerritorial[]>(
    `/territorios/buscar${construirQuery({
      q: params.q,
      limite: params.limite,
      incluirInactivos: params.incluirInactivos ?? true,
    })}`,
    token,
  );
}

export async function crearRegion(
  token: string,
  payload: CrearNodoTerritorialPayload & { descripcion?: string },
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>("/territorios/regiones", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarRegion(
  token: string,
  id: string,
  payload: ActualizarNodoTerritorialPayload & { descripcion?: string },
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>(`/territorios/regiones/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function desactivarRegion(
  token: string,
  id: string,
): Promise<void> {
  await fetchConAuth<void>(`/territorios/regiones/${id}`, token, {
    method: "DELETE",
  });
}

export async function listarDepartamentos(
  token: string,
  opts?: { regionId?: string; incluirInactivos?: boolean },
): Promise<NodoTerritorial[]> {
  return fetchConAuth<NodoTerritorial[]>(
    `/territorios/departamentos${construirQuery({
      regionId: opts?.regionId,
      incluirInactivos: opts?.incluirInactivos ?? true,
    })}`,
    token,
  );
}

export async function crearDepartamento(
  token: string,
  payload: CrearNodoTerritorialPayload & { regionId: string },
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>("/territorios/departamentos", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarDepartamento(
  token: string,
  id: string,
  payload: ActualizarNodoTerritorialPayload & { regionId?: string },
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>(
    `/territorios/departamentos/${id}`,
    token,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
}

export async function desactivarDepartamento(
  token: string,
  id: string,
): Promise<void> {
  await fetchConAuth<void>(`/territorios/departamentos/${id}`, token, {
    method: "DELETE",
  });
}

export async function listarMunicipios(
  token: string,
  departamentoId: string,
  incluirInactivos = true,
): Promise<NodoTerritorial[]> {
  return fetchConAuth<NodoTerritorial[]>(
    `/territorios/municipios${construirQuery({ departamentoId, incluirInactivos })}`,
    token,
  );
}

export async function crearMunicipio(
  token: string,
  payload: CrearNodoTerritorialPayload & { departamentoId: string },
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>("/territorios/municipios", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarMunicipio(
  token: string,
  id: string,
  payload: ActualizarNodoTerritorialPayload,
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>(`/territorios/municipios/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function desactivarMunicipio(
  token: string,
  id: string,
): Promise<void> {
  await fetchConAuth<void>(`/territorios/municipios/${id}`, token, {
    method: "DELETE",
  });
}

export async function listarVeredasPorMunicipio(
  token: string,
  municipioId: string,
  incluirInactivos = true,
): Promise<NodoTerritorial[]> {
  return fetchConAuth<NodoTerritorial[]>(
    `/territorios/municipios/${municipioId}/veredas${construirQuery({ incluirInactivos })}`,
    token,
  );
}

export async function crearVeredaAdmin(
  token: string,
  payload: CrearNodoTerritorialPayload & { municipioId: string },
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>("/territorios/veredas", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarVeredaAdmin(
  token: string,
  id: string,
  payload: ActualizarNodoTerritorialPayload,
): Promise<NodoTerritorial> {
  return fetchConAuth<NodoTerritorial>(`/territorios/veredas/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function desactivarVeredaAdmin(
  token: string,
  id: string,
): Promise<void> {
  await fetchConAuth<void>(`/territorios/veredas/${id}`, token, {
    method: "DELETE",
  });
}

export async function obtenerDashboardCompleto(
  token: string,
  meses = 6,
  proyectoId?: string,
): Promise<DashboardCompleto> {
  return fetchConAuth<DashboardCompleto>(
    `/dashboard${construirQuery({ meses, proyectoId })}`,
    token,
  );
}

export async function listarProyectosFiltroDashboard(
  token: string,
): Promise<ProyectoFiltroDashboard[]> {
  return fetchConAuth<ProyectoFiltroDashboard[]>("/dashboard/proyectos", token);
}

export async function descargarPdfDashboard(
  token: string,
  proyectoId?: string,
): Promise<Blob> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/dashboard/reporte/pdf${construirQuery({ proyectoId })}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new Error(
      `Backend respondió ${respuesta.status}: ${cuerpo || respuesta.statusText}`,
    );
  }
  return respuesta.blob();
}

export async function obtenerKpisDashboard(
  token: string,
  proyectoId?: string,
): Promise<KpisDashboard> {
  return fetchConAuth<KpisDashboard>(
    `/dashboard/resumen${construirQuery({ proyectoId })}`,
    token,
  );
}

export async function obtenerCumplimientoDashboard(
  token: string,
  proyectoId?: string,
): Promise<MedidoresCumplimiento> {
  return fetchConAuth<MedidoresCumplimiento>(
    `/dashboard/cumplimiento${construirQuery({ proyectoId })}`,
    token,
  );
}

export async function obtenerActividadMensualDashboard(
  token: string,
  meses = 6,
  proyectoId?: string,
): Promise<SerieMensualDashboard[]> {
  return fetchConAuth<SerieMensualDashboard[]>(
    `/dashboard/actividad-mensual${construirQuery({ meses, proyectoId })}`,
    token,
  );
}

export async function obtenerMapaCoberturaDashboard(
  token: string,
  proyectoId?: string,
): Promise<VeredaCobertura[]> {
  return fetchConAuth<VeredaCobertura[]>(
    `/dashboard/mapa-cobertura${construirQuery({ proyectoId })}`,
    token,
  );
}

export async function obtenerJornadasRecientesDashboard(
  token: string,
  limite = 5,
  proyectoId?: string,
): Promise<JornadaRecienteDashboard[]> {
  return fetchConAuth<JornadaRecienteDashboard[]>(
    `/dashboard/jornadas-recientes${construirQuery({ limite, proyectoId })}`,
    token,
  );
}

export async function obtenerCumplimientoEquipoDashboard(
  token: string,
  filtros?: { proyectoId?: string; anio?: number; mes?: number },
): Promise<ProductividadPersona[]> {
  if (filtros?.proyectoId) {
    return obtenerProductividadProyecto(token, filtros.proyectoId, {
      anio: filtros.anio,
      mes: filtros.mes,
    });
  }
  const params = new URLSearchParams();
  if (filtros?.anio != null) params.set("anio", String(filtros.anio));
  if (filtros?.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  return fetchConAuth<ProductividadPersona[]>(
    `/evaluaciones/ranking${q ? `?${q}` : ""}`,
    token,
  );
}

export async function obtenerWidgetsDisponiblesDashboard(
  token: string,
): Promise<WidgetDisponible[]> {
  return fetchConAuth<WidgetDisponible[]>(
    "/dashboard/widgets-disponibles",
    token,
  );
}

export async function obtenerMiConfiguracionDashboard(
  token: string,
): Promise<ConfiguracionDashboard> {
  return fetchConAuth<ConfiguracionDashboard>(
    "/dashboard/mi-configuracion",
    token,
  );
}

export async function actualizarMiConfiguracionDashboard(
  token: string,
  items: ItemPreferenciaDashboard[],
): Promise<ConfiguracionDashboard> {
  return fetchConAuth<ConfiguracionDashboard>("/dashboard/mi-configuracion", token, {
    method: "PUT",
    body: JSON.stringify({ items }),
  });
}

export async function restablecerMiConfiguracionDashboard(
  token: string,
): Promise<ConfiguracionDashboard> {
  return fetchConAuth<ConfiguracionDashboard>(
    "/dashboard/mi-configuracion/restablecer",
    token,
    { method: "POST" },
  );
}

export async function listarPlantillasDashboard(
  token: string,
): Promise<PlantillaDashboard[]> {
  return fetchConAuth<PlantillaDashboard[]>("/dashboard/plantillas", token);
}

export async function obtenerPlantillaDashboard(
  token: string,
  id: string,
): Promise<PlantillaDashboard> {
  return fetchConAuth<PlantillaDashboard>(`/dashboard/plantillas/${id}`, token);
}

export async function obtenerCompatibilidadRolesDashboard(
  token: string,
): Promise<CompatibilidadRolWidget[]> {
  return fetchConAuth<CompatibilidadRolWidget[]>(
    "/dashboard/plantillas/compatibilidad-roles",
    token,
  );
}

export async function crearPlantillaDashboard(
  token: string,
  payload: CrearPlantillaDashboardPayload,
): Promise<PlantillaDashboard> {
  return fetchConAuth<PlantillaDashboard>("/dashboard/plantillas", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarPlantillaDashboard(
  token: string,
  id: string,
  payload: ActualizarPlantillaDashboardPayload,
): Promise<PlantillaDashboard> {
  return fetchConAuth<PlantillaDashboard>(`/dashboard/plantillas/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function eliminarPlantillaDashboard(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/dashboard/plantillas/${id}`, token, {
    method: "DELETE",
  });
}

export async function asignarPlantillaDashboardARol(
  token: string,
  plantillaId: string,
  rolId: string,
): Promise<void> {
  return fetchConAuth<void>(
    `/dashboard/plantillas/${plantillaId}/asignar`,
    token,
    { method: "POST", body: JSON.stringify({ rolId }) },
  );
}

export async function quitarAsignacionPlantillaDashboard(
  token: string,
  rolId: string,
): Promise<void> {
  return fetchConAuth<void>(
    `/dashboard/plantillas/asignaciones/${rolId}`,
    token,
    { method: "DELETE" },
  );
}

export async function listarAsignacionesMeta(
  token: string,
  proyectoId: string,
  filtros?: { metaId?: string; anio?: number; mes?: number },
): Promise<AsignacionMeta[]> {
  const params = new URLSearchParams();
  if (filtros?.metaId) params.set("metaId", filtros.metaId);
  if (filtros?.anio != null) params.set("anio", String(filtros.anio));
  if (filtros?.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  return fetchConAuth<AsignacionMeta[]>(
    `/evaluaciones/proyectos/${proyectoId}/asignaciones${q ? `?${q}` : ""}`,
    token,
  );
}

export async function guardarAsignacionesMeta(
  token: string,
  proyectoId: string,
  payload: UpsertAsignacionesMetaPayload,
): Promise<AsignacionMeta[]> {
  return fetchConAuth<AsignacionMeta[]>(
    `/evaluaciones/proyectos/${proyectoId}/asignaciones`,
    token,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function obtenerResumenCuotasMeses(
  token: string,
  proyectoId: string,
  metaId: string,
): Promise<ResumenCuotasMeses[]> {
  return fetchConAuth<ResumenCuotasMeses[]>(
    `/evaluaciones/proyectos/${proyectoId}/metas/${metaId}/resumen-meses`,
    token,
  );
}

export async function eliminarAsignacionesMeta(
  token: string,
  proyectoId: string,
  ids: string[],
): Promise<{ eliminadas: number }> {
  return fetchConAuth<{ eliminadas: number }>(
    `/evaluaciones/proyectos/${proyectoId}/asignaciones/eliminar`,
    token,
    { method: "POST", body: JSON.stringify({ ids }) },
  );
}

export async function sugerirRepartoMeta(
  token: string,
  proyectoId: string,
  metaId: string,
  metaPeriodoId?: string,
): Promise<SugerenciaReparto[]> {
  const params = new URLSearchParams({ metaId });
  if (metaPeriodoId) params.set("metaPeriodoId", metaPeriodoId);
  return fetchConAuth<SugerenciaReparto[]>(
    `/evaluaciones/proyectos/${proyectoId}/sugerir-reparto?${params}`,
    token,
  );
}

export async function obtenerPersonalCampo(
  token: string,
  proyectoId: string,
  meta?: { metaId?: string; metaPeriodoId?: string },
): Promise<PersonaCampo[]> {
  const params = new URLSearchParams();
  if (meta?.metaId) params.set("metaId", meta.metaId);
  if (meta?.metaPeriodoId) params.set("metaPeriodoId", meta.metaPeriodoId);
  const q = params.toString();
  return fetchConAuth<PersonaCampo[]>(
    `/evaluaciones/proyectos/${proyectoId}/personal-campo${q ? `?${q}` : ""}`,
    token,
  );
}

export async function obtenerMetricasCoordinacion(
  token: string,
  filtros: { proyectoId?: string; anio?: number; mes?: number },
): Promise<MetricasCoordinador[]> {
  const params = new URLSearchParams();
  if (filtros.proyectoId) params.set("proyectoId", filtros.proyectoId);
  if (filtros.anio != null) params.set("anio", String(filtros.anio));
  if (filtros.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  return fetchConAuth<MetricasCoordinador[]>(
    `/evaluaciones/coordinacion${q ? `?${q}` : ""}`,
    token,
  );
}

export async function obtenerProductividadProyecto(
  token: string,
  proyectoId: string,
  filtros?: { anio?: number; mes?: number },
): Promise<ProductividadPersona[]> {
  const params = new URLSearchParams();
  if (filtros?.anio != null) params.set("anio", String(filtros.anio));
  if (filtros?.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  return fetchConAuth<ProductividadPersona[]>(
    `/evaluaciones/proyectos/${proyectoId}/ranking${q ? `?${q}` : ""}`,
    token,
  );
}

export async function obtenerProductividadUsuario(
  token: string,
  usuarioId: string,
  filtros?: { proyectoId?: string; anio?: number; mes?: number },
): Promise<ProductividadUsuarioDetalle> {
  const params = new URLSearchParams();
  if (filtros?.proyectoId) params.set("proyectoId", filtros.proyectoId);
  if (filtros?.anio != null) params.set("anio", String(filtros.anio));
  if (filtros?.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  return fetchConAuth<ProductividadUsuarioDetalle>(
    `/evaluaciones/usuarios/${usuarioId}${q ? `?${q}` : ""}`,
    token,
  );
}

export async function obtenerDesviacionesUsuario(
  token: string,
  usuarioId: string,
  filtros?: { proyectoId?: string; anio?: number; mes?: number },
): Promise<ResumenDesviaciones> {
  const params = new URLSearchParams();
  if (filtros?.proyectoId) params.set("proyectoId", filtros.proyectoId);
  if (filtros?.anio != null) params.set("anio", String(filtros.anio));
  if (filtros?.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  return fetchConAuth<ResumenDesviaciones>(
    `/evaluaciones/usuarios/${usuarioId}/desviaciones${q ? `?${q}` : ""}`,
    token,
  );
}

export async function descargarPdfEvaluaciones(
  token: string,
  filtros?: { proyectoId?: string; anio?: number; mes?: number },
): Promise<Blob> {
  const params = new URLSearchParams();
  if (filtros?.proyectoId) params.set("proyectoId", filtros.proyectoId);
  if (filtros?.anio != null) params.set("anio", String(filtros.anio));
  if (filtros?.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  const respuesta = await fetchConToken(token, 
    `${API_URL}/evaluaciones/reporte/pdf${q ? `?${q}` : ""}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new Error(
      `Backend respondió ${respuesta.status}: ${cuerpo || respuesta.statusText}`,
    );
  }
  return respuesta.blob();
}

export async function descargarPdfFichaUsuario(
  token: string,
  usuarioId: string,
  filtros?: { proyectoId?: string; anio?: number; mes?: number },
): Promise<Blob> {
  const params = new URLSearchParams();
  if (filtros?.proyectoId) params.set("proyectoId", filtros.proyectoId);
  if (filtros?.anio != null) params.set("anio", String(filtros.anio));
  if (filtros?.mes != null) params.set("mes", String(filtros.mes));
  const q = params.toString();
  const respuesta = await fetchConToken(token, 
    `${API_URL}/evaluaciones/usuarios/${usuarioId}/reporte/pdf${q ? `?${q}` : ""}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    throw new Error(
      `Backend respondió ${respuesta.status}: ${cuerpo || respuesta.statusText}`,
    );
  }
  return respuesta.blob();
}

export async function listarPlantillasFormulario(
  token: string,
): Promise<PlantillaFormulario[]> {
  return fetchConAuth<PlantillaFormulario[]>("/formularios/plantillas", token);
}

export async function listarPlantillasPorProceso(
  token: string,
  procesoId: string,
): Promise<PlantillaFormulario[]> {
  return fetchConAuth<PlantillaFormulario[]>(
    `/formularios/plantillas/proceso/${procesoId}`,
    token,
  );
}

export async function obtenerAsignacionPlantillasProceso(
  token: string,
  procesoId: string,
): Promise<AsignacionPlantillasProceso> {
  return fetchConAuth<AsignacionPlantillasProceso>(
    `/formularios/plantillas/proceso/${procesoId}/asignacion`,
    token,
  );
}

export async function asignarPlantillasProceso(
  token: string,
  procesoId: string,
  payload: {
    plantillaIndividualId?: string | null;
    plantillaGrupalId?: string | null;
  },
): Promise<AsignacionPlantillasProceso> {
  return fetchConAuth<AsignacionPlantillasProceso>(
    `/formularios/plantillas/proceso/${procesoId}/asignacion`,
    token,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
}

export async function listarPlantillasPorJornada(
  token: string,
  jornadaId: string,
): Promise<PlantillaFormulario[]> {
  return fetchConAuth<PlantillaFormulario[]>(
    `/formularios/plantillas/jornada/${jornadaId}`,
    token,
  );
}

export async function listarEnviosPorJornada(
  token: string,
  jornadaId: string,
): Promise<EnvioFormularioResumen[]> {
  return fetchConAuth<EnvioFormularioResumen[]>(
    `/formularios/envios/jornada/${jornadaId}`,
    token,
  );
}

export async function obtenerRespuestasEnvio(
  token: string,
  envioId: string,
): Promise<RespuestaFormularioDetalle[]> {
  return fetchConAuth<RespuestaFormularioDetalle[]>(
    `/formularios/envios/${envioId}/respuestas`,
    token,
  );
}

export async function enviarFormulario(
  token: string,
  payload: EnviarFormularioPayload,
): Promise<EnvioFormularioResumen> {
  return fetchConAuth<EnvioFormularioResumen>("/formularios/envios", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarEnvioFormulario(
  token: string,
  envioId: string,
  respuestas: Array<{ claveCampo: string; valor: unknown }>,
): Promise<EnvioFormularioResumen> {
  return fetchConAuth<EnvioFormularioResumen>(
    `/formularios/envios/${envioId}`,
    token,
    { method: "PATCH", body: JSON.stringify({ respuestas }) },
  );
}

export async function eliminarEnvioFormulario(
  token: string,
  envioId: string,
): Promise<void> {
  await fetchConAuth<void>(`/formularios/envios/${envioId}`, token, {
    method: "DELETE",
  });
}

export async function obtenerPlantillaFormulario(
  token: string,
  id: string,
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>(
    `/formularios/plantillas/${id}`,
    token,
  );
}

export async function crearPlantillaFormulario(
  token: string,
  payload: CrearPlantillaFormularioPayload,
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>("/formularios/plantillas", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function actualizarPlantillaFormulario(
  token: string,
  id: string,
  payload: ActualizarPlantillaFormularioPayload,
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>(
    `/formularios/plantillas/${id}`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function publicarPlantillaFormulario(
  token: string,
  id: string,
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>(
    `/formularios/plantillas/${id}/publicar`,
    token,
    { method: "POST" },
  );
}

export async function clonarPlantillaFormulario(
  token: string,
  id: string,
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>(
    `/formularios/plantillas/${id}/clonar`,
    token,
    { method: "POST" },
  );
}

export async function asignarProcesosPlantilla(
  token: string,
  id: string,
  procesoIds: string[],
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>(
    `/formularios/plantillas/${id}/procesos`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify({ procesoIds }),
    },
  );
}

export async function asignarSubactividadesPlantilla(
  token: string,
  id: string,
  subactividadIds: string[],
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>(
    `/formularios/plantillas/${id}/subactividades`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify({ subactividadIds }),
    },
  );
}

export async function asignarUsuariosPlantilla(
  token: string,
  id: string,
  usuarioIds: string[],
): Promise<PlantillaFormulario> {
  return fetchConAuth<PlantillaFormulario>(
    `/formularios/plantillas/${id}/usuarios`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify({ usuarioIds }),
    },
  );
}

export async function listarActoresCronologia(
  token: string,
): Promise<Array<{ id: string; nombreCompleto: string; correo: string }>> {
  return fetchConAuth(
    `/cronologia/actores`,
    token,
  );
}

export async function listarCronologiaActor(
  token: string,
  usuarioId: string,
  params?: FiltrosCronologia,
): Promise<RespuestaPaginada<EventoCronologia>> {
  return fetchConAuth<RespuestaPaginada<EventoCronologia>>(
    `/cronologia/actor/${usuarioId}${construirQuery(params)}`,
    token,
  );
}

export async function listarCronologiaProyecto(
  token: string,
  proyectoId: string,
  params?: FiltrosCronologia,
): Promise<RespuestaPaginada<EventoCronologia>> {
  return fetchConAuth<RespuestaPaginada<EventoCronologia>>(
    `/cronologia/proyecto/${proyectoId}${construirQuery(params)}`,
    token,
  );
}

export async function obtenerResumenCronologiaProyecto(
  token: string,
  proyectoId: string,
): Promise<ResumenCronologiaProyecto> {
  return fetchConAuth<ResumenCronologiaProyecto>(
    `/cronologia/proyecto/${proyectoId}/resumen`,
    token,
  );
}

/* ─── RF-18 / RF-19: aprobación, auditoría, documentos ─── */

export async function obtenerBandejaAprobaciones(
  token: string,
  params?: {
    vista?: "tecnico" | "supervisor" | "coordinacion";
    estadoFuncional?: string;
    proyectoId?: string;
    fase?: FaseFormulario;
    pagina?: number;
    limite?: number;
  },
): Promise<BandejaAprobacion> {
  return fetchConAuth<BandejaAprobacion>(
    `/aprobaciones/bandeja${construirQuery(params)}`,
    token,
  );
}

export async function reasignarPasoRevision(
  token: string,
  jornadaId: string,
  payload: { usuarioId?: string; rolId?: string },
): Promise<unknown> {
  return fetchConAuth(
    `/aprobaciones/jornada/${jornadaId}/reasignar`,
    token,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function listarNivelesAprobacion(
  token: string,
  proyectoId: string,
): Promise<
  Array<{ id: string; orden: number; usuarioId: string | null; rolId: string | null }>
> {
  return fetchConAuth(`/aprobaciones/proyecto/${proyectoId}/niveles`, token);
}

export async function guardarNivelesAprobacion(
  token: string,
  proyectoId: string,
  niveles: Array<{ orden: number; usuarioId?: string; rolId?: string }>,
): Promise<{
  niveles: Array<{ id: string; orden: number; usuarioId: string | null; rolId: string | null }>;
  advertencias: string[];
}> {
  return fetchConAuth(`/aprobaciones/proyecto/${proyectoId}/niveles`, token, {
    method: "PUT",
    body: JSON.stringify({ niveles }),
  });
}

export async function obtenerContadoresAprobacion(
  token: string,
): Promise<ContadoresAprobacion> {
  return fetchConAuth<ContadoresAprobacion>(
    `/aprobaciones/contadores`,
    token,
  );
}

export async function enviarJornadaARevision(
  token: string,
  jornadaId: string,
  notas?: string,
): Promise<unknown> {
  return fetchConAuth(`/jornadas/${jornadaId}/enviar-revision`, token, {
    method: "POST",
    body: JSON.stringify({ notas }),
  });
}

export async function subirJornadaAProyecto(
  token: string,
  jornadaId: string,
  notas?: string,
): Promise<unknown> {
  return fetchConAuth(`/jornadas/${jornadaId}/subir-proyecto`, token, {
    method: "POST",
    body: JSON.stringify({ notas }),
  });
}

export async function reenviarJornadaARevision(
  token: string,
  jornadaId: string,
  changeReason: string,
): Promise<unknown> {
  return fetchConAuth(`/jornadas/${jornadaId}/reenviar-revision`, token, {
    method: "POST",
    body: JSON.stringify({ changeReason }),
  });
}

export async function aprobarEntidad(
  token: string,
  payload: {
    entityType: EntidadRevisable;
    entityId: string;
    documentVersionId?: string;
    notes?: string;
  },
): Promise<unknown> {
  return fetchConAuth(`/aprobaciones/aprobar`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function rechazarEntidad(
  token: string,
  payload: {
    entityType: EntidadRevisable;
    entityId: string;
    category: CategoriaRechazo;
    reason: string;
    requestedCorrection: string;
    documentId?: string;
    evidenceId?: string;
  },
): Promise<unknown> {
  return fetchConAuth(`/aprobaciones/rechazar`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function descargarPdfDocumento(
  token: string,
  documentoId: string,
  versionId?: string,
): Promise<Blob> {
  const query = versionId ? `?versionId=${versionId}` : "";
  const respuesta = await fetchConToken(token, `${API_URL}/documentos/${documentoId}/archivo${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    let mensaje = cuerpo || respuesta.statusText;
    try {
      const json = JSON.parse(cuerpo) as { message?: string | string[] };
      if (typeof json.message === "string") mensaje = json.message;
      else if (Array.isArray(json.message)) mensaje = json.message.join(". ");
    } catch {
      // el cuerpo no era JSON
    }
    throw new Error(mensaje);
  }
  return respuesta.blob();
}

export async function listarDocumentosJornada(
  token: string,
  jornadaId: string,
): Promise<DocumentoJornada[]> {
  return fetchConAuth<DocumentoJornada[]>(
    `/documentos/jornada/${jornadaId}`,
    token,
  );
}

export async function listarAuditoria(
  token: string,
  params?: {
    projectId?: string;
    jornadaId?: string;
    entityId?: string;
    entityType?: string;
    action?: string;
    pagina?: number;
    limite?: number;
  },
): Promise<RespuestaPaginada<AuditLogItem>> {
  return fetchConAuth<RespuestaPaginada<AuditLogItem>>(
    `/auditoria${construirQuery(params)}`,
    token,
  );
}

export async function compararVersionesDocumento(
  token: string,
  documentoId: string,
  a: string,
  b: string,
): Promise<{
  documentoId: string;
  titulo?: string;
  campos: Array<{
    clave: string;
    etiqueta: string;
    tipo: string;
    versionAnterior: unknown;
    versionNueva: unknown;
    cambio: boolean;
  }>;
  versionA: {
    id: string;
    versionNumber: number;
    status: string;
    createdAt: string;
    changeReason?: string | null;
  };
  versionB: {
    id: string;
    versionNumber: number;
    status: string;
    createdAt: string;
    changeReason?: string | null;
  };
}> {
  return fetchConAuth(
    `/documentos/${documentoId}/versiones/comparar?a=${a}&b=${b}`,
    token,
  );
}

/** RF-24: documentos externos y expediente digital del proyecto. */

export async function subirDocumentoExterno(
  token: string,
  archivo: File,
  datos: SubirDocumentoExternoPayload,
): Promise<DocumentoExterno> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  formData.append("titulo", datos.titulo);
  if (datos.descripcion) formData.append("descripcion", datos.descripcion);
  formData.append("tipo", datos.tipo);
  formData.append("proyectoId", datos.proyectoId);
  if (datos.actividadId) formData.append("actividadId", datos.actividadId);
  if (datos.subactividadId)
    formData.append("subactividadId", datos.subactividadId);
  if (datos.jornadaId) formData.append("jornadaId", datos.jornadaId);
  if (datos.beneficiarioId)
    formData.append("beneficiarioId", datos.beneficiarioId);
  if (datos.asociacionId) formData.append("asociacionId", datos.asociacionId);
  if (datos.veredaId) formData.append("veredaId", datos.veredaId);

  const respuesta = await fetchConToken(token, `${API_URL}/documentos-externos`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    let mensaje = cuerpo || respuesta.statusText;
    try {
      const json = JSON.parse(cuerpo) as { message?: string | string[] };
      if (json.message) {
        mensaje = Array.isArray(json.message)
          ? json.message.join(" ")
          : json.message;
      }
    } catch {
      // el cuerpo no era JSON, se usa el texto crudo como mensaje
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }

  return respuesta.json() as Promise<DocumentoExterno>;
}

export async function listarDocumentosExternos(
  token: string,
  filtros: {
    proyectoId?: string;
    actividadId?: string;
    subactividadId?: string;
    jornadaId?: string;
    beneficiarioId?: string;
    asociacionId?: string;
    veredaId?: string;
    tipo?: string;
  },
): Promise<DocumentoExterno[]> {
  return fetchConAuth(
    `/documentos-externos${construirQuery(filtros)}`,
    token,
  );
}

export async function eliminarDocumentoExterno(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth(`/documentos-externos/${id}`, token, {
    method: "DELETE",
  });
}

export async function obtenerExpedienteProyecto(
  token: string,
  proyectoId: string,
): Promise<ExpedienteProyecto> {
  return fetchConAuth(`/proyectos/${proyectoId}/expediente`, token);
}

export interface ProgresoDescargaZip {
  /** Bytes ya recibidos del servidor. */
  recibidos: number;
  /** Tamaño aproximado del ZIP (suma de los archivos), si el servidor lo informa. */
  estimados: number | null;
  /** Archivos y jornadas que lleva el ZIP, si el servidor lo informa. */
  archivos: number | null;
  jornadas: number | null;
}

export async function descargarExpedienteZip(
  token: string,
  proyectoId: string,
  filtros: {
    desde?: string;
    hasta?: string;
    procesoId?: string;
    agenteId?: string;
    incluirExternos?: boolean;
    /** Descargar exactamente estas jornadas (las filtradas en la pantalla de jornadas). */
    jornadaIds?: string[];
  },
  opciones: {
    onProgreso?: (progreso: ProgresoDescargaZip) => void;
    signal?: AbortSignal;
  } = {},
): Promise<{ blob: Blob; nombre: string }> {
  const respuesta = await fetchConToken(token, 
    `${API_URL}/proyectos/${proyectoId}/expediente/descarga`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(filtros),
      signal: opciones.signal,
    },
  );
  if (!respuesta.ok) {
    const cuerpo = await respuesta.text();
    let mensaje = cuerpo || respuesta.statusText;
    try {
      const json = JSON.parse(cuerpo) as { message?: string | string[] };
      if (typeof json.message === "string") mensaje = json.message;
      else if (Array.isArray(json.message)) mensaje = json.message.join(" ");
    } catch {
      // el cuerpo no era JSON
    }
    throw new Error(mensaje);
  }
  const disposition = respuesta.headers.get("Content-Disposition") ?? "";
  const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const simple = disposition.match(/filename="([^"]+)"/);
  const nombre =
    (utf8?.[1] ? decodeURIComponent(utf8[1]) : simple?.[1]) || "expediente.zip";

  const numero = (cabecera: string) => {
    const valor = Number(respuesta.headers.get(cabecera));
    return Number.isFinite(valor) && valor > 0 ? valor : null;
  };
  const estimados = numero("X-Expediente-Bytes");
  const archivos = numero("X-Expediente-Archivos");
  const jornadas = numero("X-Expediente-Jornadas");

  if (!respuesta.body) {
    return { blob: await respuesta.blob(), nombre };
  }

  const lector = respuesta.body.getReader();
  const partes: Uint8Array<ArrayBuffer>[] = [];
  let recibidos = 0;
  opciones.onProgreso?.({ recibidos, estimados, archivos, jornadas });
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    partes.push(value);
    recibidos += value.byteLength;
    opciones.onProgreso?.({ recibidos, estimados, archivos, jornadas });
  }
  return { blob: new Blob(partes, { type: "application/zip" }), nombre };
}

/** Datos del beneficiario con los que se puede llenar una pregunta en el editor. */
export async function listarOrigenesAutocompletado(
  token: string,
): Promise<OrigenesAutocompletado> {
  return fetchConAuth<OrigenesAutocompletado>(
    "/formularios/autocompletado/origenes",
    token,
  );
}

/** Con qué dato de la ficha se llena cada pregunta, para cada beneficiario de la jornada. */
export async function obtenerAutocompletadoJornada(
  token: string,
  jornadaId: string,
): Promise<AutocompletadoJornada> {
  return fetchConAuth<AutocompletadoJornada>(
    `/formularios/autocompletado/jornada/${jornadaId}`,
    token,
  );
}

/** Corrección de un administrador: cambia cualquier respuesta y queda en la auditoría. */
export async function corregirEnvioFormulario(
  token: string,
  envioId: string,
  payload: { respuestas: Array<{ claveCampo: string; valor: unknown }>; motivo: string },
): Promise<EnvioFormularioResumen> {
  return fetchConAuth<EnvioFormularioResumen>(
    `/formularios/envios/${envioId}/correccion`,
    token,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
}

// ---------------------------------------------------------------------------
// Líneas productivas
// ---------------------------------------------------------------------------

export async function buscarLineasProductivas(
  token: string,
  busqueda?: string,
): Promise<LineaProductiva[]> {
  return fetchConAuth<LineaProductiva[]>(
    `/lineas-productivas${construirQuery({ busqueda: busqueda || undefined, limite: 20 })}`,
    token,
  );
}

export async function listarLineasProductivasProyecto(
  token: string,
  proyectoId: string,
): Promise<LineaProductivaProyecto[]> {
  return fetchConAuth<LineaProductivaProyecto[]>(
    `/proyectos/${proyectoId}/lineas-productivas`,
    token,
  );
}

export async function listarBeneficiariosDeLinea(
  token: string,
  proyectoId: string,
  lineaId: string,
): Promise<BeneficiarioResumen[]> {
  return fetchConAuth<BeneficiarioResumen[]>(
    `/proyectos/${proyectoId}/lineas-productivas/${lineaId}/beneficiarios`,
    token,
  );
}

/** Líneas con beneficiarios del catálogo que aún no están en el proyecto (solo agrícolas). */
export async function listarLineasDisponiblesProyecto(
  token: string,
  proyectoId: string,
): Promise<LineaProductivaProyecto[]> {
  return fetchConAuth<LineaProductivaProyecto[]>(
    `/proyectos/${proyectoId}/lineas-productivas/disponibles`,
    token,
  );
}

export async function listarDisponiblesDeLinea(
  token: string,
  proyectoId: string,
  lineaId: string,
): Promise<BeneficiarioResumen[]> {
  return fetchConAuth<BeneficiarioResumen[]>(
    `/proyectos/${proyectoId}/lineas-productivas/${lineaId}/disponibles`,
    token,
  );
}

export async function obtenerAdministracionLineas(
  token: string,
): Promise<AdministracionLineasProductivas> {
  return fetchConAuth<AdministracionLineasProductivas>(
    "/lineas-productivas/administracion",
    token,
  );
}

export async function renombrarLineaProductiva(
  token: string,
  id: string,
  nombre: string,
): Promise<LineaProductiva> {
  return fetchConAuth<LineaProductiva>(`/lineas-productivas/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ nombre }),
  });
}

export async function unificarLineasProductivas(
  token: string,
  destinoId: string,
  origenIds: string[],
): Promise<ResultadoUnificarLineas> {
  return fetchConAuth<ResultadoUnificarLineas>(
    "/lineas-productivas/unificar",
    token,
    { method: "POST", body: JSON.stringify({ destinoId, origenIds }) },
  );
}

export async function eliminarLineaProductiva(
  token: string,
  id: string,
): Promise<void> {
  return fetchConAuth<void>(`/lineas-productivas/${id}`, token, {
    method: "DELETE",
  });
}

/** Revisión de Territorio: escribe la ubicación correcta (queda confirmada). */
export async function corregirUbicacionBeneficiario(
  token: string,
  id: string,
  payload: { latitud: number; longitud: number; altitud?: number | null },
): Promise<Beneficiario> {
  return fetchConAuth<Beneficiario>(`/beneficiarios/${id}/ubicacion`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

/** Revisión de Territorio: la ubicación actual es correcta aunque parezca dudosa. */
export async function confirmarUbicacionBeneficiario(
  token: string,
  id: string,
): Promise<Beneficiario> {
  return fetchConAuth<Beneficiario>(
    `/beneficiarios/${id}/ubicacion/confirmar`,
    token,
    { method: "POST" },
  );
}

export async function listarTerritorioBeneficiarios(
  token: string,
): Promise<RespuestaTerritorioBeneficiarios> {
  return fetchConAuth<RespuestaTerritorioBeneficiarios>(
    "/beneficiarios/territorio",
    token,
  );
}

/* ─── Línea base del proyecto ─── */

export async function obtenerLineaBaseProyecto(
  token: string,
  proyectoId: string,
): Promise<EstadoLineaBaseProyecto> {
  return fetchConAuth<EstadoLineaBaseProyecto>(
    `/proyectos/${proyectoId}/linea-base`,
    token,
  );
}

export async function configurarLineaBaseProyecto(
  token: string,
  proyectoId: string,
  plantillaFormularioId: string | null,
): Promise<EstadoLineaBaseProyecto> {
  return fetchConAuth<EstadoLineaBaseProyecto>(
    `/proyectos/${proyectoId}/linea-base/configuracion`,
    token,
    { method: "PUT", body: JSON.stringify({ plantillaFormularioId }) },
  );
}

export async function listarBeneficiariosLineaBase(
  token: string,
  proyectoId: string,
  params?: {
    pagina?: number;
    limite?: number;
    estado?: EstadoLineaBase;
    busqueda?: string;
  },
): Promise<PaginaBeneficiariosLineaBase> {
  return fetchConAuth<PaginaBeneficiariosLineaBase>(
    `/proyectos/${proyectoId}/linea-base/beneficiarios${construirQuery(params)}`,
    token,
  );
}

export async function altaRapidaBeneficiarioLineaBase(
  token: string,
  proyectoId: string,
  datos: {
    nombres: string;
    apellidos: string;
    numeroDocumento: string;
    tipoDocumento?: string;
  },
): Promise<FilaBeneficiarioLineaBase> {
  return fetchConAuth<FilaBeneficiarioLineaBase>(
    `/proyectos/${proyectoId}/linea-base/beneficiarios`,
    token,
    { method: "POST", body: JSON.stringify(datos) },
  );
}

export async function asignarLineaBase(
  token: string,
  proyectoId: string,
  datos: {
    beneficiarioIds: string[];
    tecnicoId: string;
    fecha?: string;
    observaciones?: string;
  },
): Promise<ResultadoAsignacionLineaBase> {
  return fetchConAuth<ResultadoAsignacionLineaBase>(
    `/proyectos/${proyectoId}/linea-base/jornadas`,
    token,
    { method: "POST", body: JSON.stringify(datos) },
  );
}

export async function obtenerDetalleJornadaLineaBase(
  token: string,
  proyectoId: string,
  jornadaId: string,
): Promise<DetalleJornadaLineaBase> {
  return fetchConAuth<DetalleJornadaLineaBase>(
    `/proyectos/${proyectoId}/linea-base/jornadas/${jornadaId}`,
    token,
  );
}

/** Excel de línea base del proyecto: una fila por beneficiario, una columna por pregunta. */
export async function descargarExcelLineaBase(
  token: string,
  proyectoId: string,
): Promise<{ blob: Blob; nombreArchivo: string }> {
  const respuesta = await fetchConToken(
    token,
    `${API_URL}/proyectos/${proyectoId}/linea-base/excel`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!respuesta.ok) throw await errorDeRespuesta(respuesta);
  const disposicion = respuesta.headers.get("Content-Disposition") ?? "";
  const nombre = /filename="?([^";]+)"?/.exec(disposicion)?.[1];
  return {
    blob: await respuesta.blob(),
    nombreArchivo: nombre ? decodeURIComponent(nombre) : "linea-base.xlsx",
  };
}

/* ─── Vínculos pregunta -> dato del beneficiario ─── */

export async function obtenerDestinosVinculo(
  token: string,
): Promise<DestinosVinculo> {
  return fetchConAuth<DestinosVinculo>("/formularios/vinculos/destinos", token);
}

export async function crearDatoAdicionalBeneficiario(
  token: string,
  etiqueta: string,
  tipo: TipoCampoBeneficiario,
): Promise<DestinoVinculo> {
  return fetchConAuth<DestinoVinculo>(
    "/formularios/vinculos/datos-adicionales",
    token,
    { method: "POST", body: JSON.stringify({ etiqueta, tipo }) },
  );
}

/* ─── Veredas PDET ─── */

export async function listarVeredasPdet(
  token: string,
  params?: {
    municipioId?: string;
    departamentoId?: string;
    busqueda?: string;
    incluirInactivas?: boolean;
    pagina?: number;
    limite?: number;
  },
): Promise<{ datos: VeredaPdet[]; total: number; pagina: number; limite: number }> {
  return fetchConAuth(`/territorios/veredas-pdet${construirQuery(params)}`, token);
}

export async function obtenerCatalogoVeredasPdet(
  token: string,
  proyectoId?: string,
): Promise<CatalogoVeredasPdet> {
  return fetchConAuth<CatalogoVeredasPdet>(
    `/territorios/veredas-pdet/catalogo${construirQuery({ proyectoId })}`,
    token,
  );
}

export async function crearVeredaPdet(
  token: string,
  datos: {
    municipioId: string;
    codigo: string;
    nombre: string;
    subregion?: string;
    veredaDaneId?: string | null;
  },
): Promise<VeredaPdet> {
  return fetchConAuth<VeredaPdet>("/territorios/veredas-pdet", token, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

export async function actualizarVeredaPdet(
  token: string,
  id: string,
  datos: {
    nombre?: string;
    subregion?: string | null;
    veredaDaneId?: string | null;
    estaActivo?: boolean;
  },
): Promise<VeredaPdet> {
  return fetchConAuth<VeredaPdet>(`/territorios/veredas-pdet/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(datos),
  });
}

async function subirArchivoPdet<T>(
  token: string,
  ruta: string,
  archivo: File,
  mapeo?: MapeoVeredasPdet,
): Promise<T> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  if (mapeo) formData.append("mapeo", JSON.stringify(mapeo));
  const respuesta = await fetchConToken(token, `${API_URL}${ruta}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!respuesta.ok) throw await errorDeRespuesta(respuesta);
  return respuesta.json() as Promise<T>;
}

export function analizarArchivoVeredasPdet(token: string, archivo: File) {
  return subirArchivoPdet<AnalisisVeredasPdet>(
    token,
    "/territorios/veredas-pdet/importar/analizar",
    archivo,
  );
}

export function previsualizarVeredasPdet(
  token: string,
  archivo: File,
  mapeo: MapeoVeredasPdet,
) {
  return subirArchivoPdet<{ filas: FilaPreviewPdet[]; totales: TotalesImportacionPdet }>(
    token,
    "/territorios/veredas-pdet/importar/previsualizar",
    archivo,
    mapeo,
  );
}

export function importarVeredasPdet(
  token: string,
  archivo: File,
  mapeo: MapeoVeredasPdet,
) {
  return subirArchivoPdet<{ totales: TotalesImportacionPdet; errores: FilaPreviewPdet[] }>(
    token,
    "/territorios/veredas-pdet/importar",
    archivo,
    mapeo,
  );
}

// ---------- Métricas ----------

function paramsMetricas(f: {
  proyectoId?: string;
  desde?: string;
  hasta?: string;
}): string {
  const p = new URLSearchParams();
  if (f.proyectoId) p.set("proyectoId", f.proyectoId);
  if (f.desde) p.set("desde", f.desde);
  if (f.hasta) p.set("hasta", f.hasta);
  const q = p.toString();
  return q ? `?${q}` : "";
}

export type FiltroMetricasApi = {
  proyectoId?: string;
  desde?: string;
  hasta?: string;
};

export function obtenerMetricaJornadas(token: string, f: FiltroMetricasApi) {
  return fetchConAuth<MetricaJornadas>(
    `/metricas/jornadas${paramsMetricas(f)}`,
    token,
  );
}

export function obtenerMetricaLineas(token: string, f: FiltroMetricasApi) {
  return fetchConAuth<MetricaLineaProductiva[]>(
    `/metricas/lineas-productivas${paramsMetricas(f)}`,
    token,
  );
}

export function obtenerMetricaTendencia(token: string, proyectoId?: string) {
  return fetchConAuth<{ meses: MetricaTendenciaMes[] }>(
    `/metricas/tendencia${paramsMetricas({ proyectoId })}`,
    token,
  );
}

export function obtenerMetasRiesgo(token: string, proyectoId?: string) {
  return fetchConAuth<MetricaMetaRiesgo[]>(
    `/metricas/metas-riesgo${paramsMetricas({ proyectoId })}`,
    token,
  );
}

export function obtenerAvanceMensual(
  token: string,
  proyectoId: string,
  anio: number,
  mes: number,
) {
  return fetchConAuth<MetricaAvanceMensual>(
    `/metricas/proyectos/${proyectoId}/avance-mensual?anio=${anio}&mes=${mes}`,
    token,
  );
}

/** Sin proyectoId: todos los proyectos activos visibles (mapa del dashboard). */
export function obtenerMetricaTerritorio(
  token: string,
  proyectoId: string | undefined,
  f: { desde?: string; hasta?: string },
) {
  return fetchConAuth<MetricaTerritorio>(
    proyectoId
      ? `/metricas/proyectos/${proyectoId}/territorio${paramsMetricas(f)}`
      : `/metricas/territorio${paramsMetricas(f)}`,
    token,
  );
}
