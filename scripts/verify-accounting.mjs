export async function verifyAccounting({ db, asUser, assert, uid, cid }) {
  await asUser(1, "aal2");
  const cmd = async (op, p) =>
    (await db.query("select accounting_command($1,$2,$3) id", [cid, op, p]))
      .rows[0].id;
  const a = await cmd("account", {
      code: "101",
      name: "Caja de prueba",
      kind: "ASSET",
    }),
    b = await cmd("account", {
      code: "301",
      name: "Apertura de prueba",
      kind: "EQUITY",
    });
  const p = {
    effective_on: "2026-11-01",
    memo: "Apertura ficticia descartable",
    source_key: "test:opening",
    lines: [
      { account_id: a, debit_cents: "10001", credit_cents: "0" },
      { account_id: b, debit_cents: "0", credit_cents: "10001" },
    ],
  };
  const id = await cmd("post", p);
  assert(
    (await cmd("post", p)) === id,
    "Asiento idempotente conserva referencia",
  );
  async function rejects(op, data) {
    let failed = false;
    try {
      await cmd(op, data);
    } catch {
      failed = true;
    }
    assert(failed, "Contabilidad rechaza " + op);
  }
  await rejects("post", { ...p, memo: "Referencia alterada" });
  await rejects("post", {
    ...p,
    source_key: "test:bad",
    lines: [p.lines[0], { ...p.lines[1], credit_cents: "10000" }],
  });
  assert(
    (await db.query("select count(*)::int n from journal_entries")).rows[0]
      .n === 1,
    "Rechazo no deja asientos parciales",
  );
  await cmd("approve", {
    month: "2026-11-01",
    reason: "Revisión ficticia de cierre",
  });
  await rejects("post", { ...p, source_key: "test:blocked" });
  await rejects("close", {
    month: "2026-11-01",
    reason: "Misma persona no debe cerrar",
  });
  await cmd("reopen", {
    month: "2026-11-01",
    reason: "Reapertura de prueba auditada",
  });
  await cmd("reverse", {
    id,
    effective_on: "2026-11-02",
    memo: "Reversión documentada de prueba",
  });
  assert(
    (
      await db.query(
        "select sum(debit_cents-credit_cents)::text n from journal_lines where account_id=$1",
        [a],
      )
    ).rows[0].n === "0",
    "Reversión conserva neto cero sin borrar el original",
  );
  await asUser(4, "aal2");
  assert(
    (await db.query("select * from journal_entries")).rows.length === 0,
    "Asientos aislados entre consorcios",
  );
  await rejects("post", p);
}
