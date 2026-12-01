import { requireAuth } from "@/lib/auth";
import {
  computeBalances,
  computeInstallmentsSummary,
  computeReceivablesSummary,
  listTransactions,
} from "@/lib/store";

function escapeCsvCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const unauth = await requireAuth(request);
  if (unauth) return unauth;

  const { searchParams } = new URL(request.url);
  const mes = searchParams.get("mes") ?? undefined;
  const tipoExport = searchParams.get("tipo") ?? "movimientos";

  const [balances, transactions, instSummary, recSummary] = await Promise.all([
    computeBalances(mes),
    listTransactions(mes ? { mes } : undefined),
    computeInstallmentsSummary(),
    computeReceivablesSummary(),
  ]);

  const accMap = new Map(balances.accounts.map((a) => [a.id, a.nombre]));
  const cardMap = new Map(balances.cards.map((c) => [c.id, c.nombre]));
  const pocketMap = new Map(balances.pockets.map((p) => [p.id, p.nombre]));

  const lines: string[] = [];

  if (tipoExport === "resumen") {
    lines.push("SECCION,NOMBRE,TIPO_DETALLE,SALDO_O_VALOR,EXTRA");
    for (const acc of balances.accounts) {
      lines.push(
        [
          "CUENTA_BANCARIA",
          acc.nombre,
          acc.tipo,
          acc.saldoActual,
          `Inicial: ${acc.saldoInicial}`,
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }
    for (const p of balances.pockets) {
      lines.push(
        [
          "BOLSILLO",
          p.nombre,
          p.tipo,
          p.saldoActual,
          `Cuenta: ${p.cuentaNombre ?? ""}`,
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }
    for (const t of instSummary.tarjetas) {
      lines.push(
        [
          "EXTRACTO_TARJETA_MES",
          t.tarjetaNombre,
          `Corte dia ${t.diaCorte} / Pago dia ${t.diaPago}`,
          t.totalPagarMes,
          `Cuotas: ${t.totalCuotasMes} + Suscripciones: ${t.totalSuscripcionesMes}`,
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }
    for (const f of recSummary.amigos) {
      lines.push(
        [
          "CUENTA_POR_COBRAR_AMIGO",
          f.amigo,
          `${f.comprasActivasCount} cobro(s) activo(s)`,
          f.saldoPendiente,
          `Abonado: ${f.totalAbonado}`,
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }
  } else {
    lines.push(
      [
        "ID",
        "FECHA",
        "TIPO",
        "MONTO_PESOS",
        "CATEGORIA",
        "CUENTA_ORIGEN",
        "CUENTA_DESTINO",
        "TARJETA",
        "BOLSILLO",
        "NOTA",
        "TEXTO_ORIGINAL",
      ].join(","),
    );

    for (const tx of transactions) {
      lines.push(
        [
          tx.id,
          tx.fecha,
          tx.tipo,
          tx.monto,
          tx.categoria,
          tx.cuentaId ? (accMap.get(tx.cuentaId) ?? tx.cuentaId) : "",
          tx.cuentaDestinoId
            ? (accMap.get(tx.cuentaDestinoId) ?? tx.cuentaDestinoId)
            : "",
          tx.tarjetaId ? (cardMap.get(tx.tarjetaId) ?? tx.tarjetaId) : "",
          tx.bolsilloId ? (pocketMap.get(tx.bolsilloId) ?? tx.bolsilloId) : "",
          tx.nota ?? "",
          tx.textoOriginal ?? "",
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }
  }

  // BOM UTF-8 para que Excel en Windows abra tildes y caracteres especiales perfectamente
  const csvContent = "\uFEFF" + lines.join("\r\n");
  const filename =
    tipoExport === "resumen"
      ? `resumen-financiero-${mes ?? "actual"}.csv`
      : `movimientos-${mes ?? "todos"}.csv`;

  return new Response(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
