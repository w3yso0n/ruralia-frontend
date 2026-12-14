/**
 * Colores de las gráficas (recharts necesita hex). Salen de la paleta
 * Ruralia: teal para lo bueno, ámbar para lo que necesita atención.
 */
export const COLOR = {
  teal: "#42827A",
  tealSuave: "#9cc3bd",
  tealMuy: "#d4e4e1",
  ambar: "#d97706",
  gris: "#a1a1aa",
  grisSuave: "#e4e4e7",
  navy: "#121C2D",
  texto: "#52525b",
} as const;

export const COLOR_ESTADO = {
  aprobadas: COLOR.teal,
  enRevision: COLOR.tealSuave,
  enCorreccion: COLOR.ambar,
  enCurso: COLOR.gris,
  planificadas: COLOR.grisSuave,
} as const;

export const ETIQUETA_ESTADO = {
  aprobadas: "Aprobadas",
  enRevision: "En revisión",
  enCorreccion: "Devueltas",
  enCurso: "En curso",
  planificadas: "Planificadas",
} as const;
