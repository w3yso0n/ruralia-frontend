import type { ReactNode } from "react";
import type {
  DatosConvenio,
  DatosMesConvenio,
  GeneralConvenio,
  PolizaConvenio,
} from "@/lib/types";
import { pesos, pesosEnLetras } from "./pesos";

/** Verde claro de los encabezados del informe del convenio. */
const FONDO = "bg-[#e2efda]";
const BORDE = "border border-dotted border-zinc-500";

function C({
  children,
  titulo,
  verde,
  cols,
  filas,
}: {
  children?: ReactNode;
  titulo?: boolean;
  verde?: boolean;
  cols?: number;
  filas?: number;
}) {
  return (
    <td
      colSpan={cols}
      rowSpan={filas}
      className={`${BORDE} whitespace-pre-line break-words px-2 py-2 align-middle leading-snug ${
        titulo ? "font-bold text-black" : "text-zinc-700"
      } ${verde ? FONDO : ""}`}
    >
      {children}
    </td>
  );
}

function Tabla({
  anchos,
  children,
}: {
  anchos: number[];
  children: ReactNode;
}) {
  return (
    <table className="w-full table-fixed border-collapse text-center text-[13px]">
      <colgroup>
        {anchos.map((a, i) => (
          <col key={i} style={{ width: `${a}%` }} />
        ))}
      </colgroup>
      <tbody>{children}</tbody>
    </table>
  );
}

export function TablaInformacion({ g }: { g: GeneralConvenio }) {
  const filas: [string, string][] = [
    ["CONVENIO INTERADMINISTRATIVO No:", g.numero],
    ["CONTRATISTA:", g.contratista],
    ["DIRECCIÓN:", g.direccion],
    ["NIT:", g.nit],
    ["FECHA DE SUSCRIPCIÓN DEL CONVENIO:", g.fechaSuscripcion],
    ["OBJETO DEL CONVENIO:", g.objeto],
    ["CÓDIGO BPIN:", g.bpin],
    ["LUGAR DE EJECUCIÓN:", g.lugar],
    ["PLAZO INICIAL DE EJECUCIÓN:", g.plazo],
    ["FECHA DE INICIO:", g.fechaInicio],
    ...g.modificatorios.map((m): [string, string] => [m.nombre, m.detalle]),
    [
      g.modificatorios.length
        ? "FECHA DE FINALIZACIÓN CONVENIO CON PRÓRROGA:"
        : "FECHA DE FINALIZACIÓN CONVENIO:",
      g.fechaFin,
    ],
  ];
  return (
    <Tabla anchos={[48, 52]}>
      <tr>
        <C titulo verde cols={2}>
          INFORMACIÓN DE CONVENIO
        </C>
      </tr>
      {filas.map(([etiqueta, valor], i) => (
        <tr key={i}>
          <C titulo>{etiqueta}</C>
          <C>{valor}</C>
        </tr>
      ))}
    </Tabla>
  );
}

export function TablaPresupuesto({ g }: { g: GeneralConvenio }) {
  const bloque = (
    etiqueta: string,
    tercera: string,
    valores: [string, string, string],
  ) => (
    <>
      <tr>
        <C titulo filas={2}>
          {etiqueta}
        </C>
        <C titulo verde>
          NÚMERO
        </C>
        <C titulo verde>
          FECHA
        </C>
        <C titulo verde>
          {tercera}
        </C>
      </tr>
      <tr>
        {valores.map((v, i) => (
          <C key={i}>{v}</C>
        ))}
      </tr>
    </>
  );
  const simple = (etiqueta: string, valor: string) => (
    <tr>
      <C titulo>{etiqueta}</C>
      <C cols={3}>{valor}</C>
    </tr>
  );
  return (
    <Tabla anchos={[46, 14, 15, 25]}>
      {bloque("N° CERTIFICADO DE DISPONIBILIDAD PRESUPUESTALES CDP:", "VALOR", [
        g.cdpNumero,
        g.cdpFecha,
        pesos(g.cdpValor),
      ])}
      {bloque("N° DE REGISTRO PRESUPUESTAL DEL COMPROMISO:", "VALOR", [
        g.rpNumero,
        g.rpFecha,
        pesos(g.rpValor),
      ])}
      {simple("VALOR INICIAL DEL CONVENIO:", pesosEnLetras(g.valorInicial))}
      {simple(`${g.nombreAporte.toUpperCase()}:`, pesosEnLetras(g.aporte))}
      {simple(
        `${g.nombreContrapartida.toUpperCase()}:`,
        pesosEnLetras(g.contrapartida),
      )}
      {simple("VALOR FINAL DEL CONVENIO:", pesosEnLetras(g.valorFinal))}
      {bloque("SUSPENSIÓN N°:", "PERIODO DE SUSPENSIÓN", [
        g.suspensionNumero,
        g.suspensionFecha,
        g.suspensionPeriodo,
      ])}
      {simple("REINICIO N°:", g.reinicio)}
    </Tabla>
  );
}

/** Cuántas filas seguidas comparten la misma clave (0 = ya cubierta arriba). */
function agrupar<T>(filas: T[], clave: (f: T) => string): number[] {
  return filas.map((f, i) => {
    if (i > 0 && clave(filas[i - 1]) === clave(f)) return 0;
    let n = 1;
    while (i + n < filas.length && clave(filas[i + n]) === clave(f)) n++;
    return n;
  });
}

export function TablaPolizas({
  tipo,
  polizas,
}: {
  tipo: PolizaConvenio["tipo"];
  polizas: PolizaConvenio[];
}) {
  const responsabilidad = tipo === "RESPONSABILIDAD";
  const clave = (p: PolizaConvenio) => `${p.compania}|${p.numero}|${p.anexo}`;
  const combinadas = agrupar(polizas, clave);
  return (
    <Tabla anchos={[18, 17, 25, 16, 12, 12]}>
      <tr>
        <C titulo verde cols={6}>
          {responsabilidad
            ? "PÓLIZAS ACTUALIZADAS DE RESPONSABILIDAD EXTRACONTRACTUAL DAÑOS A TERCEROS"
            : "PÓLIZAS ACTUALIZADAS DE CUMPLIMIENTO CONTRACTUAL"}
        </C>
      </tr>
      <tr>
        <C titulo filas={2}>
          COMPAÑÍA
        </C>
        <C titulo filas={2}>
          {"N° PÓLIZA\nN° ANEXO"}
        </C>
        <C titulo filas={2}>
          AMPARO
        </C>
        <C titulo filas={2}>
          {responsabilidad ? "VALOR LÍMITE POR VIGENCIA" : "VALOR"}
        </C>
        <C titulo cols={2}>
          VIGENCIA
        </C>
      </tr>
      <tr>
        <C titulo verde>
          DESDE
        </C>
        <C titulo verde>
          HASTA
        </C>
      </tr>
      {polizas.map((p, i) => (
        <tr key={i}>
          {combinadas[i] > 0 ? (
            <>
              <C titulo filas={combinadas[i]}>
                {p.compania}
              </C>
              <C filas={combinadas[i]}>
                {`N°. ${p.numero}${p.anexo ? `\nANEXO N°. ${p.anexo}` : ""}`}
              </C>
            </>
          ) : null}
          <C>{p.amparo}</C>
          {/* En responsabilidad el límite es uno solo para toda la póliza. */}
          {!responsabilidad ? (
            <C>{pesos(p.valor)}</C>
          ) : combinadas[i] > 0 ? (
            <C filas={combinadas[i]}>
              {pesos(
                polizas.slice(i, i + combinadas[i]).find((x) => x.valor != null)
                  ?.valor ?? null,
              )}
            </C>
          ) : null}
          <C>{p.desde}</C>
          <C>{p.hasta}</C>
        </tr>
      ))}
    </Tabla>
  );
}

export function TablaLocalizacion({
  municipios,
}: {
  municipios: DatosConvenio["municipios"];
}) {
  return (
    <Tabla anchos={[32, 30, 19, 19]}>
      <tr>
        <C titulo verde>
          NOMBRE
        </C>
        <C titulo verde>
          CLASIFICACIÓN
        </C>
        <C titulo verde cols={2}>
          COORDENADAS
        </C>
      </tr>
      {municipios.map((m, i) => (
        <tr key={i}>
          <C>{m.nombre.toUpperCase()}</C>
          <C>{m.clasificacion.toUpperCase()}</C>
          <C>{m.latitud}</C>
          <C>{m.longitud}</C>
        </tr>
      ))}
    </Tabla>
  );
}

export interface ResumenDesembolsos {
  filas: {
    valor: number;
    acumulado: number;
    pagado: boolean;
    pct: number;
    pctAcumulado: number;
  }[];
  /** Porcentaje ya pagado; es el avance financiero del convenio. */
  avance: number;
}

export function resumirDesembolsos(
  desembolsos: DatosConvenio["desembolsos"],
  pagados: number,
): ResumenDesembolsos {
  const valores = desembolsos.map((d) => d.valor ?? 0);
  const total = valores.reduce((s, v) => s + v, 0);
  const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);
  let acumulado = 0;
  const filas = valores.map((valor, i) => {
    acumulado += valor;
    return {
      valor,
      acumulado,
      pagado: i < pagados,
      pct: pct(valor),
      pctAcumulado: pct(acumulado),
    };
  });
  return {
    filas,
    avance: filas.filter((f) => f.pagado).at(-1)?.pctAcumulado ?? 0,
  };
}

function pct(valor: number): string {
  return `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(valor)}%`;
}

export function TablaEstadoEjecucion({
  fisico,
  financiero,
}: {
  fisico: number | null;
  financiero: number | null;
}) {
  return (
    <Tabla anchos={[50, 50]}>
      <tr>
        <C titulo verde>
          ESTADO DE EJECUCIÓN
        </C>
        <C titulo verde>
          PORCENTAJE
        </C>
      </tr>
      <tr>
        <C>Física</C>
        <C>{fisico == null ? "" : pct(fisico)}</C>
      </tr>
      <tr>
        <C>Financiera</C>
        <C>{financiero == null ? "" : pct(financiero)}</C>
      </tr>
    </Tabla>
  );
}

export function TablaObligaciones({
  obligaciones,
  desde,
  mes,
}: {
  obligaciones: DatosConvenio["obligaciones"];
  /** Número de la primera fila: la tabla se parte en varias imágenes. */
  desde: number;
  mes: DatosMesConvenio["obligaciones"];
}) {
  const porId = new Map(mes.map((o) => [o.id, o]));
  return (
    <Tabla anchos={[6, 42, 30, 22]}>
      <tr>
        <C verde />
        <C titulo verde>
          Obligación Contractual
        </C>
        <C titulo verde>
          Actividades Realizadas
        </C>
        <C titulo verde>
          Anexos - Soportes
        </C>
      </tr>
      {obligaciones.map((o, i) => (
        <tr key={o.id}>
          <C>{desde + i}</C>
          <C>{o.texto}</C>
          <C>{porId.get(o.id)?.actividades}</C>
          <C>{porId.get(o.id)?.soportes}</C>
        </tr>
      ))}
    </Tabla>
  );
}

export function TablaFinanciera({
  g,
  resumen,
}: {
  g: GeneralConvenio;
  resumen: ResumenDesembolsos;
}) {
  const valores: [string, number | null][] = [
    ["VALOR INICIAL DEL CONVENIO", g.valorInicial],
    [g.nombreAporte.toUpperCase(), g.aporte],
    [g.nombreContrapartida.toUpperCase(), g.contrapartida],
    ["VALOR TOTAL", g.valorFinal],
  ];
  return (
    <Tabla anchos={[22, 18, 18, 11, 13, 18]}>
      <tr>
        <C titulo verde cols={6}>
          RESUMEN DE GESTIÓN FINANCIERO CONVENIO
        </C>
      </tr>
      {valores.map(([etiqueta, valor], i) => (
        <tr key={i}>
          {i === 0 ? (
            <>
              <C titulo filas={valores.length}>
                {`CONVENIO INTERADMINISTRATIVO\n${g.numero}`}
              </C>
              <C filas={valores.length} cols={2}>
                <strong className="text-black">OBJETO:</strong> {g.objeto}
              </C>
            </>
          ) : null}
          <C titulo verde cols={2}>
            {etiqueta}
          </C>
          <C titulo={i === 0 || i === 3}>{pesos(valor)}</C>
        </tr>
      ))}
      <tr>
        {[
          "DESCRIPCIÓN",
          "VALOR ACTA",
          "VALOR ACUMULADO",
          "VALOR PAGADO",
          "% DESEMBOLSO",
          "% EJECUCIÓN FINANCIERA ACUMULADA",
        ].map((t) => (
          <C key={t} titulo verde>
            {t}
          </C>
        ))}
      </tr>
      {resumen.filas.map((f, i) => (
        <tr key={i}>
          <C>{`DESEMBOLSO N° ${i + 1}`}</C>
          <C>{pesos(f.valor)}</C>
          <C>{pesos(f.acumulado)}</C>
          <C>{f.pagado ? "SI" : "NO"}</C>
          <C>{pct(f.pct)}</C>
          <C>{pct(f.pctAcumulado)}</C>
        </tr>
      ))}
      <tr>
        <C titulo verde cols={4}>
          % DE AVANCE FINANCIERO
        </C>
        <C titulo verde cols={2}>
          {pct(resumen.avance)}
        </C>
      </tr>
    </Tabla>
  );
}
