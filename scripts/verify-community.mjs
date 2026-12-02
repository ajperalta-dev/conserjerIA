export async function verifyCommunity({ db, asUser, assert, uid, cid }) {
  const cmd = async (op, p = {}, scope = cid) =>
    (await db.query("select community_command($1,$2,$3) id", [scope, op, p]))
      .rows[0].id;
  async function reject(op, p, scope = cid) {
    let bad = false;
    try {
      await cmd(op, p, scope);
    } catch {
      bad = true;
    }
    assert(bad, "Comunidad rechaza " + op);
  }
  await asUser(2);
  await reject("announcement", { title: "No autorizado" });
  await cmd("preferences", {
    internal: true,
    email: false,
    push: false,
    whatsapp: false,
    consent_text: "Consentimiento ficticio de prueba",
  });
  await asUser(1, "aal2");
  await reject('announcement',{title:'Individual incompleto',body:'No se debe convertir en envío masivo',kind:'INDIVIDUAL',roles:[],channels:['INTERNAL'],publish_at:'2020-01-01T12:00:00Z'});
  const post = await cmd("announcement", {
    title: "Aviso ficticio individual",
    body: "Mensaje privado de prueba",
    kind: "INDIVIDUAL",
    recipient_id: uid(2),
    roles: [],
    channels: ["INTERNAL", "EMAIL"],
    publish_at: "2020-01-01T12:00:00Z",
  });
  assert(
    (await db.query("select state from announcements where id=$1", [post]))
      .rows[0].state === "PUBLISHED",
    "Aviso vencido se publica internamente",
  );
  assert(
    (
      await db.query(
        "select state from community_deliveries where announcement_id=$1 and channel='EMAIL'",
        [post],
      )
    ).rows[0].state === "SKIPPED",
    "Sin consentimiento de email no se envía correo",
  );
  await asUser(3);
  assert(
    (await db.query("select * from announcements where id=$1", [post])).rows
      .length === 0,
    "Segmentación individual no revela avisos a otro residente",
  );
  await reject("read", { id: post });
  await asUser(2);
  await cmd("read", { id: post });
  await cmd("read", { id: post });
  assert(
    Boolean(
      (
        await db.query(
          "select read_at from announcement_receipts where announcement_id=$1",
          [post],
        )
      ).rows[0].read_at,
    ),
    "Confirmación de lectura propia es idempotente",
  );
  await asUser(1, "aal2");
  const scheduled = await cmd("announcement", {
    title: "Aviso futuro",
    body: "No debe publicarse todavía",
    kind: "GENERAL",
    roles: [],
    channels: ["INTERNAL"],
    publish_at: "2090-01-01T12:00:00Z",
  });
  await asUser(2);
  assert(
    (await db.query("select * from announcements where id=$1", [scheduled]))
      .rows.length === 0,
    "Mensaje programado no se filtra antes de publicarse",
  );
  await asUser(1, "aal2");
  await cmd("cancel_announcement", { id: scheduled });
  const unit = (
    await db.query(
      "select o.unit_id from unit_ownerships o join residents r on r.id=o.resident_id where r.user_id=$1 and o.consortium_id=$2 limit 1",
      [uid(2), cid],
    )
  ).rows[0].unit_id;
  const assembly = await cmd("assembly", {
    title: "Asamblea ficticia",
    kind: "ORDINARY",
    starts_at: "2026-12-01T12:00:00Z",
    location: "Prueba",
    agenda: "Punto de prueba",
    rules_basis: "Reglamento ficticio utilizado solo en pruebas",
    quorum_percent: "50",
    majority_percent: "50",
    majority_basis: "TOTAL",
    strict_majority: true,
    roles: ["OWNER"],
  });
  await reject("open_assembly", { assembly_id: assembly });
  const elector = await cmd("elector", {
    assembly_id: assembly,
    unit_id: unit,
    owner_id: uid(2),
    voter_id: uid(2),
    weight: "100",
    evidence: "Coeficiente de VOTO ficticio explícito, diferente de expensas",
  });
  await cmd("open_assembly", { assembly_id: assembly });
  await reject("elector", {
    assembly_id: assembly,
    unit_id: unit,
    owner_id: uid(2),
    voter_id: uid(2),
    weight: "100",
    evidence: "No se puede modificar el padrón abierto",
  });
  await reject("open_ballot", {
    assembly_id: assembly,
    question: "Sin quórum",
  });
  await cmd("attendance", {
    assembly_id: assembly,
    elector_id: elector,
    present: true,
  });
  const ballot = await cmd("open_ballot", {
    assembly_id: assembly,
    question: "Decisión ficticia",
  });
  await reject("attendance", {
    assembly_id: assembly,
    elector_id: elector,
    present: false,
  });
  await asUser(3);
  await reject("vote", { ballot_id: ballot, unit_id: unit, choice: "YES" });
  await asUser(2);
  await cmd("vote", { ballot_id: ballot, unit_id: unit, choice: "YES" });
  await reject("vote", { ballot_id: ballot, unit_id: unit, choice: "NO" });
  await asUser(1, "aal2");
  await cmd("close_ballot", { id: ballot });
  assert(
    (
      await db.query("select result from assembly_ballots where id=$1", [
        ballot,
      ])
    ).rows[0].result.passed === true,
    "Resultado ponderado se conserva al cerrar sin usar coeficientes de expensas",
  );
  await cmd("close_assembly", { assembly_id: assembly });
  await asUser(2);
  await reject("vote", { ballot_id: ballot, unit_id: unit, choice: "NO" });
  await asUser(1, "aal2");
  const area = await cmd("area", {
    name: "SUM ficticio",
    category: "SUM",
    description: "Solo prueba descartable",
    capacity: 10,
    open_hour: 8,
    close_hour: 22,
    max_minutes: 120,
    weekdays: [1, 2, 3, 4, 5, 6, 7],
    rules: "Reglamento ficticio",
    restrictions: "Sin datos personales reales",
    price_cents: "10000",
    deposit_cents: "5000",
    cancellation_hours: 24,
    approval_required: true,
  });
  const reservation = {
    area_id: area,
    area_version: (
      await db.query("select version from common_areas where id=$1", [area])
    ).rows[0].version,
    unit_id: unit,
    starts_at: "2030-01-02T15:00:00Z",
    ends_at: "2030-01-02T16:00:00Z",
    people: 5,
    request_key: uid(1700),
    accept_rules: "on",
  };
  await asUser(2);
  const booking = await cmd("reserve", reservation);
  assert(
    (await cmd("reserve", reservation)) === booking,
    "Referencia de reserva impide duplicar solicitudes",
  );
  await reject("reserve", { ...reservation, request_key: uid(1701) });
  await reject("reserve", {
    ...reservation,
    starts_at: "2030-01-02T15:30:00Z",
    ends_at: "2030-01-02T16:30:00Z",
    request_key: uid(1702),
  });
  await reject("reserve", {
    ...reservation,
    starts_at: "2030-01-03T15:00:00Z",
    ends_at: "2030-01-03T18:30:00Z",
    request_key: uid(1703),
  });
  await asUser(3);
  assert(
    (await db.query("select * from reservations")).rows.length === 0,
    "Reservas de otros residentes ocultan unidad y cargos privados",
  );
  assert(
    (
      await db.query("select * from community_availability($1)", [cid])
    ).rows.some((r) => r.id === booking),
    "Disponibilidad compartida no expone datos de pagador",
  );
  await reject("cancel_reservation", {
    id: booking,
    reason: "No es mi reserva",
  });
  await asUser(1, "aal2");
  const before = Number(
    (await db.query("select count(*) n from account_entries")).rows[0].n,
  );
  await cmd("approve_reservation", { id: booking });
  await cmd("approve_reservation", { id: booking });
  assert(
    Number(
      (await db.query("select count(*) n from account_entries")).rows[0].n,
    ) ===
      before + 2,
    "Aprobación genera uso y depósito exactamente una vez",
  );
  await asUser(2);
  await cmd("cancel_reservation", {
    id: booking,
    reason: "Cancelación de prueba con anticipación",
  });
  await cmd("cancel_reservation", {
    id: booking,
    reason: "Reintento de cancelación",
  });
  const moves = (
    await db.query(
      "select sum(case when kind='DEBIT' then amount_cents else -amount_cents end)::text n from account_entries where id in(select fee_entry_id from reservations where id=$1 union all select deposit_entry_id from reservations where id=$1) or (reason like 'Cancelación%' and unit_id=$2)",
      [booking, unit],
    )
  ).rows[0].n;
  assert(
    moves === "0",
    "Cancelación restaura saldo por créditos sin duplicar deuda",
  );
  const another = await cmd("reserve", {
    ...reservation,
    request_key: uid(1704),
  });
  assert(another !== booking, "Cancelar libera disponibilidad transaccional");
  await asUser(1, "aal2");
  await cmd("area", {
    id: area,
    name: "SUM ficticio",
    category: "SUM",
    description: "Configuración futura modificada",
    capacity: 10,
    open_hour: 8,
    close_hour: 24,
    max_minutes: 120,
    weekdays: [1, 2, 3, 4, 5, 6, 7],
    rules: "Reglamento nuevo documentado",
    restrictions: "Solo prueba",
    price_cents: "20000",
    deposit_cents: "5000",
    cancellation_hours: 24,
    approval_required: true,
  });
  assert(
    (
      await db.query("select price_cents from reservations where id=$1", [
        another,
      ])
    ).rows[0].price_cents === 10000,
    "Cambiar precio no modifica reservas anteriores",
  );
  await asUser(2);
  await reject("reserve", {
    ...reservation,
    request_key: uid(1711),
    starts_at: "2030-01-03T01:00:00Z",
    ends_at: "2030-01-03T03:00:00Z",
  });
  const version = (
    await db.query("select version from common_areas where id=$1", [area])
  ).rows[0].version;
  const midnight = await cmd("reserve", {
    ...reservation,
    area_version: version,
    request_key: uid(1712),
    starts_at: "2030-01-03T01:00:00Z",
    ends_at: "2030-01-03T03:00:00Z",
  });
  assert(
    Boolean(midnight),
    "Reserva puede finalizar a medianoche si el espacio cierra a las 24",
  );
  await asUser(7, "aal2");
  assert(
    (await db.query("select * from common_areas")).rows.length === 0,
    "Comunidad mantiene aislamiento entre consorcios",
  );
  await reject("approve_reservation", { id: another });
  await db.exec("reset role");
  await db.query("select private.community_tick($1)", [cid]);
  await db.query("select private.community_tick($1)", [cid]);
  assert(
    (
      await db.query(
        "select count(*)::int n from announcement_receipts where announcement_id=$1",
        [post],
      )
    ).rows[0].n === 1,
    "Scheduler no duplica destinatarios ni confirmaciones",
  );
  await asUser(2);
  let forbidden = false;
  try {
    await db.query("select claim_community_deliveries($1)", [cid]);
  } catch {
    forbidden = true;
  }
  assert(forbidden, "Usuarios no pueden reclamar cola de otros destinatarios");
  await cmd("preferences", {
    internal: false,
    email: true,
    push: false,
    whatsapp: false,
    consent_text: "Consentimiento ficticio solo email",
  });
  await asUser(1, "aal2");
  const external = await cmd("announcement", {
    title: "Cola externa de prueba, no enviar",
    body: "Solo verificación SQL descartable",
    kind: "INDIVIDUAL",
    recipient_id: uid(2),
    roles: [],
    channels: ["INTERNAL", "EMAIL"],
    publish_at: "2020-01-01T12:00:00Z",
  });
  assert(
    (
      await db.query(
        "select notify from announcement_receipts where announcement_id=$1",
        [external],
      )
    ).rows[0].notify === false,
    "Preferencia interna desactivada no genera alerta",
  );
  await db.exec("reset role; set role service_role");
  const jobs = (
    await db.query("select * from claim_community_deliveries($1)", [cid])
  ).rows;
  assert(
    jobs.some(
      (j) => j.announcement_id === external && j.state === "PROCESSING",
    ),
    "Worker reclama cola con consentimiento sin simular entrega",
  );
  assert(
    (await db.query("select * from claim_community_deliveries($1)", [cid])).rows
      .length === 0,
    "Dos workers no reclaman simultáneamente la misma entrega",
  );
  await db.query(
    "update community_deliveries set updated_at=now()-interval '10 minutes' where announcement_id=$1 and channel='EMAIL'",
    [external],
  );
  await db.query("select * from claim_community_deliveries($1)", [cid]);
  assert(
    (
      await db.query(
        "select state from community_deliveries where announcement_id=$1 and channel='EMAIL'",
        [external],
      )
    ).rows[0].state === "UNKNOWN",
    "Worker interrumpido queda en revisión y no reenvía a ciegas",
  );
  await asUser(1, "aal2");
  const file = uid(1710),
    path = cid + "/" + file;
  await db.exec("reset role");
  await db.query(
    "insert into storage.objects(id,bucket_id,name) values($1,'community',$2)",
    [file, path],
  );
  await asUser(1, "aal2");
  await cmd("file", {
    id: file,
    announcement_id: post,
    name: "Adjunto ficticio.pdf",
    path,
    mime: "application/pdf",
  });
  await asUser(3);
  assert(
    (await db.query("select * from community_files")).rows.length === 0,
    "Adjuntos respetan segmentación individual",
  );
  await reject("file_access", { id: file });
  await asUser(2);
  assert(
    (
      await db.query(
        "select * from storage.objects where bucket_id='community'",
      )
    ).rows.length === 0,
    "Storage comunitario requiere auditoría previa",
  );
  await cmd("file_access", { id: file });
  assert(
    (
      await db.query(
        "select * from storage.objects where bucket_id='community'",
      )
    ).rows.length === 1,
    "Lectura autorizada habilita ticket privado temporal",
  );
  await db.exec("reset role");
  const powerDoc = uid(1720),
    powerVersion = uid(1721);
  await db.query(
    "insert into book_documents(id,consortium_id,title,category) values($1,$2,'Poder ficticio descartable','actas')",
    [powerDoc, cid],
  );
  await db.query(
    "insert into book_versions(id,consortium_id,document_id,path,file_name,mime,size_bytes) values($1,$2,$3,$4,'poder.pdf','application/pdf',20)",
    [powerVersion, cid, powerDoc, cid + "/" + powerDoc + "/" + powerVersion],
  );
  await asUser(1, "aal2");
  const delegated = await cmd("assembly", {
    title: "Representación ficticia",
    kind: "EXTRAORDINARY",
    starts_at: "2026-12-01T12:00:00Z",
    location: "Prueba",
    agenda: "Delegación",
    rules_basis: "Reglamento ficticio con representación verificada",
    quorum_percent: "50",
    majority_percent: "50",
    majority_basis: "TOTAL",
    strict_majority: true,
    roles: ["OWNER"],
  });
  await reject("elector", {
    assembly_id: delegated,
    unit_id: unit,
    owner_id: uid(2),
    voter_id: uid(3),
    weight: "100",
    evidence: "Sin poder debe rechazarse",
  });
  await reject('elector',{assembly_id:delegated,unit_id:unit,owner_id:uid(2),voter_id:uid(3),weight:'99.1234567',evidence:'No redondear coeficientes silenciosamente',power_document_id:powerDoc});
  const proxy = await cmd("elector", {
    assembly_id: delegated,
    unit_id: unit,
    owner_id: uid(2),
    voter_id: uid(3),
    weight: "100",
    evidence: "Poder ficticio revisado por administración",
    power_document_id: powerDoc,
  });
  assert(
    (
      await db.query(
        "select power_version_id from assembly_electors where id=$1",
        [proxy],
      )
    ).rows[0].power_version_id === powerVersion,
    "Representación congela la versión exacta del poder",
  );
  await cmd("open_assembly", { assembly_id: delegated });
  await cmd("attendance", {
    assembly_id: delegated,
    elector_id: proxy,
    present: true,
  });
  const proxyBallot = await cmd("open_ballot", {
    assembly_id: delegated,
    question: "Voto delegado",
  });
  await asUser(2);
  await reject("vote", {
    ballot_id: proxyBallot,
    unit_id: unit,
    choice: "YES",
  });
  await asUser(3);
  await cmd("vote", { ballot_id: proxyBallot, unit_id: unit, choice: "NO" });
  assert(
    (await db.query("select * from votes where ballot_id=$1", [proxyBallot]))
      .rows.length === 1,
    "Representante acreditado puede votar sin duplicar el voto del titular",
  );
}
