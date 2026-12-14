"use client";

import { createContext, useContext } from "react";
import {
  periodoMesActual,
  type PeriodoMetricas,
} from "@/components/metricas/periodo";

export interface FiltroDashboard {
  /** Vacío = todos los proyectos */
  proyectoId: string;
  nombreProyecto: string | null;
  /** Periodo de los widgets de métricas (mes actual por defecto). */
  periodo: PeriodoMetricas;
}

const FiltroDashboardContext = createContext<FiltroDashboard>({
  proyectoId: "",
  nombreProyecto: null,
  periodo: periodoMesActual(),
});

export function FiltroDashboardProvider({
  value,
  children,
}: {
  value: FiltroDashboard;
  children: React.ReactNode;
}) {
  return (
    <FiltroDashboardContext.Provider value={value}>
      {children}
    </FiltroDashboardContext.Provider>
  );
}

export function useFiltroDashboard(): FiltroDashboard {
  return useContext(FiltroDashboardContext);
}
