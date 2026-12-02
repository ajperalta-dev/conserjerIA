import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { textPdf } from "@/modules/finance/pdf";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const scope = await requireScope(),
    db = await serverClient(),
    { id } = await params;
  const { data: a } = await db
    .from("assemblies")
    .select("*")
    .eq("id", id)
    .eq("consortium_id", scope.consortium_id)
    .maybeSingle();
  if (!a) return new Response(null, { status: 404 });
  const [{ data: ballots, error: b }, { data: decisions, error: d }] =
    await Promise.all([
      db.from("assembly_ballots").select("*").eq("assembly_id", id),
      db.from("assembly_decisions").select("*").eq("assembly_id", id),
    ]);
  if (b || d) return new Response(null, { status: 503 });
  const report = [
    "ConserjerIA · Borrador de acta · " + scope.consortiumName,
    a.title,
    a.kind + " · " + a.starts_at + " · " + a.location,
    "Estado " + a.state,
    "Orden del día: " + a.agenda,
    "Reglas documentadas: " + a.rules_basis,
    "Quórum mínimo " +
      a.quorum_percent +
      "%; mayoría " +
      a.majority_percent +
      "%, base " +
      a.majority_basis +
      "; estricta " +
      a.strict_majority,
    ...(ballots ?? []).flatMap((v) => [
      "Votación: " + v.question,
      "Presentes (peso) " + v.present_weight + "/100; estado " + v.state,
      "Resultado registrado: " + JSON.stringify(v.result),
    ]),
    ...(decisions ?? []).map(
      (v) =>
        "Decisión: " +
        v.description +
        " · " +
        v.state +
        " · " +
        (v.evidence ?? "Seguimiento pendiente"),
    ),
    "Documento interno. Requiere revisión, firmas y verificación del reglamento y normativa aplicables. No acredita validez jurídica automática.",
  ];
  return new Response(new Uint8Array(textPdf(report)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="acta-' + id + '.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
