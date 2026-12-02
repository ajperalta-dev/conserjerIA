export async function verifyOperations({ db, asUser, assert, uid, cid }) {
  await db.exec("reset role");
  await db.query(
    "insert into auth.users(id,email,email_confirmed_at) values($1,'operador-externo@demo.invalid',now())",
    [uid(7)],
  );
  const other = (
    await db.query("select organization_id from consortiums where id=$1", [
      uid(22),
    ])
  ).rows[0].organization_id;
  await db.query(
    "insert into organization_members(organization_id,user_id,role) values($1,$2,'ADMIN')",
    [other, uid(7)],
  );
  await db.query(
    "insert into consortium_members(organization_id,consortium_id,user_id,role) values($1,$2,$3,'ADMIN')",
    [other, uid(22), uid(7)],
  );
  const cmd = async (op, p = {}, c = cid) =>
    (await db.query("select operations_command($1,$2,$3) id", [c, op, p]))
      .rows[0].id;
  async function rejects(op, p, c = cid) {
    let fail = false;
    try {
      await cmd(op, p, c);
    } catch {
      fail = true;
    }
    assert(fail, "Operaciones rechaza " + op);
  }
  await asUser(1);
  await rejects("asset", {
    name: "Sin MFA",
    category: "BOMBA",
    location: "Prueba",
  });
  await asUser(1, "aal2");
  const asset = await cmd("asset", {
    name: "Bomba ficticia de prueba",
    category: "BOMBA",
    location: "Ubicación ficticia",
  });
  await asUser(2);
  await rejects("asset", {
    id: asset,
    name: "Alterado",
    category: "BOMBA",
    location: "Prueba",
  });
  const ticket = await cmd("ticket", {
    title: "Incidencia ficticia",
    description: "Reporte de prueba descartable",
    location: "Ubicación ficticia",
    category: "Agua",
    priority: "HIGH",
    asset_id: asset,
  });
  await cmd("comment", { id: ticket, body: "Comentario del reportante" });
  await rejects("transition", { id: ticket, state: "CLOSED" });
  await asUser(3);
  assert(
    (await db.query("select * from maintenance_tickets")).rows.length === 0,
    "Inquilino no ve incidencias de otro reportante",
  );
  await rejects("comment", { id: ticket, body: "Intento de acceso ajeno" });
  await asUser(7, "aal2");
  assert(
    (await db.query("select * from assets")).rows.length === 0,
    "Activos aislados entre consorcios",
  );
  await rejects("assign", { id: ticket, assignee_id: uid(4) });
  await asUser(1, "aal2");
  await rejects("assign", { id: ticket, assignee_id: uid(4) });
  await db.exec('reset role');
  await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'mantenimiento@demo.invalid',now())",[uid(8)]);
  const org=(await db.query('select organization_id from consortiums where id=$1',[cid])).rows[0].organization_id;
  await db.query("insert into organization_members(organization_id,user_id,role) values($1,$2,'MAINTENANCE')",[org,uid(8)]);
  await db.query("insert into consortium_members(organization_id,consortium_id,user_id,role) values($1,$2,$3,'MAINTENANCE')",[org,cid,uid(8)]);
  await asUser(8,'aal2');
  assert((await db.query('select id from maintenance_tickets')).rows.some(r=>r.id===ticket),'Mantenimiento consulta incidencias de su consorcio');
  await cmd('assign',{id:ticket,assignee_id:uid(8)});
  assert((await db.query('select assignee_id from maintenance_tickets where id=$1',[ticket])).rows[0].assignee_id===uid(8),'Mantenimiento con MFA puede asumir la incidencia');
  await asUser(1,'aal2');
  await cmd("assign", {
    id: ticket,
    assignee_id: uid(1),
    scheduled_on: "2030-01-01",
  });
  await cmd("transition", { id: ticket, state: "IN_PROGRESS" });
  await rejects("transition", { id: ticket, state: "CLOSED" });
  await rejects("transition", {
    id: ticket,
    state: "RESOLVED",
    resolution: "Corto",
  });
  await cmd("transition", {
    id: ticket,
    state: "RESOLVED",
    resolution: "Resolución ficticia documentada",
  });
  await asUser(3);
  await rejects("confirm", { id: ticket });
  await asUser(2);
  await cmd("confirm", { id: ticket });
  assert(
    Boolean(
      (
        await db.query(
          "select resident_confirmed_at from maintenance_tickets where id=$1",
          [ticket],
        )
      ).rows[0].resident_confirmed_at,
    ),
    "Reportante confirma resolución propia",
  );
  await asUser(1, "aal2");
  await cmd("transition", { id: ticket, state: "CLOSED" });
  assert((await db.query("select count(*)::int n from operation_events where resource_id=$1 and action='maintenance_tickets.UPDATE' and before_data->>'state'='RESOLVED' and after_data->>'state'='CLOSED'",[ticket])).rows[0].n===1,'Auditoría conserva estado anterior y nuevo del cierre');
  const plan = await cmd("plan", {
    asset_id: asset,
    title: "Revisión ficticia",
    interval_days: 30,
    procedure: "Procedimiento ficticio",
    checklist: ["Revisar", "Verificar"],
    assignee_id: uid(1),
    estimated_cents: "10001",
    next_due_on: "2020-01-01",
    reminder_days: 7,
  });
  await db.exec("reset role");
  await db.query("select private.operations_reminders()");
  await db.query("select private.operations_reminders()");
  const runs = (
    await db.query("select * from maintenance_runs where plan_id=$1", [plan])
  ).rows;
  assert(runs.length === 1, "Scheduler no duplica ejecuciones preventivas");
  assert(
    (
      await db.query(
        "select count(*)::int n from operation_notifications where dedupe_key=$1",
        ["plan:" + plan + ":2020-01-01"],
      )
    ).rows[0].n === 1,
    "Recordatorios automáticos idempotentes",
  );
  await asUser(1, "aal2");
  await rejects("complete_run", {
    id: runs[0].id,
    checks: [true, false],
    notes: "Informe de prueba",
  });
  await cmd("complete_run", {
    id: runs[0].id,
    checks: [true, true],
    notes: "Procedimiento completo verificado",
  });
  await rejects("complete_run", {
    id: runs[0].id,
    checks: [true, true],
    notes: "No debe duplicarse",
  });
  assert(
    (
      await db.query(
        "select next_due_on::text from maintenance_plans where id=$1",
        [plan],
      )
    ).rows[0].next_due_on > "2020-01-01",
    "Ejecución completa avanza próxima revisión",
  );
  await cmd("pause_plan", { id: plan });
  assert(
    (await db.query("select active from maintenance_plans where id=$1", [plan]))
      .rows[0].active === false,
    "Plan puede pausarse conservando historial",
  );
  await db.exec("reset role");
  const fid = uid(1600),
    path = cid + "/" + ticket + "/" + fid;
  await db.query(
    "insert into storage.objects(id,bucket_id,name) values($1,'operations',$2)",
    [fid, path],
  );
  await asUser(2);
  await cmd("file", {
    id: fid,
    ticket_id: ticket,
    path,
    phase: "BEFORE",
    name: "prueba.jpg",
    mime: "image/jpeg",
  });
  assert(
    (
      await db.query(
        "select * from storage.objects where bucket_id='operations'",
      )
    ).rows.length === 0,
    "Comprobante operativo exige acceso auditado antes de descargar",
  );
  await cmd("file_access", { id: fid });
  assert(
    (
      await db.query(
        "select * from storage.objects where bucket_id='operations'",
      )
    ).rows.length === 1,
    "Acceso autorizado emite ticket privado de lectura",
  );
  await asUser(3);
  await rejects("file_access", { id: fid });
  assert(
    (await db.query("select * from operation_files")).rows.length === 0,
    "Fotografías de incidencia permanecen privadas",
  );
  await asUser(1, "aal2");
  const reference = (
    await db.query(
      "select reference_id from suppliers where consortium_id=$1 limit 1",
      [cid],
    )
  ).rows[0];
  if (reference) {
    const work = (
      await db.query(
        "select id from work_orders where consortium_id=$1 limit 1",
        [cid],
      )
    ).rows[0];
    if (work) {
      const before = Number(
        (await db.query("select count(*) n from payable_movements")).rows[0].n,
      );
      await cmd("work_link", {
        id: work.id,
        ticket_id: ticket,
        materials: "Material ficticio",
        hours: "1.50",
      });
      assert(
        Number(
          (await db.query("select count(*) n from payable_movements")).rows[0]
            .n,
        ) === before,
        "Vincular orden no genera un nuevo movimiento financiero",
      );
    }
  }
}
