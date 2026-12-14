import type { LucideIcon } from "lucide-react";

/** Tarjeta con título para una gráfica o tabla de métricas. */
export function BloqueMetrica({
  titulo,
  descripcion,
  icono: Icono,
  children,
  className = "",
}: {
  titulo: string;
  descripcion?: string;
  icono?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-ruralia-teal-border bg-white p-5 ${className}`}
    >
      <div className="mb-4 flex items-start gap-3">
        {Icono ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ruralia-teal-soft text-ruralia-teal-text">
            <Icono className="h-4 w-4" />
          </span>
        ) : null}
        <div>
          <h3 className="font-semibold text-zinc-900">{titulo}</h3>
          {descripcion ? (
            <p className="text-xs text-zinc-500">{descripcion}</p>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}
