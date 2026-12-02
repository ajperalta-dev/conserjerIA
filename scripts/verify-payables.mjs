export async function verifyPayables({ db, asUser, assert, denied, uid, cid }) {
  const command = async (op, p = {}, scope = cid) =>
    (await db.query("select payable_command($1,$2,$3) id", [scope, op, p]))
      .rows[0].id;
  async function rejected(op, p, scope = cid) {
    let fail = false;
    try {
      await command(op, p, scope);
    } catch {
      fail = true;
    }
    assert(fail, "Cuentas por pagar rechaza " + op);
  }
  await asUser(1);
  await rejected("setup");
  await asUser(1, "aal2");
  await command("setup");
  await command("setup");
  assert(
    (
      await db.query(
        "select * from supplier_categories where consortium_id=$1",
        [cid],
      )
    ).rows.length === 15,
    "Catálogo estándar idempotente de quince categorías",
  );
  const category = (
    await db.query(
      "select id from supplier_categories where consortium_id=$1 limit 1",
      [cid],
    )
  ).rows[0].id;
  const supplier = await command("supplier", {
    name: "Proveedor ficticio descartable",
    category_id: category,
  });
  await command("supplier_state", { id: supplier, state: "APPROVED" });
  const bank = await command("bank", {
    supplier_id: supplier,
    holder: "Titular ficticio",
    cbu: "9990000100000000000017",
    evidence: "Verificación ficticia independiente",
  });
  await rejected("verify_bank", { id: bank });
  await db.exec("reset role");
  const org = (
    await db.query("select organization_id from consortiums where id=$1", [cid])
  ).rows[0].organization_id;
  await db.query(
    "insert into auth.users(id,email,email_confirmed_at) values($1,'contador@demo.invalid',now())",
    [uid(5)],
  );
  await db.query(
    "insert into organization_members(organization_id,user_id,role) values($1,$2,'ACCOUNTANT')",
    [org, uid(5)],
  );
  await db.query(
    "insert into consortium_members(organization_id,consortium_id,user_id,role) values($1,$2,$3,'ACCOUNTANT')",
    [org, cid, uid(5)],
  );
  await asUser(5, "aal2");
  await command("verify_bank", { id: bank });
  assert(
    (
      await db.query(
        "select verified_by from supplier_bank_versions where id=$1",
        [bank],
      )
    ).rows[0].verified_by === uid(5),
    "Otra persona autorizada verifica el cambio bancario",
  );
  await rejected("supplier_state", { id: supplier, state: "ARCHIVED" });
  await asUser(1, "aal2");
  const invoice = {
    supplier_id: supplier,
    category_id: category,
    invoice_number: "A-0001-00000001",
    concept: "Factura ficticia para pruebas",
    issued_on: "2026-11-01",
    due_on: "2026-11-10",
    period: "2026-11-01",
    net_cents: "19000000",
    tax_cents: "1000000",
  };
  const bill = await command("bill", invoice);
  await rejected("bill", { ...invoice, invoice_number: "a 0001 00000001" });
  await command("approve_bill", { bill_id: bill });
  await command("approve_bill", { bill_id: bill });
  assert(
    (await db.query("select state from supplier_bills where id=$1", [bill]))
      .rows[0].state === "PENDING",
    "Aprobar dos veces con la misma cuenta no satisface doble aprobación",
  );
  await rejected("external_payment", { bill_id: bill, request_key: uid(1200) });
  await asUser(5, "aal2");
  await command("approve_bill", { bill_id: bill });
  assert(
    (await db.query("select state from supplier_bills where id=$1", [bill]))
      .rows[0].state === "APPROVED",
    "Segunda aprobación habilita la obligación",
  );
  await asUser(1, "aal2");
  const payload = {
    bill_id: bill,
    rule: { method: "COEFFICIENT", weights: {}, excluded: [], reason: "" },
    responsibility: "Reglamento ficticio de prueba",
  };
  const expensesBefore = Number(
    (await db.query("select count(*) n from expenses")).rows[0].n,
  );
  await command("export_bill", payload);
  await rejected("export_bill", payload);
  assert(
    Number((await db.query("select count(*) n from expenses")).rows[0].n) ===
      expensesBefore + 1,
    "Factura aprobada se incorpora una sola vez a gastos",
  );
  const payment = await command("external_payment", {
    bill_id: bill,
    request_key: uid(1200),
  });
  assert(
    (await command("external_payment", {
      bill_id: bill,
      request_key: uid(1200),
    })) === payment,
    "Reintento de inicio conserva el mismo pago",
  );
  await rejected("confirm_external", {
    bill_id: bill,
    reference: "Sin archivo",
    amount_cents: "20000000",
    proof_version_id: uid(1201), attestation: "on",
  });
  await command("reject_payment", {
    bill_id: bill,
    reason: "Fallo ficticio del canal oficial",
  });
  await command("retry_payment", { bill_id: bill });
  await command("reject_payment", {
    bill_id: bill,
    reason: "Segundo fallo ficticio",
  });
  await command("retry_payment", { bill_id: bill });
  await command("reject_payment", {
    bill_id: bill,
    reason: "Tercer fallo ficticio",
  });
  await rejected("retry_payment", { bill_id: bill });
  await db.exec("reset role");
  const doc = uid(1202),
    version = uid(1203),
    ref = (
      await db.query("select reference_id from suppliers where id=$1", [
        supplier,
      ])
    ).rows[0].reference_id;
  await db.query(
    "insert into book_documents(id,consortium_id,title,category,reference_id) values($1,$2,'Comprobante ficticio','comprobantes',$3)",
    [doc, cid, ref],
  );
  await db.query(
    "insert into book_versions(id,consortium_id,document_id,path,file_name,mime,size_bytes) values($1,$2,$3,$4,'demo.pdf','application/pdf',20)",
    [version, cid, doc, cid + "/" + doc + "/" + version],
  );
  // Failed intents require manual investigation after the retry limit; confirm only from PROCESSING.
  await asUser(1, "aal2");
  const bill2 = await command("bill", {
    ...invoice,
    invoice_number: "A-0001-00000002",
    net_cents: "10000",
    tax_cents: "0",
  });
  await command("approve_bill", { bill_id: bill2 });
  await rejected("confirm_external", {
    bill_id: bill2,
    reference: "Sin intento",
    amount_cents: "10000",
    proof_version_id: version, attestation: "on",
  });
  await command("external_payment", { bill_id: bill2, request_key: uid(1204) });
  await rejected("confirm_external", {
    bill_id: bill2,
    reference: "Monto adulterado",
    amount_cents: "9999",
    proof_version_id: version, attestation: "on",
  });
  await command("confirm_external", {
    bill_id: bill2,
    reference: "DEMO-EXTERNO-UNICO",
    amount_cents: "10000",
    proof_version_id: version, attestation: "on",
  });
  await rejected("confirm_external", {
    bill_id: bill2,
    reference: "DEMO-EXTERNO-UNICO",
    amount_cents: "10000",
    proof_version_id: version, attestation: "on",
  });
  assert(
    (await db.query("select state from supplier_bills where id=$1", [bill2]))
      .rows[0].state === "PAID",
    "Solo el comprobante aprobado confirma pago externo",
  );
  assert(
    (
      await db.query(
        "select count(*)::int n from payable_movements where bill_id=$1 and kind='PAYMENT'",
        [bill2],
      )
    ).rows[0].n === 1,
    "Confirmación duplicada no genera un segundo pago",
  );
  assert(
    Number((await db.query("select count(*) n from expenses")).rows[0].n) ===
      expensesBefore + 1,
    "Registrar el pago no vuelve a contabilizar el gasto",
  );
  await rejected("cancel_bill", { bill_id: bill2 });
  await command("threshold", { threshold_cents: "30000000" });
  await rejected("verify_threshold");
  await asUser(5, "aal2");
  await command("verify_threshold");
  assert(
    (
      await db.query(
        "select threshold_cents from payable_settings where consortium_id=$1",
        [cid],
      )
    ).rows[0].threshold_cents === 30000000,
    "Cambiar límite requiere aprobación independiente",
  );
  await asUser(3);
  assert(
    (await db.query("select * from supplier_bills")).rows.length === 0,
    "Residente no accede a facturas ni cuentas de proveedores",
  );
  await denied("update supplier_payments set state='PAID'");
  await asUser(4, "aal2");
  assert(
    (await db.query("select * from suppliers")).rows.length === 0,
    "Aislamiento de proveedores entre consorcios",
  );
  await rejected("approve_bill", { bill_id: bill }, cid);
  await asUser(1, "aal2");
  const request = await command("request", {
    title: "Cotización ficticia",
    details: "Alcance ficticio de limpieza",
    due_on: "2030-01-01",
  });
  await command("quote", {
    request_id: request,
    supplier_id: supplier,
    amount_cents: "10000",
    valid_until: "2030-01-01",
  });
  await rejected("quote", {
    request_id: request,
    supplier_id: supplier,
    amount_cents: "9999",
    valid_until: "2030-01-01",
  });
  const work = await command("work", {
    supplier_id: supplier,
    title: "Trabajo ficticio",
    due_on: "2030-01-01",
  });
  await rejected("work_state", {
    id: work,
    state: "COMPLETED",
    completion_notes: "Sin aprobar",
  });
  await command("work_state", { id: work, state: "APPROVED" });
  await command("work_state", {
    id: work,
    state: "COMPLETED",
    completion_notes: "Cierre ficticio",
  });
  await command("review", {
    supplier_id: supplier,
    work_order_id: work,
    score: 5,
    comments: "Evaluación ficticia",
  });
  assert(
    (await db.query("select * from supplier_reviews")).rows.length === 1,
    "Trabajo aprobado conserva cierre y evaluación",
  );
}

