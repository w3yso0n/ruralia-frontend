"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";

/**
 * Varios widgets leen la misma métrica (las 4 tarjetas, por ejemplo): se
 * comparte la petición en curso unos segundos para no repetirla.
 */
const cache: Record<string, { promesa: Promise<unknown>; en: number }> = {};
const VIGENCIA_MS = 10_000;

function cargarCompartido<T>(clave: string, cargar: () => Promise<T>) {
  const previo = cache[clave];
  if (previo && Date.now() - previo.en < VIGENCIA_MS) {
    return previo.promesa as Promise<T>;
  }
  const promesa = cargar();
  cache[clave] = { promesa, en: Date.now() };
  promesa.catch(() => {
    if (cache[clave]?.promesa === promesa) delete cache[clave];
  });
  return promesa;
}

export function useMetrica<T>(
  clave: string,
  cargar: (token: string) => Promise<T>,
) {
  const { token } = useAuth();
  const [estado, setEstado] = useState<{
    clave: string;
    datos: T | null;
    error: string | null;
  }>({ clave: "", datos: null, error: null });

  useEffect(() => {
    if (!token) return;
    let vivo = true;
    cargarCompartido(`${token}|${clave}`, () => cargar(token))
      .then((datos) => {
        if (vivo) setEstado({ clave, datos, error: null });
      })
      .catch((err: unknown) => {
        if (vivo) {
          setEstado({
            clave,
            datos: null,
            error:
              err instanceof Error ? err.message : "No se pudo cargar el dato",
          });
        }
      });
    return () => {
      vivo = false;
    };
    // La clave ya resume los parámetros de `cargar`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, clave]);

  const listo = estado.clave === clave;
  return {
    datos: listo ? estado.datos : null,
    error: listo ? estado.error : null,
    cargando: !listo,
  };
}
