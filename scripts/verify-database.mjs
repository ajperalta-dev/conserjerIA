import { PGlite } from "@electric-sql/pglite";
import {btree_gist} from '@electric-sql/pglite/contrib/btree_gist';
import fs from "node:fs";
import {verifyPayables} from './verify-payables.mjs';
import {verifyAccounting} from './verify-accounting.mjs';
import {verifyOperations} from './verify-operations.mjs';
import {verifyCommunity} from './verify-community.mjs';
import {verifyAutomations} from './verify-automations.mjs';
import {verifyDocumentAI} from './verify-document-ai.mjs';
import {verifyCopilot} from './verify-copilot.mjs';
import {verifyAIGovernance} from './verify-ai-governance.mjs';
const db = new PGlite({extensions:{btree_gist}});
await db.exec(`
 create role authenticated; create role anon; create role service_role bypassrls;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 grant usage on schema auth to authenticated;
 grant execute on all functions in schema auth to authenticated;
 create table storage.objects(id uuid primary key,bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema storage to authenticated; grant select on storage.objects to authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
`);
for (const file of fs
  .readdirSync("supabase/migrations")
  .filter((f) => f.endsWith(".sql"))
  // PGlite bundled here has no pgvector. RAG migrations are validated against
  // real PostgreSQL with scripts/verify-knowledge.sql (transaction + rollback).
  .filter((f) => !/_knowledge_(base|worker|validity)\.sql$/.test(f))
  .sort())
  {const sql=fs.readFileSync("supabase/migrations/"+file,"utf8");try{await db.exec(sql);}catch(error){console.error(file,error.message,"position",error.position,"internal",error.internalPosition);if(error.position)console.error(sql.slice(Math.max(0,Number(error.position)-100),Number(error.position)+100));await db.close();process.exit(1);}}
const uid = (n) => "00000000-0000-0000-0000-" + String(n).padStart(12, "0");
for (let i = 1; i <= 4; i++)
  await db.query("insert into auth.users values($1,$2,now())", [
    uid(i),
    ["admin", "owner", "tenant", "other"][i - 1] + "@demo.invalid",
  ]);
for (let i = 1; i <= 2; i++) {
  await db.query("insert into public.organizations(id,name) values($1,$2)", [
    uid(10 + i),
    "Demo " + i,
  ]);
  await db.query(
    "insert into public.consortiums(id,organization_id,name) values($1,$2,$3)",
    [uid(20 + i), uid(10 + i), "Consorcio demo " + i],
  );
}
for (let i = 1; i <= 4; i++) {
  const org = i === 4 ? 12 : 11,
    con = i === 4 ? 22 : 21,
    role = ["ADMIN", "OWNER", "TENANT", "ADMIN"][i - 1];
  await db.query(
    "insert into public.organization_members(organization_id,user_id,role) values($1,$2,$3)",
    [uid(org), uid(i), role],
  );
  await db.query(
    "insert into public.consortium_members(organization_id,consortium_id,user_id,role) values($1,$2,$3,$4)",
    [uid(org), uid(con), uid(i), role],
  );
}
async function asUser(n, aal = "aal1") {
  await db.exec("reset role");
  await db.query(
    "select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",
    [
      uid(n),
      JSON.stringify({
        sub: uid(n),
        email: ["admin", "owner", "tenant", "other"][n - 1] + "@demo.invalid",
        aal,
      }),
    ],
  );
  await db.exec("set role authenticated");
}
let checks = 0;
function assert(ok, label) {
  if (!ok) throw Error(label);
  checks++;
  console.log("PASS " + label);
}
assert(
  (await db.query("select count(*)::int n from organization_subscriptions where organization_id=$1 and plan='STARTER' and status='TRIALING' and trial_ends_at>now()", [uid(11)])).rows[0].n === 1,
  "Alta de organización inicia prueba Starter con fecha de vencimiento",
);
await asUser(1);
assert(
  (await db.query("select * from organization_subscriptions")).rows.length === 1,
  "Administrador consulta la suscripción de su organización",
);
assert(
  (await db.query("select saas_can_use($1,'expenses.manage') allowed", [uid(21)])).rows[0].allowed === true &&
  (await db.query("select saas_can_use($1,'accounting.manage') allowed", [uid(21)])).rows[0].allowed === false,
  "Prueba Starter habilita funciones básicas y restringe las profesionales",
);
await denied("update organization_subscriptions set status='ACTIVE'");
const requestChange = await db.query("update organization_subscriptions set pending_plan='PROFESSIONAL',pending_requested_at=now() where organization_id=$1 returning pending_plan", [uid(11)]);
assert(requestChange.rows[0]?.pending_plan === "PROFESSIONAL", "Administrador solicita cambio sin activar el plan ni cargos");
await db.query("update organization_subscriptions set pending_plan=null,pending_requested_at=null where organization_id=$1", [uid(11)]);
await db.query("update organization_onboarding set current_step=2,updated_by=$1 where organization_id=$2", [uid(1), uid(11)]);
assert(
  (await db.query("select count(*)::int n from audit_logs where actor_id=$1 and action='onboarding.progress.updated'", [uid(1)])).rows[0].n === 1,
  "Progreso del onboarding queda auditado",
);
await denied("select platform_metrics()");
assert(
  (await db.query("select * from organizations")).rows.length === 1,
  "Organización autorizada visible",
);
assert(
  (await db.query("select * from consortiums")).rows.length === 1,
  "Administrador aislado de otro consorcio",
);
await asUser(2);
assert(
  (await db.query("select * from organization_subscriptions")).rows.length === 0,
  "Propietario no consulta la suscripción comercial de la organización",
);
assert(
  (await db.query("select * from consortiums")).rows.length === 1,
  "Propietario consulta consorcio autorizado",
);
assert(
  (await db.query("select * from organization_members")).rows.length === 1,
  "Propietario solo consulta su membresía",
);
await asUser(3);
assert(
  (await db.query("select * from organization_billing_events")).rows.length === 0,
  "Inquilino no consulta eventos de facturación SaaS",
);
assert(
  (await db.query("select * from profiles")).rows.length === 0,
  "Inquilino no consulta perfiles ajenos",
);
assert(
  (
    await db.query("select has_permission($1,'finance.read') as allowed", [
      uid(21),
    ])
  ).rows[0].allowed === false,
  "Inquilino sin permiso financiero",
);
async function denied(sql) {
  let failed = false;
  try {
    await db.exec(sql);
  } catch {
    failed = true;
  }
  assert(failed, "Solicitud manipulada rechazada");
}
await denied("update consortium_members set role='ADMIN'");
await denied(
  "insert into role_permissions(role,permission) values('TENANT','finance.read')",
);
await denied(
  "insert into invitations(organization_id,consortium_id,email,role) values('" +
    uid(11) +
    "','" +
    uid(21) +
    "','x@demo.invalid','OWNER')",
);
await asUser(1);
assert(
  (await db.query("update consortiums set name='Alterado' returning id")).rows
    .length === 0,
  "MFA requerido para modificar",
);
await asUser(1, "aal2");
assert(
  (
    await db.query(
      "update consortiums set name='Actualizado' where id=$1 returning id",
      [uid(22)],
    )
  ).rows.length === 0,
  "Ni MFA permite modificar otro consorcio",
);
assert(
  (
    await db.query(
      "update consortiums set name='Actualizado' where id=$1 returning id",
      [uid(21)],
    )
  ).rows.length === 1,
  "Administrador con MFA modifica su consorcio",
);
await denied("select create_property_consortium('" + uid(11) + "','Segundo consorcio')");
assert(
  (await db.query("select count(*)::int n from consortiums where organization_id=$1", [uid(11)])).rows[0].n === 1,
  "Plan Starter rechaza un segundo consorcio sin alterar datos",
);
await db.exec("reset role");
await db.query("update organization_subscriptions set status='LEGACY' where organization_id in($1,$2)", [uid(11), uid(12)]);
assert(
  (await db.query("select name from consortiums where id=$1", [uid(22)]))
    .rows[0].name === "Consorcio demo 2",
  "Operaciones rechazadas conservan datos",
);
assert(
  (await db.query("select * from audit_logs where action='consortiums.UPDATE'")).rows.length === 1,
  "Auditoría inmutable de modificación autorizada",
);

await db.exec("reset role");
const invitation = (
  await db.query(
    "insert into invitations(organization_id,consortium_id,email,role,created_by) values($1,$2,'owner@demo.invalid','OWNER',$3) returning id",
    [uid(12), uid(22), uid(4)],
  )
).rows[0].id;
await asUser(3);
await denied("select accept_invitation('" + invitation + "')");
await asUser(2);
await db.query("select accept_invitation($1)", [invitation]);
assert(
  (await db.query("select * from consortium_members")).rows.length === 2,
  "Aceptación atómica de invitación con email confirmado",
);
await denied("select accept_invitation('" + invitation + "')");
await db.exec("reset role");

await db.exec("reset role");
await db.exec(fs.readFileSync("supabase/seeds/pellegrini.sql", "utf8"));
const demo = "9bca0802-8020-4000-8000-000000000002";
const demoOrg = "9bca0802-8020-4000-8000-000000000001";
await db.query("update organization_subscriptions set status='LEGACY' where organization_id=$1", [demoOrg]);
const fixture = (
  await db.query(
    "select count(*)::int units,count(distinct billing_group_id)::int groups,sum(ownership)::float domain,sum(expenses)::float expenses from units join unit_coefficients on units.id=unit_coefficients.unit_id where units.consortium_id=$1",
    [demo],
  )
).rows[0];
assert(
  fixture.units === 8 &&
    fixture.groups === 6 &&
    fixture.domain === 100 &&
    fixture.expenses === 100,
  "Pellegrini: ocho unidades, seis grupos y dos totales de 100%",
);
const linked = (
  await db.query(
    "select array_agg(u.registry_code order by u.registry_code) codes from units u where u.consortium_id=$1 group by u.billing_group_id having count(*)=2",
    [demo],
  )
).rows
  .map((row) => row.codes.join(","))
  .sort();
assert(
  linked.join(";") === "5,7;6,8",
  "Las cocheras están en los grupos de los dúplex correctos",
);
await db.query(
  "insert into organization_members(organization_id,user_id,role) values($1,$2,'ADMIN'),($1,$3,'OWNER'),($1,$4,'TENANT')",
  [demoOrg, uid(1), uid(2), uid(3)],
);
await db.query(
  "insert into consortium_members(organization_id,consortium_id,user_id,role) values($1,$2,$3,'ADMIN'),($1,$2,$4,'OWNER'),($1,$2,$5,'TENANT')",
  [demoOrg, demo, uid(1), uid(2), uid(3)],
);
await db.query(
  "update residents set user_id=$1 where email='titular1@pellegrini.demo.invalid'",
  [uid(2)],
);
await db.query(
  "update residents set user_id=$1 where email='inquilino1@pellegrini.demo.invalid'",
  [uid(3)],
);
const a = (
  await db.query(
    "select id from units where consortium_id=$1 and registry_code='1'",
    [demo],
  )
).rows[0].id;
await asUser(2);
assert(
  (await db.query("select registry_code from units")).rows
    .map((row) => row.registry_code)
    .join() === "1",
  "Propietario solo ve su unidad vigente",
);
assert(
  (await db.query("select * from residents")).rows.length === 1,
  "Propietario solo ve su ficha personal",
);
await asUser(3);
assert(
  (await db.query("select registry_code from units")).rows
    .map((row) => row.registry_code)
    .join() === "2",
  "Inquilino solo ve su unidad ocupada",
);
assert(
  (await db.query("select * from unit_ownerships")).rows.length === 0,
  "Inquilino no ve la titularidad ajena",
);
await asUser(4, "aal2");
assert(
  (await db.query("select * from units")).rows.length === 0,
  "Admin externo no ve las unidades",
);
await denied(
  "insert into residents(consortium_id,name) values('" + demo + "','Intruso')",
);
await asUser(1);
await denied(
  "insert into residents(consortium_id,name) values('" + demo + "','Sin MFA')",
);
await asUser(1, "aal2");
await denied(
  "update unit_coefficients set expenses=99 where unit_id='" + a + "'",
);
await denied(
  "update residents set user_id='" +
    uid(1) +
    "' where consortium_id='" +
    demo +
    "'",
);
await denied(
  "insert into units(consortium_id,floor_id,registry_code,name,kind) select '" +
    uid(21) +
    "',floor_id,'X','Cruzada','COCHERA' from units where id='" +
    a +
    "'",
);
await denied(
  "insert into unit_ownerships(consortium_id,unit_id,resident_id,starts_on,share) select '" +
    demo +
    "','" +
    a +
    "',id,'2026-04-01',1 from residents where email='titular2@pellegrini.demo.invalid'",
);
const history = (
  await db.query(
    "select count(*)::int total from property_history where consortium_id=$1",
    [demo],
  )
).rows[0].total;
assert(
  history > 8,
  "Historial de modificaciones disponible para el administrador",
);

await db.exec("reset role");
const unlinked = (
  await db.query(
    "insert into residents(consortium_id,name,email) values($1,'Ficha sin vincular','other@demo.invalid') returning id",
    [demo],
  )
).rows[0].id;
await db.query(
  "insert into organization_members(organization_id,user_id,role) values($1,$2,'OWNER')",
  [demoOrg, uid(4)],
);
await db.query(
  "insert into consortium_members(organization_id,consortium_id,user_id,role) values($1,$2,$3,'OWNER')",
  [demoOrg, demo, uid(4)],
);
const portalInvite = (
  await db.query(
    "insert into invitations(organization_id,consortium_id,email,role,created_by,resident_id) values($1,$2,'other@demo.invalid','TENANT',$3,$4) returning id",
    [demoOrg, demo, uid(1), unlinked],
  )
).rows[0].id;
await asUser(4);
await db.query("select accept_invitation($1)", [portalInvite]);
assert(
  (await db.query("select id from residents where user_id=$1", [uid(4)]))
    .rows[0].id === unlinked,
  "Se vincula una ficha a un miembro existente",
);
assert(
  (
    await db.query(
      "select role from consortium_members where consortium_id=$1",
      [demo],
    )
  ).rows[0].role === "OWNER",
  "La vinculación conserva el rol preexistente",
);

await db.exec("reset role");
const document = (
  await db.query(
    "insert into book_documents(consortium_id,title,category,unit_id) values($1,'Plano privado','mensura',$2) returning id",
    [demo, a],
  )
).rows[0].id;
const version = uid(701);
const objectPath = demo + "/" + document + "/" + version;
await db.query(
  "insert into book_versions(id,consortium_id,document_id,path,file_name,mime,size_bytes) values($1,$2,$3,$4,'plano.pdf','application/pdf',20)",
  [version, demo, document, objectPath],
);
await db.query(
  "insert into storage.objects(id,bucket_id,name) values($1,'building-book',$2)",
  [uid(702), objectPath],
);
await asUser(2);
assert(
  (await db.query("select * from book_documents")).rows.length === 0,
  "El propietario requiere permiso explícito del documento",
);
await denied("select book_access('" + version + "','vista')");
await db.exec("reset role");
await db.query(
  "insert into book_permissions(document_id,consortium_id,user_id) values($1,$2,$3),($1,$2,$4)",
  [document, demo, uid(2), uid(3)],
);
await asUser(3);
assert(
  (await db.query("select * from book_versions")).rows.length === 0,
  "La autorización documental no concede acceso a otra unidad",
);
await denied("select book_access('" + version + "','descarga')");
await asUser(2);
assert(
  (await db.query("select * from book_versions")).rows.length === 1,
  "El titular autorizado puede consultar versiones",
);
assert(
  (await db.query("select * from storage.objects")).rows.length === 0,
  "Storage exige el registro previo del acceso",
);
await db.query("select book_access($1,'vista')", [version]);
assert(
  (await db.query("select * from storage.objects")).rows.length === 1,
  "El acceso registrado habilita un ticket de lectura",
);
await db.exec("reset role");
const event = (
  await db.query(
    "select action from book_events where document_id=$1 and actor_id=$2 and action='vista'",
    [document, uid(2)],
  )
).rows[0];
assert(
  event?.action === "vista",
  "El acceso sensible queda auditado con su actor",
);
await db.query(
  "delete from book_permissions where document_id=$1 and user_id=$2",
  [document, uid(2)],
);
await asUser(2);
assert(
  (await db.query("select * from storage.objects")).rows.length === 0,
  "Revocar el permiso bloquea nuevos accesos incluso con ticket",
);
await asUser(1);
await denied(
  "insert into book_documents(consortium_id,title,category) values('" +
    demo +
    "','Sin MFA','mensura')",
);
await denied("update book_versions set file_name='alterado.pdf'");

await db.exec("reset role");
await db.exec(fs.readFileSync("supabase/seeds/pellegrini_finance.sql", "utf8"));
const budget = (
  await db.query("select id from budgets where consortium_id=$1", [demo])
).rows[0].id;
await asUser(1, "aal2");
const command = async (operation, payload) =>
  (
    await db.query("select finance_command($1,$2,$3) id", [
      demo,
      operation,
      payload,
    ])
  ).rows[0].id;
const settlement = await command("settlement", {
  budget_id: budget,
  period: "2026-12-01",
  due_on: "2026-12-10",
});
await denied(
  "select finance_command('" +
    demo +
    "','calculate','{\"id\":\"" +
    settlement +
    "\"}')",
);
await db.exec("reset role");
await db.query("update budgets set basis='MONTHLY' where id=$1", [budget]);
await asUser(1, "aal2");
await command("calculate", { id: settlement });
const snapshot = (
  await db.query("select snapshot from settlements where id=$1", [settlement])
).rows[0].snapshot;
assert(
  snapshot.total_cents === "61320600",
  "SQL conserva el total exacto del presupuesto de referencia",
);
const amounts = (
  await db.query(
    "select u.registry_code,sum((value->>'amount_cents')::numeric)::text amount from settlements s,jsonb_array_elements(s.snapshot->'units') value join units u on u.id=(value->>'id')::uuid where s.id=$1 group by u.registry_code order by u.registry_code",
    [settlement],
  )
).rows;
const groupTotals = [
  BigInt(amounts[0].amount),
  BigInt(amounts[1].amount),
  BigInt(amounts[2].amount),
  BigInt(amounts[3].amount),
  BigInt(amounts[4].amount) + BigInt(amounts[6].amount),
  BigInt(amounts[5].amount) + BigInt(amounts[7].amount),
];
assert(
  groupTotals.join(",") ===
    "7444321,13809399,6506116,8658469,12405157,12497138",
  "SQL reproduce los seis grupos y sus centavos exactos",
);
await denied(
  "select finance_command('" +
    demo +
    "','settlement','{\"budget_id\":\"" +
    budget +
    '","period":"2026-12-01","due_on":"2026-12-10"}\')',
);
assert(
  (await db.query("select * from account_entries")).rows.length === 0,
  "La simulación no genera deuda",
);
for (const state of ["PENDING_APPROVAL", "APPROVED", "PUBLISHED"])
  await command("transition", { id: settlement, state });
assert(
  (
    await db.query("select * from unit_charges where settlement_id=$1", [
      settlement,
    ])
  ).rows.length === 8,
  "Publicación crea ocho obligaciones, una por unidad",
);
assert(
  (
    await db.query(
      "select sum(case when kind='DEBIT' then amount_cents else -amount_cents end)::text total from account_entries where consortium_id=$1",
      [demo],
    )
  ).rows[0].total === "61320600",
  "El total publicado coincide con los débitos de las unidades",
);
const request = uid(900);
const payment = {
  unit_id: a,
  kind: "PAYMENT",
  amount_cents: "10000",
  effective_on: "2026-12-11",
  due_on: "",
  reason: "Pago parcial de prueba",
  request_key: request,
};
const paymentId = await command("entry", payment);
assert(
  paymentId === (await command("entry", payment)),
  "Reintentar un pago no duplica el crédito",
);
await denied(
  "select finance_command('" +
    demo +
    "','calculate','{\"id\":\"" +
    settlement +
    "\"}')",
);
await denied("update unit_charges set amount_cents=1");
await asUser(3);
assert(
  (await db.query("select * from unit_charges")).rows.length === 1,
  "Inquilino solo ve la obligación de su unidad",
);
await denied("select finance_command('" + demo + "','entry','{}')");

await asUser(1, "aal2");
let replayRejected = false;
try {
  await command("entry", { ...payment, amount_cents: "20000" });
} catch {
  replayRejected = true;
}
assert(
  replayRejected,
  "Una clave de pago no puede reutilizarse con otro importe",
);
const cat = (
  await db.query(
    "select id from expense_categories where consortium_id=$1 limit 1",
    [demo],
  )
).rows[0].id;
const line = {
  category_id: cat,
  concept: "Gasto particular",
  amount_cents: "321",
  expense_date: "2027-01-01",
  ordinary: true,
  habitual: false,
  fixed: false,
  scope: "INDIVIDUAL",
  component: "PARTICULAR",
  responsibility: "Contrato ficticio de prueba",
  rule: { method: "CUSTOM", weights: { [a]: "1" }, excluded: [], reason: "" },
};
await command("expense", {
  items: [
    line,
    {
      ...line,
      concept: "Descuento documentado",
      component: "DISCOUNT",
      amount_cents: "-21",
    },
  ],
});
const individual = await command("settlement", {
  period: "2027-01-01",
  due_on: "2027-01-10",
});
await command("calculate", { id: individual });
const individualSnapshot = (
  await db.query("select snapshot from settlements where id=$1", [individual])
).rows[0].snapshot;
assert(
  individualSnapshot.units.find((u) => u.id === a).amount_cents === "300" &&
    individualSnapshot.units
      .filter((u) => u.id !== a)
      .every((u) => u.amount_cents === "0"),
  "Gastos particulares y descuentos solo afectan a la unidad asignada",
);
const linesTotal = individualSnapshot.units.reduce(
  (sum, u) =>
    sum + u.lines.reduce((partial, l) => partial + BigInt(l.amount_cents), 0n),
  0n,
);
assert(
  linesTotal === 300n,
  "El detalle por concepto reconcilia con el importe total",
);
await command("entry", {
  unit_id: a,
  kind: "DEBIT",
  amount_cents: "10000",
  effective_on: "2020-01-01",
  due_on: "2020-01-01",
  reason: "Capital ficticio vencido",
  request_key: uid(902),
});
const interest = {
  unit_id: a,
  interest_from: "2020-01-02",
  interest_to: "2020-01-03",
  rate_bps: 300,
  reason: "Tasa de prueba expresamente configurada",
  request_key: uid(903),
};
const interestId = await command("interest", interest);
assert(
  (
    await db.query("select amount_cents from account_entries where id=$1", [
      interestId,
    ])
  ).rows[0].amount_cents === 10,
  "Interés diario simple exacto de diez centavos",
);
let overlapRejected = false;
try {
  await command("interest", { ...interest, request_key: uid(904) });
} catch {
  overlapRejected = true;
}
assert(
  overlapRejected,
  "Los intereses no se duplican en períodos superpuestos",
);
// Provider observations are tested only in this disposable database.
await asUser(1, "aal2");
const collection = async (op, p) =>
  (await db.query("select collection_command($1,$2,$3) id", [demo, op, p]))
    .rows[0].id;
const charge = (
  await db.query(
    "select id from unit_charges where unit_id=$1 and settlement_id=$2",
    [a, settlement],
  )
).rows[0].id;
const createIntent = async (live = true) =>
  collection("intent", {
    charge_id: charge,
    amount_cents: "1000",
    provider: "mercadopago",
    collector_id: "123",
    live,
  });
let legacyBlocked = false;
try {
  await createIntent();
} catch {
  legacyBlocked = true;
}
assert(
  legacyBlocked,
  "Pago manual previo bloquea otra cobranza hasta imputarse",
);
await collection("external", {
  charge_id: charge,
  amount_cents: "10000",
  reference: "Imputación del pago manual previo",
  request_key: uid(991),
  entry_id: paymentId,
});
assert(
  (
    await db.query(
      "select count(*)::int n from account_entries where request_key=$1",
      [request],
    )
  ).rows[0].n === 1,
  "Imputar pago previo no duplica crédito",
);
const intent = await createIntent();
assert(
  (await createIntent()) === intent,
  "Reintento de checkout conserva un único intento",
);
const observation = {
  id: "12345",
  reference: intent,
  collectorId: "123",
  currency: "ARS",
  cents: "1000",
  refundedCents: "0",
  live: true,
  status: "pending",
  updatedAt: "2026-12-01T12:00:00Z",
  event_key: "pending",
};
await denied(
  "select collection_verified('" +
    demo +
    "','" +
    JSON.stringify(observation) +
    "')",
);
async function verified(p, cid = demo) {
  await db.exec("reset role; set role service_role");
  return (await db.query("select collection_verified($1,$2) outcome", [cid, p]))
    .rows[0].outcome;
}
assert(
  (await verified(observation)) === "applied",
  "Pago pendiente verificable no genera crédito",
);
const approved = {
  ...observation,
  status: "approved",
  updatedAt: "2026-12-01T12:01:00Z",
  event_key: "approved",
};
assert(
  (await verified(approved)) === "applied",
  "Pago exitoso verificado se aplica",
);
assert(
  (await verified(approved)) === "duplicate",
  "Webhook duplicado es idempotente",
);
await db.exec("reset role");
assert(
  (
    await db.query("select applied_cents from payments where intent_id=$1", [
      intent,
    ])
  ).rows[0].applied_cents === 1000,
  "Pago parcial imputa exactamente mil centavos",
);
assert(
  (await db.query("select count(*)::int n from payment_allocations")).rows[0]
    .n === 1,
  "Webhook duplicado no crea doble cobranza",
);
let invalid = 0;
for (const bad of [
  { ...approved, cents: "999" },
  { ...approved, currency: "USD" },
  { ...approved, collectorId: "other" },
]) {
  try {
    await verified({ ...bad, event_key: "bad" + invalid });
  } catch {
    invalid++;
  }
}
assert(
  invalid === 3,
  "Se rechazan importe, moneda y cuenta de cobro incorrectos",
);
let cross = false;
try {
  await verified({ ...approved, event_key: "cross" }, uid(22));
} catch {
  cross = true;
}
assert(cross, "Evento de otro consorcio no se aplica");
assert(
  (await verified({ ...observation, event_key: "old" })) === "stale",
  "Evento fuera de orden no revierte el pago",
);
assert(
  (await verified({ ...approved, id: "22222", event_key: "double" })) ===
    "review_duplicate",
  "Segundo cobro para el mismo intento exige conciliación",
);
assert(
  (await verified({
    ...approved,
    status: "rejected",
    updatedAt: "2026-12-01T12:02:00Z",
    event_key: "regression",
  })) === "review_regression",
  "Rechazo tardío no borra un pago aprobado",
);
assert(
  (await verified({
    ...approved,
    status: "refunded",
    refundedCents: "1000",
    updatedAt: "2026-12-01T12:03:00Z",
    event_key: "refund",
  })) === "applied",
  "Devolución verificable registra reversión",
);
await db.exec("reset role");
assert(
  (await db.query("select sum(amount_cents)::int n from payment_allocations"))
    .rows[0].n === 0,
  "Devolución conserva el historial y revierte el neto",
);
await db.query("update organization_subscriptions set plan='STARTER',pricing_mode='CONSORTIUM',status='ACTIVE' where organization_id=$1", [demoOrg]);
await asUser(1, "aal2");
let mandateDenied = false;
try {
  await collection("mandate", { unit_id: a, amount_cents: "1000", limit_cents: "1200", consent: "Autorización ficticia expresa de importe fijo mensual" });
} catch { mandateDenied = true; }
assert(mandateDenied, "El trigger PostgreSQL bloquea mandatos recurrentes fuera del plan");
await db.exec("reset role");
await db.query("update organization_subscriptions set plan='STARTER',pricing_mode='CONSORTIUM',status='LEGACY' where organization_id=$1", [demoOrg]);
await asUser(1, "aal2");
const mandate = await collection("mandate", {
  unit_id: a,
  amount_cents: "1000",
  limit_cents: "1200",
  consent: "Autorización ficticia expresa de importe fijo mensual",
});
await collection("cancel_mandate", { id: mandate });
assert(
  (await db.query("select state from payment_mandates where id=$1", [mandate]))
    .rows[0].state === "cancelled",
  "Solicitud de mandato se cancela sin generar débito",
);
await asUser(4, "aal2");
assert(
  (await db.query("select * from payment_intents")).rows.length === 0,
  "Administrador externo no ve cobranzas ajenas",
);
await denied(
  "select collection_command('" +
    demo +
    "','external','" +
    JSON.stringify({
      charge_id: charge,
      amount_cents: "1",
      reference: "fraude",
      request_key: uid(990),
    }) +
    "')",
);
await asUser(3);
assert(
  (await db.query("select * from payment_intents")).rows.length === 0,
  "Inquilino no ve checkout de otra persona",
);
await denied("update payments set applied_cents=999999");
await asUser(1, "aal2");
const sandboxIntent = await createIntent(false);
const beforeSandbox = (
  await db.query("select count(*)::int n from account_entries")
).rows[0].n;
assert(
  (await verified({
    ...approved,
    id: "33333",
    reference: sandboxIntent,
    live: false,
    event_key: "sandbox",
  })) === "sandbox",
  "Sandbox procesa confirmación sin acreditar deuda real",
);
await asUser(1, "aal2");
assert(
  (await db.query("select count(*)::int n from account_entries")).rows[0].n ===
    beforeSandbox,
  "Sandbox no modifica el libro financiero",
);
assert(
  (await verified({
    ...approved,
    id: "33333",
    reference: sandboxIntent,
    live: false,
    status: "rejected",
    updatedAt: "2026-12-01T13:00:00Z",
    event_key: "rejected",
  })) === "sandbox",
  "Pago rechazado no crea créditos",
);
await db.exec("reset role");
const proofId = uid(992),
  path = demo + "/" + uid(1) + "/" + charge + "/" + proofId;
await db.query(
  "insert into storage.objects(id,bucket_id,name) values($1,'payment-proofs',$2)",
  [proofId, path],
);
await asUser(1, "aal2");
await collection("proof", {
  id: proofId,
  charge_id: charge,
  amount_cents: "1000",
  object_path: path,
  reference: "Transferencia ficticia",
});
assert(
  (
    await db.query(
      "select * from storage.objects where bucket_id='payment-proofs'",
    )
  ).rows.length === 0,
  "Storage exige auditoría previa para descargar comprobante",
);
await db.query("select collection_access($1,'proof',$2)", [demo, proofId]);
assert(
  (
    await db.query(
      "select * from storage.objects where bucket_id='payment-proofs'",
    )
  ).rows.length === 1,
  "Acceso auditado habilita URL privada del comprobante",
);
await collection("reject_proof", { id: proofId });
assert(
  (await db.query("select state from payment_proofs where id=$1", [proofId]))
    .rows[0].state === "rejected",
  "Rechazar comprobante no imputa un pago",
);
await asUser(3);
assert(
  (await db.query("select * from payment_proofs")).rows.length === 0,
  "El comprobante de otra cuenta está aislado",
);
await asUser(2);
const ownBalances = (
  await db.query("select * from collection_charge_balances($1)", [demo])
).rows;
assert(
  ownBalances.some(
    (b) => b.charge_id === charge && Number(b.paid_cents) === 10000,
  ),
  "El titular ve el importe aplicado por otra cuenta sin acceder a sus datos privados",
);
await asUser(4);
assert(
  (await db.query("select * from collection_charge_balances($1)", [demo])).rows
    .length === 0,
  "El resumen de cobranza no revela unidades de otro consorcio",
);
await verifyPayables({db,asUser,assert,denied,uid,cid:demo});
await verifyAccounting({db,asUser,assert,uid,cid:demo});
await verifyOperations({db,asUser,assert,uid,cid:demo});
await verifyCommunity({db,asUser,assert,uid,cid:demo});
await verifyAutomations({db,asUser,assert,uid,cid:demo});
await verifyDocumentAI({db,asUser,assert,uid,cid:demo});
await verifyCopilot({db,asUser,assert,uid,cid:demo});
await verifyAIGovernance({db,asUser,assert,uid,cid:demo});
await asUser(1,"aal2");
const bankRows = [{account:"Cuenta piloto de prueba", reference:"bank-test-001",date:"2026-11-01",amount_cents:"100",entry_id:null}];
const importBank=()=>db.query("select pilot_bank_command($1,$2::jsonb) n",[demo,JSON.stringify(bankRows)]);
assert((await importBank()).rows[0].n===1,"Extracto importa una fila");
assert((await importBank()).rows[0].n===0,"Reintento bancario no duplica");
bankRows[0].amount_cents="101";
await denied("select pilot_bank_command('"+demo+"','"+JSON.stringify(bankRows)+"'::jsonb)");
assert((await db.query("select amount_cents from pilot_bank_movements where bank_reference='bank-test-001'")).rows[0].amount_cents==="100","Duplicado rechazado conserva importe");
await denied("update pilot_bank_movements set amount_cents=101 where bank_reference='bank-test-001'");
await denied("update pilot_bank_movements set entry_id='"+uid(999)+"' where bank_reference='bank-test-001'");
assert((await db.query("select entry_id from pilot_bank_movements where bank_reference='bank-test-001'")).rows[0].entry_id===null,"Conciliación rechazada no modifica extracto");
await asUser(4,"aal2");
assert((await db.query("select * from pilot_bank_movements")).rows.length===0,"Extractos aislados entre consorcios");
await denied("select pilot_bank_command('"+demo+"','"+JSON.stringify(bankRows)+"'::jsonb)");
await asUser(2,"aal2");
assert((await db.query("select * from pilot_bank_movements")).rows.length===0,"Residente no consulta extractos");
await asUser(1,"aal2");
const statementKey=uid(990);
const createStatement=()=>db.query("select monthly_statement_command($1,'2027-04-01','create',null,'Rendición ficticia para validación',$2) id",[demo,statementKey]);
const statementId=(await createStatement()).rows[0].id;
assert((await createStatement()).rows[0].id===statementId,"Crear rendición es idempotente");
await denied("select monthly_statement_command('"+demo+"','2027-05-01','create',null,'Otro período con clave repetida','"+statementKey+"')");
await denied("update monthly_statements set state='PUBLISHED' where id='"+statementId+"'");
await denied("update monthly_statements set snapshot='{}' where id='"+statementId+"'");
await db.query("select monthly_statement_command($1,'2027-04-01','approve',$2)",[demo,statementId]);
assert((await db.query("select state from monthly_statements where id=$1",[statementId])).rows[0].state==="APPROVED","Rendición aprobada");
await asUser(2,"aal2");
assert((await db.query("select * from monthly_statements")).rows.length===0,"Propietario no accede a borradores");
await denied("select monthly_statement_command('"+demo+"','2027-04-01','publish','"+statementId+"')");
await asUser(1,"aal2");
await db.query("select monthly_statement_command($1,'2027-04-01','publish',$2)",[demo,statementId]);
await db.query("select monthly_statement_command($1,'2027-04-01','publish',$2)",[demo,statementId]);
const publishedBefore=(await db.query("select snapshot from monthly_statements where id=$1",[statementId])).rows[0].snapshot;
assert((await db.query("select count(*) n from operation_notifications where resource_id=$1",[statementId])).rows[0].n!=="0","Publicar avisa a propietarios");
await denied("update monthly_statements set reason='Cambio retrospectivo prohibido' where id='"+statementId+"'");
await denied("delete from monthly_statements where id='"+statementId+"'");
assert(JSON.stringify((await db.query("select snapshot from monthly_statements where id=$1",[statementId])).rows[0].snapshot)===JSON.stringify(publishedBefore),"Rechazo conserva instantánea publicada");
await asUser(2,"aal2");
assert((await db.query("select * from monthly_statements where id=$1",[statementId])).rows.length===1,"Propietario autorizado consulta versión publicada");
await asUser(3,"aal2");
assert((await db.query("select * from monthly_statements")).rows.length===0,"Inquilino no accede a rendición privada");
await asUser(4,"aal2");
await db.exec("reset role");
const otherStatement=(await db.query("insert into monthly_statements(consortium_id,month,version,reason,created_by,request_key) values($1,'2027-04-01',1,'Rendición del segundo consorcio',$2,$3) returning id",[uid(22),uid(4),uid(991)])).rows[0].id;
await asUser(1,"aal2");
assert((await db.query("select * from monthly_statements where id=$1",[otherStatement])).rows.length===0,"Rendición aislada entre consorcios");
await denied("select monthly_statement_command('"+uid(22)+"','2027-04-01','approve','"+otherStatement+"')");
const staleId=(await db.query("select monthly_statement_command($1,'2026-11-01','create',null,'Revisión antes de nuevo movimiento',$2) id",[demo,uid(992)])).rows[0].id;
await db.query("select pilot_bank_command($1,$2::jsonb)",[demo,JSON.stringify([{account:"Cuenta piloto de prueba",reference:"bank-test-stale",date:"2026-11-02",amount_cents:"200",entry_id:null}])]);
await denied("select monthly_statement_command('"+demo+"','2026-11-01','approve','"+staleId+"')");
assert((await db.query("select state from monthly_statements where id=$1",[staleId])).rows[0].state==="DRAFT","Cambio de movimientos exige nueva versión sin aprobar datos antiguos");
console.log(checks + " PostgreSQL security checks passed.");
await db.close();
