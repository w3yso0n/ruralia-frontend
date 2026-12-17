"use client";

import { useId, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { pesos } from "./pesos";

const CLASE_INPUT =
  "w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm hover:border-ruralia-teal-border focus:border-ruralia-teal focus:outline-none focus:ring-2 focus:ring-ruralia-teal/20 disabled:bg-zinc-50";

/** crypto.randomUUID no existe fuera de https; aquí basta con no repetirse. */
export function nuevoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export type TipoCampo = "texto" | "area" | "numero" | "dinero";
type Valor = string | number | null;

export function Campo({
  etiqueta,
  tipo = "texto",
  valor,
  onCambio,
  placeholder,
  sugerencias,
  className,
}: {
  etiqueta: string;
  tipo?: TipoCampo;
  valor: Valor;
  onCambio: (v: Valor) => void;
  placeholder?: string;
  sugerencias?: string[];
  className?: string;
}) {
  const id = useId();
  const esNumero = tipo === "numero" || tipo === "dinero";
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-zinc-700"
      >
        {etiqueta}
      </label>
      {tipo === "area" ? (
        <textarea
          id={id}
          rows={3}
          value={valor ?? ""}
          placeholder={placeholder}
          onChange={(e) => onCambio(e.target.value)}
          className={CLASE_INPUT}
        />
      ) : (
        <input
          id={id}
          type={esNumero ? "number" : "text"}
          min={esNumero ? 0 : undefined}
          step={esNumero ? "any" : undefined}
          list={sugerencias ? `${id}-lista` : undefined}
          value={valor ?? ""}
          placeholder={placeholder}
          onChange={(e) =>
            onCambio(
              !esNumero
                ? e.target.value
                : e.target.value === ""
                  ? null
                  : Number(e.target.value),
            )
          }
          className={CLASE_INPUT}
        />
      )}
      {sugerencias ? (
        <datalist id={`${id}-lista`}>
          {sugerencias.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      ) : null}
      {tipo === "dinero" && valor != null && valor !== "" ? (
        <p className="mt-1 text-xs text-zinc-500">{pesos(Number(valor))}</p>
      ) : null}
    </div>
  );
}

export interface ColumnaLista<T> {
  clave: keyof T & string;
  etiqueta: string;
  tipo?: TipoCampo;
  placeholder?: string;
  sugerencias?: string[];
  /** Clases de ancho dentro de la rejilla de 6 columnas. */
  ancho?: string;
}

/** Lista de filas editables (pólizas, municipios, desembolsos...). */
export function ListaEditable<T extends object>({
  filas,
  columnas,
  titulo,
  textoAgregar,
  nueva,
  onCambio,
}: {
  filas: T[];
  columnas: ColumnaLista<T>[];
  titulo: (i: number) => string;
  textoAgregar: string;
  nueva: () => T;
  onCambio: (filas: T[]) => void;
}) {
  return (
    <div className="space-y-3">
      {filas.map((fila, i) => (
        <div
          key={i}
          className="rounded-2xl border border-ruralia-teal-border bg-ruralia-teal-soft/30 p-4"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-zinc-900">
              {titulo(i)}
            </span>
            <button
              type="button"
              onClick={() => onCambio(filas.filter((_, j) => j !== i))}
              aria-label={`Quitar ${titulo(i)}`}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-6">
            {columnas.map((c) => (
              <Campo
                key={c.clave}
                etiqueta={c.etiqueta}
                tipo={c.tipo}
                placeholder={c.placeholder}
                sugerencias={c.sugerencias}
                className={c.ancho ?? "sm:col-span-2"}
                valor={fila[c.clave] as Valor}
                onCambio={(v) =>
                  onCambio(
                    filas.map((f, j) => (j === i ? { ...f, [c.clave]: v } : f)),
                  )
                }
              />
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onCambio([...filas, nueva()])}
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-ruralia-teal-text hover:bg-ruralia-teal-soft"
      >
        <Plus className="h-4 w-4" />
        {textoAgregar}
      </button>
    </div>
  );
}

export function Seccion({
  titulo,
  ayuda,
  children,
}: {
  titulo: string;
  ayuda?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-ruralia-teal-border bg-white p-5">
      <h4 className="font-semibold text-zinc-900">{titulo}</h4>
      {ayuda ? <p className="text-xs text-zinc-500">{ayuda}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function BarraGuardar({
  sucio,
  guardando,
  texto,
  onGuardar,
}: {
  sucio: boolean;
  guardando: boolean;
  texto: string;
  onGuardar: () => void;
}) {
  return (
    <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ruralia-teal-border bg-white p-4 shadow-lg shadow-zinc-900/10">
      <span className="text-sm text-zinc-600">{texto}</span>
      <button
        type="button"
        onClick={onGuardar}
        disabled={!sucio || guardando}
        className="rounded-xl bg-ruralia-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-ruralia-teal-hover disabled:opacity-50"
      >
        {guardando ? "Guardando..." : "Guardar"}
      </button>
    </div>
  );
}
