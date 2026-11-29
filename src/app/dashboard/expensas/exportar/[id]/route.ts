import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { propertyWorkspace } from "@/modules/properties/repository";
import { snapshot, type SnapshotUnit } from "@/modules/finance/snapshot";
import { textPdf } from "@/modules/finance/pdf";
import { money } from "@/modules/finance/engine";
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = z.uuid().safeParse((await params).id),
    unitId = request.nextUrl.searchParams.get("unidad");
  if (!id.success || (unitId && !z.uuid().safeParse(unitId).success))
    return new Response(null, { status: 404 });
  const { client, scope } = await propertyWorkspace();
  let rows: SnapshotUnit[] = [],
    period = "",
    due = "",
    state = "PUBLISHED";
  let instructions: Record<string, string | null> | null = null;
  if (["ADMIN", "ACCOUNTANT"].includes(scope.role)) {
    const { data } = await client
      .from("settlements")
      .select("*")
      .eq("consortium_id", scope.consortium_id)
      .eq("id", id.data)
      .maybeSingle();
    const snap = snapshot(data?.snapshot);
    if (!data || !snap) return new Response(null, { status: 404 });
    rows = unitId ? snap.units.filter((u) => u.id === unitId) : snap.units;
    period = data.period;
    due = data.due_on;
    state = data.state;
    instructions = snap.instructions;
  } else {
    if (!unitId) return new Response(null, { status: 404 });
    const { data } = await client
      .from("unit_charges")
      .select("*")
      .eq("consortium_id", scope.consortium_id)
      .eq("settlement_id", id.data)
      .eq("unit_id", unitId)
      .maybeSingle();
    if (!data) return new Response(null, { status: 404 });
    rows = [data.snapshot as unknown as SnapshotUnit];
    due = data.due_on;
    const snap = data.snapshot as Record<string, unknown>;
    period = String(snap.period ?? "Liquidación " + id.data);
    instructions = snap.instructions as Record<string, string | null> | null;
  }
  if (!rows.length) return new Response(null, { status: 404 });
  const table = [
    [
      "Unidad registral",
      "Denominación",
      "Coeficiente %",
      "Concepto",
      "Regla",
      "Importe concepto ARS",
      "Responsabilidad",
    ],
    ...rows.flatMap((unit) =>
      unit.lines.flatMap((line) =>
        line.concepts.map((concept) => [
          unit.registry,
          unit.name,
          String(unit.coefficient ?? ""),
          concept.concept,
          line.rule.method,
          money(line.amount_cents),
          concept.responsibility,
        ]),
      ),
    ),
    [],
    [
      "Unidad",
      "Nueva expensa",
      "Saldo anterior al cálculo",
      "Total a pagar",
      "Vencimiento",
    ],
    ...rows.map((unit) => [
      unit.name,
      money(unit.amount_cents),
      money(unit.prior_cents),
      money(BigInt(unit.amount_cents) + BigInt(unit.prior_cents)),
      due,
    ]),
  ];
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Disposition":
      'attachment; filename="expensas-' +
      id.data +
      "." +
      (request.nextUrl.searchParams.get("formato") ?? "pdf") +
      '"',
  };
  const format = request.nextUrl.searchParams.get("formato") ?? "pdf";
  if (!["csv", "xlsx", "pdf"].includes(format))
    return new Response(null, { status: 400 });
  const instructionsText = instructions
    ? Object.entries(instructions)
        .filter(([, value]) => value)
        .map(([key, value]) => key + " " + value)
        .join(" · ")
    : "Instrucciones de pago pendientes de cargar por administración.";
  const intro = [
    "ConserjerIA · " + scope.consortiumName,
    "Liquidación " + period + " · " + state,
    "Vencimiento " + due,
    instructionsText,
  ];
  if (format === "csv") {
    const safe = (value: string) =>
      '"' +
      ((/^[=+@-]/.test(value) ? "'" : "") + value).replace(/"/g, '""') +
      '"';
    return new NextResponse(
      "\ufeff" +
        [...intro.map((line) => [line]), ...table]
          .map((row) => row.map(safe).join(";"))
          .join("\r\n"),
      { headers: { ...headers, "Content-Type": "text/csv; charset=utf-8" } },
    );
  }
  if (format === "xlsx") {
    const XLSX = await import("xlsx");
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      book,
      XLSX.utils.aoa_to_sheet([...intro.map((line) => [line]), ...table]),
      "Liquidación",
    );
    return new NextResponse(
      new Uint8Array(XLSX.write(book, { bookType: "xlsx", type: "buffer" })),
      {
        headers: {
          ...headers,
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      },
    );
  }
  return new NextResponse(
    new Uint8Array(
      textPdf([...intro, "", ...table.map((row) => row.join(" | "))]),
    ),
    { headers: { ...headers, "Content-Type": "application/pdf" } },
  );
}
