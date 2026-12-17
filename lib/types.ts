/** Qué proyectos alcanza un rol (alineado con backend). */
export type NivelAccesoRol =
  | "TOTAL"
  | "TERRITORIAL"
  | "PROYECTOS_ASIGNADOS"
  | "JORNADAS_ASIGNADAS";

export const NIVELES_ACCESO_ROL: ReadonlyArray<{
  valor: NivelAccesoRol;
  etiqueta: string;
  descripcion: string;
}> = [
  {
    valor: "TOTAL",
    etiqueta: "Todos los proyectos",
    descripcion: "Ve y gestiona todos los proyectos.",
  },
  {
    valor: "TERRITORIAL",
    etiqueta: "Por territorio",
    descripcion:
      "Proyectos de las regiones, departamentos o municipios asignados al usuario.",
  },
  {
    valor: "PROYECTOS_ASIGNADOS",
    etiqueta: "Proyecto asignado",
    descripcion: "Solo los proyectos donde el usuario está asignado.",
  },
  {
    valor: "JORNADAS_ASIGNADAS",
    etiqueta: "Jornadas asignadas",
    descripcion: "Solo las jornadas donde el usuario es responsable o equipo.",
  },
];

/** Nivel más amplio entre varios roles (con varios roles gana el mayor). */
export function nivelAccesoDeRoles(
  roles: Pick<Rol, "nivelAcceso">[],
): NivelAccesoRol {
  const orden = NIVELES_ACCESO_ROL.map((n) => n.valor);
  let mejor = orden.length - 1;
  for (const rol of roles) {
    const idx = orden.indexOf(rol.nivelAcceso ?? "PROYECTOS_ASIGNADOS");
    if (idx !== -1 && idx < mejor) mejor = idx;
  }
  return orden[mejor];
}

export function etiquetaNivelAcceso(nivel?: NivelAccesoRol): string {
  return (
    NIVELES_ACCESO_ROL.find((n) => n.valor === nivel)?.etiqueta ??
    "Proyecto asignado"
  );
}

export interface Rol {
  id: string;
  nombre: string;
  descripcion?: string;
  esSistema?: boolean;
  nivelAcceso?: NivelAccesoRol;
}

export interface Permiso {
  id: string;
  clave: string;
  modulo: string;
  accion: string;
  descripcion?: string;
  orden: number;
}

export interface ModuloPermisos {
  modulo: string;
  permisos: Permiso[];
}

export interface RolDetalle {
  id: string;
  nombre: string;
  descripcion?: string;
  esSistema: boolean;
  estaActivo: boolean;
  nivelAcceso: NivelAccesoRol;
  permisoIds: string[];
  permisoClaves: string[];
  conteoPermisos: number;
  conteoUsuarios: number;
}

/** Permisos que el rol CUANTIVA no puede perder (alineado con backend). */
export const PERMISOS_CRITICOS_CUANTIVA: readonly string[] = [
  "roles.ver",
  "roles.crear",
  "roles.editar",
  "roles.eliminar",
  "usuarios.ver",
  "usuarios.editar",
  "usuarios.gestionar_roles",
] as const;

export const ETIQUETAS_ROL: Record<string, string> = {
  CUANTIVA: "Cuantiva",
  ADMINISTRADOR: "Administrador",
  PROFESIONAL_OFICINA_PROYECTOS: "Profesional oficina de proyectos",
  COORDINADOR_DEPARTAMENTAL: "Coordinador departamental",
  COORDINADOR_ZONA: "Coordinador de zona",
  COORDINADOR_PROYECTO: "Coordinador de proyecto",
  PROFESIONAL_APOYO: "Profesional de apoyo",
  CAMPO: "Técnico",
  VISUALIZADOR: "Visualizador",
  // legacy
  COORDINADOR: "Coordinador",
  TECNICO: "Técnico",
};

export function etiquetaRol(nombre: string): string {
  return (
    ETIQUETAS_ROL[nombre] ??
    nombre
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/^\w/, (c) => c.toUpperCase())
  );
}

export interface Usuario {
  id: string;
  firebaseUid: string;
  correo: string;
  nombreCompleto: string;
  urlFoto: string | null;
  estaActivo: boolean;
  creadoEn: string;
  roles: Rol[];
  permisos?: string[];
}

export interface UsuarioResumen {
  id: string;
  nombreCompleto: string;
  correo?: string;
}

export type EstadoProyecto =
  | "BORRADOR"
  | "ACTIVO"
  | "SUSPENDIDO"
  | "COMPLETADO";

export type TipoProyecto = "AGRICOLA" | "AMBIENTAL" | "TURISMO" | "OTRO";

export type OrdenProyecto =
  | "nombre_asc"
  | "nombre_desc"
  | "creado_asc"
  | "creado_desc";

export type EstadoAvanceActividad = "PENDIENTE" | "COMPLETADA";

export type EstadoJornada =
  | "PLANIFICADA"
  | "EN_PROGRESO"
  | "COMPLETADA"
  | "CANCELADA";

export type EstadoFuncional =
  | "BORRADOR"
  | "CAPTURADO"
  | "SINCRONIZADO"
  | "EN_REVISION"
  | "APROBADO"
  | "RECHAZADO"
  | "EN_CORRECCION";

export type TipoJornada = "INDIVIDUAL" | "GRUPAL";

export type CategoriaRechazo =
  | "INFORMACION_INCOMPLETA"
  | "DOCUMENTO_INCORRECTO"
  | "FIRMA_FALTANTE"
  | "EVIDENCIA_FALTANTE"
  | "FOTOGRAFIA_INVALIDA"
  | "FOTOGRAFIA_BORROSA"
  | "UBICACION_INCORRECTA"
  | "BENEFICIARIO_INCORRECTO"
  | "ASOCIACION_INCORRECTA"
  | "INCONSISTENCIA_FORMULARIO_DOCUMENTO"
  | "OTRO";

export type EntidadRevisable = "JORNADA" | "DOCUMENTO" | "EVIDENCIA";

export type AccionAuditoria =
  | "CREATE"
  | "UPDATE"
  | "DELETE_LOGICAL"
  | "SUBMIT_FOR_REVIEW"
  | "APPROVE"
  | "REJECT"
  | "RESUBMIT"
  | "GENERATE_DOCUMENT"
  | "CREATE_VERSION"
  | "SYNC";

export type EstadoEjecucionJornada = "PENDIENTE" | "EN_PROGRESO" | "COMPLETADA";

export interface BeneficiarioResumen {
  id: string;
  nombres: string;
  apellidos: string;
  numeroDocumento?: string;
  lineaProductiva?: string | null;
  /** Solo al listar candidatos por línea productiva. */
  municipio?: string | null;
  estaActivoEnProyecto?: boolean;
  reemplazaA?: BeneficiarioResumen;
  reemplazadoPor?: BeneficiarioResumen;
  reemplazadoEn?: string | null;
  /** Solo en el listado paginado del proyecto. */
  datosAdicionales?: DatosAdicionales;
}

export type TipoAsociacion = "ASOCIACION" | "OAM";

export interface AsociacionResumen {
  id: string;
  nombre: string;
  tipo?: TipoAsociacion;
}

export function etiquetaOrganizacion(item: {
  nombre: string;
  tipo?: TipoAsociacion | null;
}) {
  return item.tipo === "OAM" ? `OAM · ${item.nombre}` : item.nombre;
}

export interface VeredaResumen {
  id: string;
  nombre: string;
  codigo?: string;
  latitud?: number;
  longitud?: number;
}

export interface MunicipioResumen {
  id: string;
  nombre: string;
  codigo?: string;
  departamentoNombre?: string;
}

export interface PuntoGeocerca {
  latitud: number;
  longitud: number;
}

export interface Geocerca {
  id: string;
  proyectoId: string;
  nombre: string;
  descripcion?: string | null;
  color: string;
  puntos: PuntoGeocerca[];
  creadoEn: string;
  actualizadoEn: string;
}

export interface CrearGeocercaPayload {
  nombre: string;
  descripcion?: string;
  color?: string;
  puntos: PuntoGeocerca[];
}

export interface ActualizarGeocercaPayload {
  nombre?: string;
  descripcion?: string;
  color?: string;
  puntos?: PuntoGeocerca[];
}

export interface Proyecto {
  id: string;
  nombre: string;
  descripcion?: string;
  tipo: TipoProyecto;
  estado: EstadoProyecto;
  fechaInicio?: string;
  fechaFin?: string;
  creadoEn: string;
  actualizadoEn: string;
  conteoBeneficiarios?: number;
  progresoPorcentaje?: number;
  beneficiarioPrincipal?: BeneficiarioResumen;
  beneficiarios?: BeneficiarioResumen[];
  beneficiariosReemplazados?: BeneficiarioResumen[];
  asociacionPrincipal?: AsociacionResumen;
  asociaciones?: AsociacionResumen[];
  personal?: UsuarioResumen[];
  veredas?: VeredaResumen[];
  municipios?: MunicipioResumen[];
}

export interface RespuestaPaginada<T> {
  datos: T[];
  total: number;
  pagina: number;
  limite: number;
  totalPaginas: number;
}

export interface KpisDashboard {
  proyectosActivos: number;
  totalProyectos: number;
  jornadasRegistradas: number;
  agentesEnCampo: number;
  proyectosRecientes: Proyecto[];
}

export interface MedidoresCumplimiento {
  cumplimientoPlan: number;
  coberturaTerritorial: number;
  jornadasConEvidencia: number;
  jornadasMesActual: number;
}

export interface SerieMensualDashboard {
  mes: string;
  jornadas: number;
  formularios: number;
  beneficiariosAtendidos: number;
}

export interface ProgresoProyectoDashboard {
  proyectoId: string;
  nombre: string;
  tipo: TipoProyecto;
  progresoPorcentaje: number;
  conteoBeneficiarios: number;
}

export interface ProyectoEnVeredaCobertura {
  proyectoId: string;
  nombre: string;
  estado: EstadoProyecto;
  progresoPorcentaje: number;
  beneficiarios: number;
}

export interface VeredaCobertura {
  veredaId: string;
  nombre: string;
  municipio: string;
  departamento: string;
  latitud: number;
  longitud: number;
  proyectos: ProyectoEnVeredaCobertura[];
}

export interface JornadaGeorefDashboard {
  jornadaId: string;
  nombre: string;
  latitud: number;
  longitud: number;
  estado: EstadoJornada;
  fecha?: string;
  descripcion: string;
}

export interface SeguimientoCampoDashboard {
  proyectoId: string;
  nombreProyecto: string;
  jornadas: JornadaGeorefDashboard[];
  progresoAvancePorcentaje: number;
}

export interface JornadaRecienteDashboard {
  id: string;
  proyectoNombre: string;
  veredaNombre: string;
  tecnico: string;
  estado: EstadoJornada;
  fecha: string;
}

export interface ProyectoFiltroDashboard {
  id: string;
  nombre: string;
  tipo: TipoProyecto;
  estado: EstadoProyecto;
}

export interface DashboardCompleto {
  kpis: KpisDashboard;
  medidores: MedidoresCumplimiento;
  actividadMensual: SerieMensualDashboard[];
  progresoProyectos: ProgresoProyectoDashboard[];
  veredasCobertura: VeredaCobertura[];
  seguimientoDestacado: SeguimientoCampoDashboard | null;
  jornadasRecientes: JornadaRecienteDashboard[];
}

export type TipoWidgetDashboard =
  | "KPI"
  | "MEDIDOR"
  | "METRICA"
  | "GRAFICA"
  | "MAPA"
  | "TABLA"
  | "LISTA";

export type TamanoWidgetDashboard =
  | "PEQUENO"
  | "MEDIANO"
  | "GRANDE"
  | "COMPLETO";

export interface WidgetDisponible {
  clave: string;
  titulo: string;
  descripcion?: string;
  tipo: TipoWidgetDashboard;
  tamanosPermitidos: TamanoWidgetDashboard[];
  tamanoPorDefecto: TamanoWidgetDashboard;
}

export interface ItemPreferenciaDashboard {
  widgetClave: string;
  posicion: number;
  tamano: TamanoWidgetDashboard;
  visible: boolean;
}

export type OrigenConfiguracionDashboard = "PROPIA" | "PLANTILLA" | "FABRICA";

export interface ConfiguracionDashboard {
  items: ItemPreferenciaDashboard[];
  esPorDefecto: boolean;
  origen: OrigenConfiguracionDashboard;
}

export interface RolResumenPlantilla {
  id: string;
  nombre: string;
  etiqueta?: string;
}

export interface PlantillaDashboard {
  id: string;
  nombre: string;
  descripcion?: string;
  items: ItemPreferenciaDashboard[];
  rolesAsignados: RolResumenPlantilla[];
  creadoEn: string;
  actualizadoEn: string;
}

export interface CrearPlantillaDashboardPayload {
  nombre: string;
  descripcion?: string;
  items: ItemPreferenciaDashboard[];
}

export interface ActualizarPlantillaDashboardPayload {
  nombre?: string;
  descripcion?: string;
  items?: ItemPreferenciaDashboard[];
}

export interface CompatibilidadRolWidget {
  widgetClave: string;
  permisoRequerido?: string;
  rolesCompatibles: RolResumenPlantilla[];
  rolesIncompatibles: RolResumenPlantilla[];
}

export interface CompletadaPor {
  id: string;
  nombreCompleto: string;
}

export interface MetaPeriodoPlan {
  id: string;
  anio: number;
  mes: number;
  cantidadPlaneada: number;
  ejecutado: number;
  progresoPorcentaje: number;
}

export interface MetaPlan {
  id: string;
  nombre: string;
  unidadMedida: string;
  cantidadTotal: number;
  /** Solo informe mensual: ejecutado antes de usar la plataforma. */
  acumuladoAnterior: number | null;
  /** Solo informe mensual: total del convenio; null usa cantidadTotal. */
  totalConvenio: number | null;
  orden: number;
  estaActivo: boolean;
  ejecutadoTotal: number;
  progresoPorcentaje: number;
  periodos?: MetaPeriodoPlan[];
}

export interface ProcesoPlan {
  id: string;
  nombre: string;
  descripcion?: string;
  orden: number;
  estaActivo: boolean;
  progresoPorcentaje: number;
  metas?: MetaPlan[];
}

export interface SubactividadPlan {
  id: string;
  nombre: string;
  descripcion?: string;
  objetivo?: string;
  orden: number;
  estaActivo: boolean;
  estadoAvance: EstadoAvanceActividad;
  notaCompletado?: string;
  completadaEn?: string;
  completadaPor?: CompletadaPor;
  progresoPorcentaje: number;
  lineaProductiva?: LineaProductiva | null;
  procesos?: ProcesoPlan[];
}

export interface ActividadPlan {
  id: string;
  nombre: string;
  descripcion?: string;
  orden: number;
  estaActivo: boolean;
  estadoAvance: EstadoAvanceActividad;
  notaCompletado?: string;
  completadaEn?: string;
  completadaPor?: CompletadaPor;
  progresoPorcentaje: number;
  subactividades?: SubactividadPlan[];
}

export interface PlanProyecto {
  proyectoId: string;
  actividades: ActividadPlan[];
  progresoPorcentaje: number;
}

export interface ProgresoProyecto {
  proyectoId: string;
  progresoPorcentaje: number;
  actividadesTotal: number;
  actividadesCompletadas: number;
}

/** Agregados de la pestaña Resumen (GET /proyectos/:id/resumen). */
export interface ResumenProyecto {
  progreso: number;
  jornadas: number;
  formularios: number;
  actividades: { completadas: number; total: number };
  fechas: { inicio: string | null; fin: string | null };
  equipo: {
    total: number;
    porRol: Array<{
      rolId: string | null;
      rol: string;
      descripcion: string | null;
      total: number;
      muestra: Array<{ id: string; nombre: string; iniciales: string }>;
    }>;
  };
  contraparte: {
    beneficiarios: number;
    asociaciones: number;
    /** municipio null = beneficiarios sin municipio (siempre al final). */
    porMunicipio: Array<{ municipio: string | null; total: number }>;
    conVereda: number;
  };
}

/** Persona del equipo en el modal del Resumen (GET /proyectos/:id/resumen/equipo). */
export interface MiembroEquipoResumen {
  id: string;
  nombre: string;
  correo: string;
  urlFoto: string | null;
  estaActivo: boolean;
  rolId: string | null;
  rol: string;
  otrosRoles: string[];
}

export interface EstadisticasProyecto {
  conteoBeneficiarios: number;
  conteoJornadas: number;
  conteoFormulariosEnviados: number;
  porcentajeAvanceIndicadores: number;
}

export interface JornadaActividadItem {
  id: string;
  actividad: { id: string; nombre: string };
  subactividad?: { id: string; nombre: string };
  estadoEjecucion: EstadoEjecucionJornada;
  nota?: string;
  orden: number;
}

export interface MetaResumenJornada {
  id: string;
  nombre: string;
  unidadMedida: string;
  cantidadTotal?: number;
  ejecutadoTotal?: number;
  procesoNombre?: string;
  subactividadNombre?: string;
  actividadNombre?: string;
}

export interface JornadaAsistente {
  id: string;
  nombreCompleto: string;
  documento?: string | null;
  firmaDataUrl?: string | null;
  firmadoEn?: string | null;
  orden: number;
}

/**
 * Situación de una jornada: une estado operativo y revisión en categorías
 * excluyentes (misma regla que el backend, utils/situacion-jornada.ts).
 */
export type SituacionJornada =
  | "PLANIFICADA"
  | "EN_CURSO"
  | "EN_REVISION"
  | "EN_CORRECCION"
  | "APROBADA"
  | "CANCELADA";

export interface JornadaResumida {
  id: string;
  fecha: string;
  nombre: string | null;
}

export interface ResumenJornadas {
  /** Sin contar canceladas. */
  total: number;
  porSituacion: Record<SituacionJornada, number>;
  planificadasVencidas: number;
  agentes: number;
  proxima: JornadaResumida | null;
  ultimaAprobada: JornadaResumida | null;
}

export interface HermanoGrupoJornada {
  id: string;
  estado: EstadoJornada;
  estadoFuncional?: EstadoFuncional;
  tecnicoResponsable?: { id: string; nombre: string };
  beneficiarios?: { id: string; nombre: string }[];
}

export interface EvidenciaJornada {
  id: string;
  tipo: string;
  nombreArchivo: string;
  urlArchivo?: string | null;
  urlMiniatura?: string | null;
  tipoMime: string;
  capturadoEn: string;
  estado?: string;
}

export interface Jornada {
  id: string;
  /** Fecha con la que cuenta en métricas y filtros (puede haberla movido un administrador). */
  fecha: string;
  /** Fecha antes de que un administrador la cambiara; null si nunca se cambió. */
  fechaOriginal?: string | null;
  fechaCambiadaEn?: string | null;
  fechaCambiadaPorNombre?: string | null;
  motivoCambioFecha?: string | null;
  estado: EstadoJornada;
  estadoFuncional?: EstadoFuncional;
  requiereRevision?: boolean;
  tipo?: TipoJornada;
  fase?: FaseFormulario;
  nombre?: string | null;
  observaciones?: string;
  cantidadEjecutada?: number;
  proyecto?: { id: string; nombre: string };
  meta?: MetaResumenJornada;
  vereda?: { id: string; nombre: string };
  municipio?: { id: string; nombre: string };
  geocerca?: { id: string; nombre: string };
  tecnicoResponsable?: { id: string; nombre: string };
  beneficiarios?: { id: string; nombre: string }[];
  asociaciones?: { id: string; nombre: string; tipo?: TipoAsociacion }[];
  actividades?: JornadaActividadItem[];
  asistentes?: JornadaAsistente[];
  evidencias?: EvidenciaJornada[];
  grupoJornadaId?: string | null;
  grupo?: HermanoGrupoJornada[];
  plantillaFormulario?: {
    id: string;
    nombre: string;
    tipoPlantilla?: TipoPlantillaFormulario;
    version?: number;
  } | null;
}

export interface ContadoresAprobacion {
  borradores: number;
  enRevision: number;
  rechazadas: number;
  enCorreccion: number;
  aprobadas: number;
  pendientesRevision: number;
}

export interface RechazoAbiertoBandeja {
  id: string;
  entityType: EntidadRevisable;
  category: CategoriaRechazo;
  reason: string;
  requestedCorrection: string;
  rejectedAt: string;
  rejectedBy: string | null;
}

export interface PasoSeguimientoBandeja {
  orden: number;
  estado: "PENDIENTE" | "APROBADO" | "RECHAZADO";
  tipo: "USUARIO" | "ROL";
  etiqueta: string;
  resueltoPor: string | null;
  contenidoCambio: boolean;
}

export interface ItemBandejaAprobacion {
  id: string;
  fecha: string;
  nombre?: string | null;
  tipo?: TipoJornada;
  fase?: FaseFormulario;
  estado: EstadoJornada;
  estadoFuncional: EstadoFuncional;
  proyecto: { id: string; nombre: string } | null;
  tecnicoResponsable: { id: string; nombre: string } | null;
  meta: { id: string; nombre: string } | null;
  vereda: { id: string; nombre: string } | null;
  editable: boolean;
  modo?: "LEGACY" | "NIVELES";
  pasos?: PasoSeguimientoBandeja[];
  pasoPendiente?: { orden: number; total: number } | null;
  puedeAprobar?: boolean;
  puedeRechazar?: boolean;
  /** Solo llega a quien tiene proyectos.editar. */
  sinCandidatos?: boolean;
  rechazosAbiertos: RechazoAbiertoBandeja[];
}

export interface BandejaAprobacion {
  vista: "tecnico" | "supervisor" | "coordinacion";
  contadores: ContadoresAprobacion;
  items: ItemBandejaAprobacion[];
  total: number;
  pagina: number;
  limite: number;
  hayMas: boolean;
}

export interface AuditLogItem {
  id: string;
  entityType: string;
  entityId: string;
  field?: string | null;
  previousValue?: unknown;
  newValue?: unknown;
  reason?: string | null;
  action: AccionAuditoria;
  userId: string;
  userRole: string;
  createdAt: string;
  projectId: string;
  jornadaId?: string | null;
  documentId?: string | null;
  documentVersionId?: string | null;
  source?: string | null;
}

export interface DocumentoVersion {
  id: string;
  versionNumber: number;
  status: string;
  changeReason?: string | null;
  filePath?: string | null;
  previousVersionId?: string | null;
  createdAt: string;
  snapshot?: Record<string, unknown> | null;
}

export interface PersonaExpediente {
  id: string;
  nombres: string;
  apellidos: string;
}

export interface JornadaExpediente {
  id: string;
  fecha: string;
  nombre?: string | null;
  tecnicoResponsableNombre?: string | null;
  beneficiarios?: PersonaExpediente[];
}

export interface DocumentoJornada {
  id: string;
  tipo: string;
  titulo: string;
  estadoFuncional: EstadoFuncional;
  versionVigenteId?: string | null;
  versiones?: DocumentoVersion[];
  jornada?: JornadaExpediente | null;
  creadoEn: string;
}

export interface EvidenciaExpediente {
  id: string;
  tipo: string;
  nombreArchivo: string;
  urlArchivo?: string | null;
  tipoMime: string;
  capturadoEn: string;
  estadoFuncional: EstadoFuncional;
  jornada: JornadaExpediente;
}

export interface AdjuntoFormulario {
  etiqueta: string;
  tipoCampo: string;
  url: string;
}

export interface FormularioExpediente {
  id: string;
  enviadoEn: string;
  plantillaNombre: string;
  usuarioNombre?: string | null;
  jornada: JornadaExpediente;
  adjuntos: AdjuntoFormulario[];
}

export type TipoDocumentoExterno =
  | "PDF"
  | "WORD"
  | "EXCEL"
  | "ESCANEO"
  | "FOTO"
  | "ACTA_TERCERO"
  | "OTRO";

export interface DocumentoExterno {
  id: string;
  titulo: string;
  descripcion?: string | null;
  tipo: TipoDocumentoExterno;
  nombreArchivo: string;
  urlArchivo: string;
  tipoMime: string;
  tamanoArchivo: number;
  proyectoId: string;
  actividadId?: string | null;
  actividad?: { id: string; nombre: string } | null;
  subactividadId?: string | null;
  subactividad?: { id: string; nombre: string } | null;
  jornadaId?: string | null;
  jornada?: JornadaExpediente | null;
  beneficiarioId?: string | null;
  beneficiario?: { id: string; nombres: string; apellidos: string } | null;
  asociacionId?: string | null;
  asociacion?: { id: string; nombre: string } | null;
  veredaId?: string | null;
  vereda?: { id: string; nombre: string } | null;
  subidoPor: { id: string; nombreCompleto: string };
  creadoEn: string;
}

export interface SubirDocumentoExternoPayload {
  titulo: string;
  descripcion?: string;
  tipo: TipoDocumentoExterno;
  proyectoId: string;
  actividadId?: string;
  subactividadId?: string;
  jornadaId?: string;
  beneficiarioId?: string;
  asociacionId?: string;
  veredaId?: string;
}

export interface ExpedienteProyecto {
  proyectoId: string;
  documentosGenerados: DocumentoJornada[];
  documentosExternos: DocumentoExterno[];
  evidencias?: EvidenciaExpediente[];
  formularios?: FormularioExpediente[];
  totales: {
    generados: number;
    externos: number;
    evidencias?: number;
    formularios?: number;
    total: number;
  };
}

export interface CrearJornadasResultado {
  grupoJornadaId: string | null;
  jornadas: Jornada[];
}

export interface Beneficiario {
  id: string;
  nombres: string;
  apellidos: string;
  primerNombre?: string | null;
  segundoNombre?: string | null;
  primerApellido?: string | null;
  segundoApellido?: string | null;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  telefono?: string;
  correo?: string;
  genero?: Genero | null;
  edad?: number | null;
  fechaNacimiento?: string;
  municipio?: string | null;
  lineaProductiva?: string | null;
  lineaProductivaId?: string | null;
  nombreAsociacion?: string | null;
  /** Ubicación propia del beneficiario (predio). No es la de la vereda. */
  latitud?: number | null;
  longitud?: number | null;
  /** Altitud del predio (m s. n. m.). */
  altitud?: number | null;
  ubicacionFuente?: FuenteUbicacionBeneficiario | null;
  ubicacionOrigenGps?: OrigenGpsUbicacion | null;
  ubicacionPrecisionMetros?: number | null;
  ubicacionCapturadaEn?: string | null;
  ubicacionConfirmadaEn?: string | null;
  estaActivo: boolean;
  datosAdicionales?: DatosAdicionales;
  vereda?: VeredaResumen;
}

export interface LineaProductiva {
  id: string;
  nombre: string;
}

/** Línea con el número de beneficiarios activos de un proyecto. */
export interface LineaProductivaProyecto extends LineaProductiva {
  beneficiarios: number;
}

export interface LineaProductivaAdministracion extends LineaProductiva {
  beneficiarios: number;
  subactividades: number;
}

export interface AdministracionLineasProductivas {
  lineas: LineaProductivaAdministracion[];
  /** Grupos de ids con nombres casi iguales. */
  posiblesDuplicados: string[][];
}

export interface ResultadoUnificarLineas {
  linea: LineaProductiva;
  beneficiariosActualizados: number;
  subactividadesActualizadas: number;
}

export interface OrganizacionResumen {
  id: string;
  nombre: string;
  nit?: string;
}

export interface Asociacion {
  id: string;
  tipo: TipoAsociacion;
  nombre: string;
  nit: string;
  nombreRepresentante: string;
  telefono?: string;
  correo?: string;
  estaActivo: boolean;
  vereda?: VeredaResumen;
  oam?: OrganizacionResumen | null;
  totalAsociaciones?: number;
  asociaciones?: OrganizacionResumen[];
  totalBeneficiarios?: number;
  /** Solo viene al consultar una asociación por ID. */
  beneficiarios?: BeneficiarioAsociacion[];
}

export type EstadoFiltroBeneficiario = "activos" | "desactivados";

/** Dónde se usa un beneficiario; se muestra antes de eliminarlo. */
export interface UsoBeneficiario {
  proyectos: number;
  jornadas: number;
  asociaciones: number;
  documentos: number;
}

export interface BeneficiarioAsociacion {
  id: string;
  nombres: string;
  apellidos: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  vereda?: VeredaResumen;
}

export type TipoDocumento = "CC" | "CE" | "PASAPORTE" | "TI";
export type Genero = "MASCULINO" | "FEMENINO" | "OTRO";

export interface CrearBeneficiarioPayload {
  nombres: string;
  apellidos: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  veredaId: string;
  telefono?: string;
  correo?: string;
  genero?: Genero;
  edad?: number | null;
  fechaNacimiento?: string;
  municipio?: string;
  lineaProductiva?: string;
  nombreAsociacion?: string;
  /** Ubicación propia (predio). Latitud y longitud van juntas; null las borra. */
  latitud?: number | null;
  longitud?: number | null;
  altitud?: number | null;
}

export interface ActualizarBeneficiarioPayload {
  /** Un valor null borra ese dato; las claves que no vienen no se tocan. */
  datosAdicionales?: DatosAdicionales;
  nombres?: string;
  apellidos?: string;
  tipoDocumento?: TipoDocumento;
  numeroDocumento?: string;
  veredaId?: string;
  telefono?: string;
  correo?: string;
  genero?: Genero;
  edad?: number | null;
  fechaNacimiento?: string;
  municipio?: string;
  lineaProductiva?: string;
  nombreAsociacion?: string;
  /** Ubicación propia (predio). Latitud y longitud van juntas; null las borra. */
  latitud?: number | null;
  longitud?: number | null;
  altitud?: number | null;
}

export interface CrearAsociacionPayload {
  tipo?: TipoAsociacion;
  nombre: string;
  nit: string;
  nombreRepresentante: string;
  veredaId: string;
  telefono?: string;
  correo?: string;
  beneficiarioIds?: string[];
  oamId?: string | null;
  asociacionIds?: string[];
}

export interface ActualizarAsociacionPayload {
  nombre?: string;
  nit?: string;
  nombreRepresentante?: string;
  veredaId?: string;
  telefono?: string;
  correo?: string;
  beneficiarioIds?: string[];
  oamId?: string | null;
  asociacionIds?: string[];
}

export interface Vereda {
  id: string;
  nombre: string;
  codigo: string;
  municipioNombre?: string;
  corregimientoNombre?: string;
  departamentoNombre?: string;
  regionNombre?: string;
  latitud?: number;
  longitud?: number;
}

/** Nodo de la jerarquía territorial (admin). */
export interface NodoTerritorial {
  id: string;
  nombre: string;
  codigo: string;
  estaActivo: boolean;
  padreId?: string;
  conteoHijos?: number;
}

export interface CrearNodoTerritorialPayload {
  nombre: string;
  codigo?: string;
}

export interface ActualizarNodoTerritorialPayload {
  nombre?: string;
  codigo?: string;
  estaActivo?: boolean;
}

export type NivelTerritorial = "region" | "departamento" | "municipio" | "vereda";

export interface ResultadoBusquedaTerritorial {
  nivel: NivelTerritorial;
  id: string;
  nombre: string;
  codigo: string;
  estaActivo: boolean;
  ruta: string;
  regionId?: string;
  departamentoId?: string;
  municipioId?: string;
  veredaId?: string;
}

export interface ResolverVeredaPayload {
  nombreVereda: string;
  municipio?: string;
  departamento?: string;
  corregimiento?: string;
  placeId?: string;
  latitud?: number;
  longitud?: number;
}

export interface CrearUsuarioPayload {
  correo: string;
  contrasena: string;
  nombreCompleto: string;
  urlFoto?: string;
  rolIds: string[];
  proyectoIds?: string[];
}

export interface ActualizarUsuarioPayload {
  correo?: string;
  contrasena?: string;
  nombreCompleto?: string;
  urlFoto?: string;
  estaActivo?: boolean;
  rolIds?: string[];
}

export interface CrearRolPayload {
  nombre: string;
  descripcion?: string;
  nivelAcceso?: NivelAccesoRol;
  permisoIds?: string[];
}

export interface ActualizarRolPayload {
  nombre?: string;
  descripcion?: string;
  estaActivo?: boolean;
  nivelAcceso?: NivelAccesoRol;
  permisoIds?: string[];
}

export interface CrearProyectoPayload {
  nombre: string;
  descripcion?: string;
  tipo: TipoProyecto;
  fechaInicio?: string;
  fechaFin?: string;
}

export interface ActualizarProyectoPayload extends Partial<CrearProyectoPayload> {}

export interface CrearActividadPayload {
  nombre: string;
  descripcion?: string;
  orden?: number;
}

export interface CrearSubactividadPayload {
  nombre: string;
  descripcion?: string;
  objetivo?: string;
  orden?: number;
  /** Nombre de la línea; si no existe se crea. null la quita. */
  lineaProductiva?: string | null;
}

export interface CrearProcesoPayload {
  nombre: string;
  descripcion?: string;
  orden?: number;
}

export interface CrearMetaPayload {
  nombre: string;
  unidadMedida: string;
  cantidadTotal: number;
  acumuladoAnterior?: number | null;
  totalConvenio?: number | null;
  orden?: number;
}

export interface CrearMetaPeriodoPayload {
  anio: number;
  mes: number;
  cantidadPlaneada: number;
}

export interface AvancePeriodo {
  metaId: string;
  metaNombre: string;
  unidadMedida: string;
  anio: number;
  mes: number;
  cantidadPlaneada: number;
  ejecutado: number;
  progresoPorcentaje: number;
  acumuladoTotal: number;
  progresoAcumulado: number;
}

export interface CompletarNodoPayload {
  notaCompletado?: string;
}

export interface ActividadJornadaPayload {
  actividadId: string;
  subactividadId?: string;
}

export interface CrearJornadaPayload {
  fecha: string;
  nombre?: string;
  observaciones?: string;
  proyectoId: string;
  metaId: string;
  actividades?: ActividadJornadaPayload[];
  municipioId?: string | null;
  veredaId?: string | null;
  geocercaId?: string | null;
  tecnicoResponsableId?: string;
  tecnicoResponsableIds?: string[];
  tipo?: TipoJornada;
  requiereRevision?: boolean;
  plantillaFormularioId?: string | null;
  beneficiarioIds?: string[];
  asociacionIds?: string[];
}

export interface ActualizarJornadaPayload {
  fecha?: string;
  nombre?: string;
  observaciones?: string;
  municipioId?: string | null;
  veredaId?: string | null;
  geocercaId?: string | null;
  metaId?: string;
  cantidadEjecutada?: number;
  tipo?: TipoJornada;
  plantillaFormularioId?: string | null;
  beneficiarioIds?: string[];
  asociacionIds?: string[];
}

export interface GuardarAsistenciaPayload {
  asistentes: Array<{
    id?: string;
    nombreCompleto: string;
    documento?: string;
    firmaDataUrl?: string | null;
  }>;
}

export interface CrearAsistentePayload {
  nombreCompleto: string;
  documento?: string;
}

export interface ActualizarAsistentePayload {
  nombreCompleto?: string;
  documento?: string | null;
  firmaDataUrl?: string | null;
}

export interface VinculoBeneficiarioPayload {
  beneficiarioId: string;
  esPrincipal?: boolean;
}

export interface VinculoAsociacionPayload {
  asociacionId: string;
  esPrincipal?: boolean;
}

export interface AsignacionBeneficiariosPayload {
  beneficiarios: VinculoBeneficiarioPayload[];
}

export interface AsignacionAsociacionesPayload {
  asociaciones: VinculoAsociacionPayload[];
}

export interface ResultadoFilaCargaBeneficiario {
  fila: number;
  identificador: string;
  nombres: string;
  apellidos: string;
  resultado: "creado" | "asignado_existente" | "ya_en_proyecto" | "error";
  mensaje?: string;
  beneficiarioId?: string;
  /** La cédula ya existía: datos de la persona que se sobrescribieron. */
  cambios?: CambioDatoBeneficiario[];
}

export interface ResultadoCargaMasivaBeneficiarios {
  totalFilas: number;
  creados: number;
  asignadosExistentes: number;
  yaEnProyecto: number;
  /** Personas que ya existían y a las que se les modificó algún dato. */
  actualizados?: number;
  errores: number;
  detalle: ResultadoFilaCargaBeneficiario[];
}

export interface CambioDatoBeneficiario {
  campo: string;
  etiqueta: string;
  antes: string | null;
  despues: string | null;
}

export type ValorDatoAdicional = string | number | boolean | null;

/** Columnas extra de las cargas masivas. Viven en la persona (una sola por cédula). */
export type DatosAdicionales = Record<string, ValorDatoAdicional>;

export type TipoCampoBeneficiario = "texto" | "numero" | "fecha" | "booleano";

export interface CampoBeneficiario {
  id: string;
  clave: string;
  etiqueta: string;
  tipo: TipoCampoBeneficiario;
  orden: number;
  columnaOrigen?: string | null;
}

export type CampoModeloBeneficiario =
  | "numeroDocumento"
  | "tipoDocumento"
  | "primerNombre"
  | "segundoNombre"
  | "primerApellido"
  | "segundoApellido"
  | "nombres"
  | "apellidos"
  | "telefono"
  | "correo"
  | "genero"
  | "edad"
  | "fechaNacimiento"
  | "municipio"
  | "latitud"
  | "longitud"
  | "altitud"
  | "lineaProductiva"
  | "nombreAsociacion"
  | "estado";

export type DestinoColumnaExcel =
  | { destino: "modelo"; campo: CampoModeloBeneficiario }
  | {
      destino: "extra";
      clave: string;
      etiqueta: string;
      tipo: TipoCampoBeneficiario;
    }
  | { destino: "ignorar" };

export type ColumnaMapeoExcel = DestinoColumnaExcel & { columna: number };

export interface MapeoColumnasExcel {
  filaEncabezado: number;
  columnas: ColumnaMapeoExcel[];
}

export interface ColumnaExcelAnalizada {
  columna: number;
  letra: string;
  encabezado: string;
  muestras: string[];
  conDatos: number;
  tipoDetectado: TipoCampoBeneficiario;
  sugerencia: DestinoColumnaExcel;
}

export interface AnalisisExcelBeneficiarios {
  hoja: string;
  filaEncabezado: number;
  totalFilas: number;
  columnas: ColumnaExcelAnalizada[];
}

export interface ReemplazarBeneficiarioPayload {
  nuevoBeneficiarioId?: string;
  nombres?: string;
  apellidos?: string;
  numeroDocumento?: string;
  tipoDocumento?: TipoDocumento;
  nota?: string;
}

export interface EventoJornadaHistorial {
  id: string;
  fecha: string;
  nombre?: string | null;
  estado: string;
  vereda?: string;
  esHeredada: boolean;
  beneficiarioEnRegistro?: BeneficiarioResumen;
}

export interface HistorialBeneficiarioProyecto {
  beneficiario: BeneficiarioResumen;
  reemplazaA?: BeneficiarioResumen;
  reemplazadoPor?: BeneficiarioResumen;
  reemplazadoEn?: string | null;
  notaReemplazo?: string | null;
  cadenaReemplazos: BeneficiarioResumen[];
  jornadas: EventoJornadaHistorial[];
}

export interface AsignacionPersonalPayload {
  usuarioIds: string[];
}

export type TipoCampoFormulario =
  | "TEXTO"
  | "NUMERO"
  | "FECHA"
  | "SI_NO"
  | "SELECCION_UNICA"
  | "SELECCION_MULTIPLE"
  | "GPS"
  | "FOTO"
  | "FIRMA"
  | "ARCHIVO"
  | "TABLA"
  /** Selector departamento > municipio > vereda PDET (catálogo distinto del DANE). */
  | "VEREDA_PDET";

/** Ejecución (plan, metas, métricas) o línea base (levantamiento previo del beneficiario). */
export type FaseFormulario = "EJECUCION" | "LINEA_BASE";

export const ETIQUETA_FASE: Record<FaseFormulario, string> = {
  EJECUCION: "Ejecución",
  LINEA_BASE: "Línea base",
};

/** Pregunta de línea base que, al aprobar, guarda la respuesta en este dato del beneficiario. */
export interface VinculoBeneficiario {
  destino: string;
  /** true (por defecto): la pregunta sale prellenada y editable. false: sale fija si la persona ya tiene el dato. */
  permitirCambio?: boolean;
}

export interface DestinoVinculo {
  destino: string;
  etiqueta: string;
  tipo: TipoCampoBeneficiario | "vereda_pdet";
  grupo: "ficha" | "adicional";
}

export interface DestinosVinculo {
  ficha: DestinoVinculo[];
  adicionales: DestinoVinculo[];
}

/** Valor de una respuesta VEREDA_PDET. */
export interface ValorVeredaPdet {
  veredaPdetId: string;
  codigo?: string;
  nombre?: string;
  municipioCodigo?: string;
}

export type TipoCampoColumnaTabla =
  | "TEXTO"
  | "NUMERO"
  | "FECHA"
  | "SI_NO"
  | "SELECCION_UNICA"
  | "FIRMA";

export interface ColumnaCampoTabla {
  clave: string;
  etiqueta: string;
  tipoCampo: TipoCampoColumnaTabla;
  esObligatorio?: boolean;
  opciones?: { valores?: string[] };
  /** Una fila por beneficiario de la jornada; esta columna sale de su ficha. */
  autocompletar?: ConfigAutocompletado | null;
}

/** La pregunta se llena sola con este dato del beneficiario y el técnico no la cambia. */
export interface ConfigAutocompletado {
  origen: string;
  /** Sale prellenada pero el técnico la puede cambiar (línea base con opción a cambio). */
  editable?: boolean;
}

export interface OrigenAutocompletado {
  origen: string;
  etiqueta: string;
  tipo: TipoCampoBeneficiario;
  grupo: "ficha" | "adicional";
}

export interface OrigenesAutocompletado {
  ficha: OrigenAutocompletado[];
  adicionales: OrigenAutocompletado[];
}

export type ValorAutocompletado = string | number | boolean;

/** Valores ya resueltos con la ficha de cada beneficiario de la jornada, por plantilla. */
export interface AutocompletadoJornada {
  beneficiarios: Array<{ id: string; nombre: string; numeroDocumento: string }>;
  plantillas: Record<
    string,
    {
      porPersona: boolean;
      tablasFijas: string[];
      valores: Record<
        string,
        {
          campos: Record<string, ValorAutocompletado>;
          columnas: Record<string, Record<string, ValorAutocompletado>>;
        }
      >;
    }
  >;
}

export type TipoPlantillaFormulario = "INDIVIDUAL" | "GRUPAL";

export interface PlantillaFormularioCatalogo {
  id: string;
  nombre: string;
  tipoPlantilla: TipoPlantillaFormulario;
  version: number;
}

export interface CampoFormulario {
  id: string;
  etiqueta: string;
  clave: string;
  tipoCampo: TipoCampoFormulario;
  esObligatorio: boolean;
  orden: number;
  opciones?:
    | { valores?: string[] }
    | { columnas?: ColumnaCampoTabla[] }
    | Record<string, unknown>;
  reglasValidacion?: Record<string, unknown>;
  autocompletar?: ConfigAutocompletado | null;
  vincularBeneficiario?: VinculoBeneficiario | null;
}

export interface PlantillaFormulario {
  id: string;
  nombre: string;
  descripcion?: string;
  version: number;
  estaActivo: boolean;
  tipoPlantilla?: TipoPlantillaFormulario;
  fase?: FaseFormulario;
  procesoIds: string[];
  subactividadIds: string[];
  usuarioIds: string[];
  campos?: CampoFormulario[];
}

export interface AsignacionPlantillasProceso {
  plantillaIndividual?: PlantillaFormulario | null;
  plantillaGrupal?: PlantillaFormulario | null;
}

export interface EnvioFormularioResumen {
  id: string;
  enviadoEn: string;
  jornadaId?: string;
  usuarioId: string;
  plantillaFormularioId?: string;
  indiceFila: number;
  beneficiarioId?: string | null;
  beneficiarioNombre?: string | null;
  origenRespuestas?: {
    autocompletado: Array<{
      clave: string;
      origen: string;
      columna?: string;
      beneficiarioId?: string;
    }>;
    corregidasPorAdmin: string[];
  };
}

export interface RespuestaFormularioDetalle {
  id: string;
  claveCampo: string;
  etiquetaCampo?: string;
  tipoCampo?: TipoCampoFormulario;
  valorTexto?: string;
  valorNumero?: number;
  valorFecha?: string;
  valorBooleano?: boolean;
  valorJson?: unknown;
  urlArchivo?: string;
}

export interface EnviarFormularioPayload {
  jornadaId?: string;
  plantillaFormularioId: string;
  indiceFila?: number;
  respuestas: Array<{ claveCampo: string; valor: unknown }>;
}

export interface CampoFormularioPayload {
  id?: string;
  etiqueta: string;
  clave: string;
  tipoCampo: TipoCampoFormulario;
  esObligatorio?: boolean;
  orden?: number;
  opciones?: Record<string, unknown>;
  reglasValidacion?: Record<string, unknown>;
  autocompletar?: ConfigAutocompletado | null;
  vincularBeneficiario?: VinculoBeneficiario | null;
}

export interface CrearPlantillaFormularioPayload {
  nombre: string;
  descripcion?: string;
  tipoPlantilla?: TipoPlantillaFormulario;
  fase?: FaseFormulario;
  procesoIds?: string[];
  subactividadIds?: string[];
  usuarioIds?: string[];
  campos: CampoFormularioPayload[];
}

export interface ActualizarPlantillaFormularioPayload {
  nombre?: string;
  descripcion?: string;
  tipoPlantilla?: TipoPlantillaFormulario;
  fase?: FaseFormulario;
  procesoIds?: string[];
  subactividadIds?: string[];
  usuarioIds?: string[];
  campos?: CampoFormularioPayload[];
}

export interface AsignacionTerritoriosPayload {
  veredaIds?: string[];
  municipioIds?: string[];
}

export type AccionCronologia =
  | "JORNADA_CREADA"
  | "JORNADA_ESTADO_CAMBIADO"
  | "JORNADA_CANCELADA"
  | "FORMULARIO_ENVIADO"
  | "ACTIVIDAD_COMPLETADA"
  | "SUBACTIVIDAD_COMPLETADA";

export interface EventoCronologia {
  id: string;
  actorId: string;
  actorNombre?: string;
  proyectoId: string;
  proyectoNombre?: string;
  accion: AccionCronologia | string;
  entidadTipo: string;
  entidadId: string | null;
  titulo: string;
  detalle: Record<string, unknown> | null;
  ocurridoEn: string;
}

export interface ResumenCronologiaProyecto {
  proyectoId: string;
  totalEventos: number;
  ultimaActividadEn: string | null;
  porAccion: Array<{ accion: string; total: number }>;
  porActor: Array<{ actorId: string; actorNombre: string; total: number }>;
}

export type FiltrosCronologia = {
  pagina?: number;
  limite?: number;
  actorId?: string;
  accion?: string;
  fechaDesde?: string;
  fechaHasta?: string;
};

export interface AsignacionMeta {
  id: string;
  metaId: string;
  metaNombre: string;
  unidadMedida: string;
  metaPeriodoId?: string | null;
  anio?: number | null;
  mes?: number | null;
  usuario: { id: string; nombreCompleto: string; correo?: string };
  cantidadAsignada: number;
  ejecutado: number;
  cumplimientoPorcentaje: number;
  conteoJornadas: number;
  beneficiariosAtendidos: number;
  /** Jornadas de la meta enviadas y esperando aprobación. */
  enRevision: number;
  /** Cuánto debería llevar a la fecha para cumplir a tiempo (null sin fechas). */
  esperadoAlCorte: number | null;
  estado: EstadoCuota;
  notas?: string | null;
}

/**
 * CUMPLIDA: llegó a la cuota. AL_DIA / ATRASADA: periodo abierto, comparado con
 * lo que debería llevar hoy. INCUMPLIDA / SIN_EJECUCION: el periodo terminó.
 * EN_CURSO: cuota total de un proyecto sin fechas.
 */
export type EstadoCuota =
  | "CUMPLIDA"
  | "AL_DIA"
  | "ATRASADA"
  | "INCUMPLIDA"
  | "SIN_EJECUCION"
  | "EN_CURSO";

export interface MetricasCoordinador {
  usuarioId: string;
  nombreCompleto: string;
  rol: string;
  jornadasAsignadas: number;
  jornadasAprobadas: number;
  jornadasDevueltas: number;
}

export interface PersonaCampo {
  id: string;
  nombreCompleto: string;
  correo?: string;
  rol: string;
  /** Jornadas en la meta consultada. */
  conteoJornadas: number;
}

/** Meta por meses donde la persona tiene cuota en otros meses, no en el consultado. */
export interface CuotaOtrosMeses {
  metaId: string;
  metaNombre: string;
  unidadMedida: string;
  meses: { anio: number; mes: number; cantidad: number }[];
}

/** "Todo el proyecto" de una meta dividida por meses: suma de cuotas mensuales. */
export interface ResumenCuotasMeses {
  usuario: { id: string; nombreCompleto: string; correo?: string };
  meses: { anio: number; mes: number; cantidad: number; ejecutado: number }[];
  cantidadTotal: number;
  ejecutado: number;
}

export interface SugerenciaReparto {
  usuario: { id: string; nombreCompleto: string; correo?: string };
  conteoJornadas: number;
  cantidadSugerida: number;
}

export interface ProductividadPersona {
  usuarioId: string;
  nombreCompleto: string;
  cantidadAsignada: number;
  ejecutado: number;
  /** Promedio del cumplimiento de cada cuota (cada meta pesa igual). */
  cumplimientoPorcentaje: number;
  /** Cuotas personales evaluadas en el periodo. */
  cuotasAsignadas: number;
  indiceEficiencia: number;
  conteoJornadas: number;
  jornadasAprobadas: number;
  /** Enviadas y esperando aprobación. */
  jornadasEnRevision: number;
  jornadasConEvidencia: number;
  formulariosEnviados: number;
  /** Veces rechazado en revisión (jornada / formulario-documento / evidencia). */
  rechazosRevision: number;
  beneficiariosAtendidos: number;
  veredasCubiertas: number;
  promedioBeneficiariosPorJornada: number;
  ritmoEjecucion: number;
  /** Suma de lo que debería llevar hoy en sus cuotas. */
  esperadoAlCorte: number | null;
  /** Peor estado entre sus cuotas; null sin cuotas. */
  estadoCuotas: EstadoCuota | null;
  /** MES: cuotas del mes; PROYECTO: para toda la vigencia; MIXTA: ambas. */
  tipoCuotas: "MES" | "PROYECTO" | "MIXTA" | null;
  /** Cada cuota evaluada en el periodo, con su meta. */
  cuotas: {
    metaNombre: string;
    cantidad: number;
    ejecutado: number;
    enRevision: number;
    esperadoAlCorte: number | null;
    estado: EstadoCuota;
    delMes: boolean;
  }[];
  proyectoId?: string;
  proyectoNombre?: string;
}

export interface ProductividadUsuarioDetalle {
  usuario: { id: string; nombreCompleto: string; correo?: string };
  asignaciones: AsignacionMeta[];
  totalAsignado: number;
  totalEjecutado: number;
  cumplimientoPromedio: number;
  conteoJornadas: number;
  beneficiariosAtendidos: number;
  veredasCubiertas: number;
  rechazosRevision: number;
  /** Metas por mes con cuota en otros meses pero no en el consultado. */
  cuotasEnOtrosMeses?: CuotaOtrosMeses[];
}

export interface UpsertAsignacionesMetaPayload {
  metaId: string;
  metaPeriodoId?: string;
  asignaciones: Array<{
    usuarioId: string;
    cantidadAsignada: number;
    notas?: string;
  }>;
}

export interface DesviacionMeta {
  metaId: string;
  metaNombre: string;
  unidadMedida: string;
  proyectoId?: string;
  proyectoNombre?: string;
  cantidadAsignada: number;
  ejecutado: number;
  cumplimientoPorcentaje: number;
  sinEjecucion: boolean;
  incumplida: boolean;
  estado: EstadoCuota;
  esperadoAlCorte: number | null;
}

export interface ResumenDesviaciones {
  usuario: { id: string; nombreCompleto: string; correo?: string };
  anio: number;
  mes: number;
  metasConCuota: number;
  fallosSinEjecucion: number;
  incumplimientos: number;
  detalle: DesviacionMeta[];
}

/** Beneficiario activo con su ubicación, para el mapa de territorio. */
export interface PuntoTerritorioBeneficiario {
  id: string;
  nombres: string;
  apellidos: string;
  numeroDocumento: string;
  lineaProductiva: string | null;
  nombreAsociacion: string | null;
  municipioTexto: string | null;
  veredaId: string | null;
  veredaNombre: string | null;
  /** Código DANE de la vereda (8 dígitos). */
  veredaCodigo: string | null;
  municipioNombre: string | null;
  /** Código DANE del municipio (5 dígitos). */
  municipioCodigo: string | null;
  departamentoNombre: string | null;
  /** Código DANE del departamento (2 dígitos). */
  departamentoCodigo: string | null;
  /** Ubicación propia del beneficiario (predio), no la de la vereda. */
  latitud: number | null;
  longitud: number | null;
  altitud: number | null;
  ubicacionFuente: FuenteUbicacionBeneficiario | null;
  ubicacionOrigenGps: OrigenGpsUbicacion | null;
  ubicacionPrecisionMetros: number | null;
  /** Una persona revisó y dio por buena la ubicación. */
  ubicacionConfirmada: boolean;
  /** Texto tal como llegó del Excel, para revisar lo que no se pudo leer. */
  latitudOriginal: string | null;
  longitudOriginal: string | null;
  /** Ubicación de una carga que no se pudo interpretar ("lat | lng"). */
  ubicacionPorRevisar: string | null;
  /** Proyectos donde está activo (no cuenta reemplazados ni bajas). */
  proyectoIds: string[];
}

export interface ProyectoTerritorio {
  id: string;
  nombre: string;
  estado: EstadoProyecto;
}

export interface RespuestaTerritorioBeneficiarios {
  beneficiarios: PuntoTerritorioBeneficiario[];
  /** Proyectos con al menos un beneficiario activo, para el filtro. */
  proyectos: ProyectoTerritorio[];
}

/** De dónde salió la ubicación propia del beneficiario. GPS es la de mayor prioridad. */
export type FuenteUbicacionBeneficiario = "GPS" | "MANUAL" | "EXCEL";

/** Igual que `UbicacionGps.origen` de la app de campo. */
export type OrigenGpsUbicacion = "GPS" | "ULTIMA_CONOCIDA" | "ULTIMA_REGISTRADA";

// ---------------------------------------------------------------------------
// Línea base del proyecto
// ---------------------------------------------------------------------------

export type EstadoLineaBase =
  | "SIN_ASIGNAR"
  | "ASIGNADA"
  | "ENVIADA"
  | "EN_CORRECCION"
  | "COMPLETA";

export const ETIQUETA_ESTADO_LINEA_BASE: Record<EstadoLineaBase, string> = {
  SIN_ASIGNAR: "Sin asignar",
  ASIGNADA: "Asignada",
  ENVIADA: "Enviada",
  EN_CORRECCION: "En corrección",
  COMPLETA: "Completa",
};

export interface ResumenLineaBase {
  total: number;
  sinAsignar: number;
  asignada: number;
  enviada: number;
  enCorreccion: number;
  completa: number;
}

export interface EstadoLineaBaseProyecto {
  plantilla: {
    id: string;
    nombre: string;
    version: number;
    estaActivo: boolean;
    cantidadPreguntas: number;
  } | null;
  resumen: ResumenLineaBase;
}

export interface FilaBeneficiarioLineaBase {
  beneficiarioId: string;
  nombreCompleto: string;
  numeroDocumento: string;
  tipoDocumento: string;
  lineaProductiva?: string | null;
  territorio: {
    region?: string | null;
    departamento?: string | null;
    municipio?: string | null;
    veredaDane?: string | null;
    veredaPdet?: string | null;
  };
  estado: EstadoLineaBase;
  jornadaId?: string | null;
  fecha?: string | null;
  tecnico?: string | null;
  enviadoEn?: string | null;
}

export interface PaginaBeneficiariosLineaBase {
  datos: FilaBeneficiarioLineaBase[];
  total: number;
  pagina: number;
  limite: number;
}

export interface ResultadoAsignacionLineaBase {
  creadas: number;
  grupoJornadaId: string | null;
  jornadaIds: string[];
}

export interface DetalleJornadaLineaBase {
  jornada: {
    id: string;
    fecha: string;
    estado: EstadoJornada;
    estadoFuncional: EstadoFuncional;
    tecnico: string;
    latitud: number | null;
    longitud: number | null;
    plantilla: { id: string; nombre: string; version: number } | null;
  };
  beneficiario: { id: string; nombreCompleto: string; numeroDocumento: string } | null;
  envio: { id: string; enviadoEn: string; usuario: string | null } | null;
  campos: Array<{
    id: string;
    clave: string;
    etiqueta: string;
    tipoCampo: TipoCampoFormulario;
    orden: number;
    vincularBeneficiario: VinculoBeneficiario | null;
  }>;
  respuestas: Array<{
    claveCampo: string;
    campoId?: string;
    valorTexto?: string | null;
    valorNumero?: number | null;
    valorFecha?: string | null;
    valorBooleano?: boolean | null;
    valorJson?: unknown;
    urlArchivo?: string | null;
  }>;
  versiones: Array<{
    id: string;
    versionNumber: number;
    status: string;
    creadoEn: string;
    creadoPor: string | null;
    motivo: string | null;
    snapshot: {
      campos?: Array<{ clave?: string; etiqueta?: string; valor?: unknown }>;
    } | null;
  }>;
  cambiosAplicados: Array<{
    campo: string;
    etiqueta: string;
    valorAnterior: unknown;
    valorNuevo: unknown;
    usuario: string | null;
    creadoEn: string;
  }>;
}

// ---------------------------------------------------------------------------
// Veredas PDET
// ---------------------------------------------------------------------------

export interface VeredaPdet {
  id: string;
  codigo: string;
  nombre: string;
  subregion: string | null;
  estaActivo: boolean;
  municipio: {
    id: string;
    codigo: string;
    nombre: string;
    departamento: { id: string; codigo: string; nombre: string } | null;
  } | null;
  veredaDane: { id: string; codigo: string; nombre: string } | null;
}

export interface CatalogoVeredasPdet {
  actualizadoEn: string;
  total: number;
  departamentos: Array<{
    id: string;
    codigo: string;
    nombre: string;
    municipios: Array<{
      id: string;
      codigo: string;
      nombre: string;
      veredas: Array<{ id: string; codigo: string; nombre: string }>;
    }>;
  }>;
}

export type CampoMapeoPdet =
  | "codigo"
  | "nombre"
  | "municipioCodigo"
  | "municipio"
  | "departamento"
  | "subregion"
  | "veredaDaneCodigo";

export interface MapeoVeredasPdet {
  filaEncabezado: number;
  columnas: Partial<Record<CampoMapeoPdet, number>>;
}

export interface AnalisisVeredasPdet {
  filaEncabezado: number;
  totalFilas: number;
  campos: Array<{ campo: CampoMapeoPdet; etiqueta: string; obligatorio: boolean }>;
  columnas: Array<{
    columna: number;
    encabezado: string;
    muestras: string[];
    sugerencia: CampoMapeoPdet | null;
  }>;
  mapeoSugerido: MapeoVeredasPdet;
}

export interface FilaPreviewPdet {
  fila: number;
  codigo: string;
  nombre: string;
  subregion: string | null;
  municipio: { id: string; codigo: string; nombre: string; departamento: string } | null;
  veredaDane: { id: string; codigo: string; nombre: string } | null;
  accion: "CREAR" | "ACTUALIZAR" | "SIN_CAMBIOS" | "ERROR";
  errores: string[];
}

export interface TotalesImportacionPdet {
  filas: number;
  crear: number;
  actualizar: number;
  sinCambios: number;
  errores: number;
}

/** Datos de las tablas del informe mensual del convenio. */
export interface InformeMensual {
  proyecto: { id: string; nombre: string };
  anio: number;
  mes: number;
  filas: {
    actividad: string;
    subactividad: string;
    proceso: string;
    meta: string;
    unidad: string;
    metaTotal: number;
    /** Programado en el mes (desglose mensual del Plan); null si no hay. */
    planMes: number | null;
    /** Aprobado en el mes. */
    ejecutadoMes: number;
    /** Aprobado desde el inicio hasta el fin del mes. */
    ejecutadoAcumulado: number;
  }[];
}

// ---------- Métricas (dashboard y pestaña Métricas del proyecto) ----------

export interface ConteoJornadasMetrica {
  total: number;
  /** Con trabajo de campo: todo menos planificadas. */
  realizadas: number;
  aprobadas: number;
  enRevision: number;
  /** Devueltas por el revisor y aún sin corregir. */
  enCorreccion: number;
  enCurso: number;
  planificadas: number;
}

export interface MetricaJornadas {
  periodo: { desde: string; hasta: string };
  periodoAnterior: { desde: string; hasta: string };
  actual: ConteoJornadasMetrica;
  anterior: ConteoJornadasMetrica;
  /** Por proyecto (dashboard general) o por subactividad (dentro de un proyecto). */
  grupos: (ConteoJornadasMetrica & { id: string; nombre: string })[];
}

export interface MetricaLineaProductiva {
  proyectoId: string;
  proyecto: string;
  linea: string;
  total: number;
  aprobadas: number;
}

export interface MetricaTendenciaMes {
  anio: number;
  mes: number;
  planeado: number;
  aprobado: number | null;
  planeadoAcumulado: number;
  aprobadoAcumulado: number | null;
}

export interface MetricaMetaRiesgo {
  metaId: string;
  meta: string;
  proceso: string;
  subactividad: string;
  proyectoId: string;
  proyecto: string;
  unidad: string;
  total: number;
  lleva: number;
  esperado: number | null;
  ritmoMensual: number;
  proyeccion: { anio: number; mes: number } | null;
  cumpleATiempo: boolean | null;
  finProyecto: string | null;
  estado: "CUMPLIDA" | "EN_RIESGO" | "AL_DIA";
  serie: {
    anio: number;
    mes: number;
    real: number | null;
    esperado: number | null;
    proyectado: number | null;
  }[];
}

export interface MetricaAvanceMensual {
  anio: number;
  mes: number;
  anterior: { anio: number; mes: number };
  filas: {
    metaId: string;
    subactividad: string;
    proceso: string;
    meta: string;
    unidad: string;
    total: number;
    mes: number;
    mesAnterior: number;
    acumulado: number;
    acumuladoAnterior: number;
  }[];
}

export interface MetricaTerritorio {
  total: number;
  conUbicacion: number;
  puntos: {
    id: string;
    latitud: number;
    longitud: number;
    situacion: SituacionJornada;
    fecha: string;
    tecnico: string | null;
    beneficiario: string | null;
    meta: string | null;
    proyectoId: string;
    proyecto: string;
  }[];
  porMunicipio: { municipio: string; total: number; aprobadas: number }[];
}

// ---------- Datos del convenio para el informe mensual ----------

export interface GeneralConvenio {
  numero: string;
  contratista: string;
  direccion: string;
  nit: string;
  fechaSuscripcion: string;
  objeto: string;
  bpin: string;
  lugar: string;
  plazo: string;
  fechaInicio: string;
  modificatorios: { nombre: string; detalle: string }[];
  fechaFin: string;
  cdpNumero: string;
  cdpFecha: string;
  cdpValor: number | null;
  rpNumero: string;
  rpFecha: string;
  rpValor: number | null;
  valorInicial: number | null;
  nombreAporte: string;
  aporte: number | null;
  nombreContrapartida: string;
  contrapartida: number | null;
  valorFinal: number | null;
  suspensionNumero: string;
  suspensionFecha: string;
  suspensionPeriodo: string;
  reinicio: string;
}

export interface PolizaConvenio {
  tipo: "RESPONSABILIDAD" | "CUMPLIMIENTO";
  compania: string;
  numero: string;
  anexo: string;
  amparo: string;
  valor: number | null;
  desde: string;
  hasta: string;
}

/** Fila de avance que no sale de jornadas (laboratorio, abono, insumos). */
export interface FilaConvenio {
  id: string;
  subactividad: string;
  nombre: string;
  anterior: number | null;
  total: number | null;
}

export interface DatosConvenio {
  general: GeneralConvenio;
  polizas: PolizaConvenio[];
  municipios: {
    nombre: string;
    clasificacion: string;
    latitud: string;
    longitud: string;
  }[];
  desembolsos: { valor: number | null }[];
  obligaciones: { id: string; texto: string }[];
  filas: FilaConvenio[];
}

export interface DatosMesConvenio {
  avanceFisico: number | null;
  /** Cuántos desembolsos, en orden, van pagados a este mes. */
  desembolsosPagados: number;
  obligaciones: { id: string; actividades: string; soportes: string }[];
  filas: { id: string; programado: number | null; ejecutado: number | null }[];
}

export interface InformeConvenio {
  anio: number;
  mes: number;
  datos: DatosConvenio;
  datosMes: DatosMesConvenio;
  /** false: lo que llega es propuesta tomada del mes anterior. */
  mesGuardado: boolean;
  /** Ejecutado a mano en meses previos, por id de fila. */
  ejecutadoPrevio: Record<string, number>;
}
