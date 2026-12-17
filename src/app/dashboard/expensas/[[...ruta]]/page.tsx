import Link from "next/link";
import { notFound } from "next/navigation";
import { propertyWorkspace } from "@/modules/properties/repository";
import { requirePlanFeature } from "@/modules/saas/access";
import { OperationForm, Disclosure } from "@/modules/properties/forms";
import { financeAction } from "@/modules/finance/actions";
import {
  ItemEditor,
  type FinanceItem,
  type Unit,
} from "@/modules/finance/editor";
import {
  money,
  transitions,
  installment,
  installmentDate,
} from "@/modules/finance/engine";
import { snapshot, type SnapshotUnit } from "@/modules/finance/snapshot";
import { z } from "zod";
const root = "/dashboard/expensas";
function ExportLinks({ id, unit }: { id: string; unit?: string }) {
  return (
    <div className="property-actions">
      {["pdf", "xlsx", "csv"].map((format) => (
        <a
          key={format}
          className="outline"
          href={
            root +
            "/exportar/" +
            id +
            "?formato=" +
            format +
            (unit ? "&unidad=" + unit : "")
          }
        >
          Descargar {format.toUpperCase()}
        </a>
      ))}
    </div>
  );
}
function Distribution({
  rows,
  previous,
}: {
  rows: SnapshotUnit[];
  previous?: SnapshotUnit[];
}) {
  return (
    <div className="property-table">
      <table>
        <thead>
          <tr>
            <th>Unidad</th>
            <th>Coeficiente</th>
            <th>Nueva expensa</th>
            <th>Saldo previo al cálculo</th>
            <th>Total a pagar</th>
            <th>Período anterior</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                {row.registry} · {row.name}
              </td>
              <td>{row.coefficient ?? "—"} %</td>
              <td>{money(row.amount_cents)}</td>
              <td>{money(row.prior_cents)}</td>
              <td>
                {money(BigInt(row.prior_cents) + BigInt(row.amount_cents))}
              </td>
              <td>
                {previous?.find((p) => p.id === row.id)
                  ? money(previous.find((p) => p.id === row.id)!.amount_cents)
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default async function FinancePage({
  params,
  searchParams,
}: {
  params: Promise<{ ruta?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requirePlanFeature("expenses.manage");
  const { ruta = [] } = await params;
  const filters = await searchParams;
  if (ruta.length > 2) notFound();
  const ws = await propertyWorkspace();
  const { client, scope, isAdmin } = ws;
  const cid = scope.consortium_id;
  const staff = ["ADMIN", "ACCOUNTANT"].includes(scope.role);
  const [unitsRows, coefficients, groups, accounts, charges, plans] =
    await Promise.all([
      ws.read("units"),
      ws.read("unit_coefficients"),
      ws.read("billing_groups"),
      ws.read("account_entries"),
      ws.read("unit_charges"),
      ws.read("payment_plans"),
    ]);
  const today = new Date().toISOString().slice(0, 10);
  const effective = coefficients
    .filter((row) => String(row.effective_from) <= (filters.fecha ?? today))
    .sort((a, b) =>
      String(b.effective_from).localeCompare(String(a.effective_from)),
    );
  const units: Unit[] = unitsRows
    .filter((row) => ruta[0] === "cuentas" || !staff || !row.archived_at)
    .map((row) => ({
      id: String(row.id),
      name: String(row.name),
      registry: String(row.registry_code),
      group_id: String(row.billing_group_id ?? row.id),
      group_name: String(
        groups.find((g) => g.id === row.billing_group_id)?.name ?? row.name,
      ),
      coefficient:
        effective.find((c) => c.unit_id === row.id)?.expenses == null
          ? null
          : String(effective.find((c) => c.unit_id === row.id)!.expenses),
      area: row.total_area == null ? null : String(row.total_area),
    }));
  if (!staff || ruta[0] === "cuentas") {
    const chosen = units.filter(
      (unit) => !filters.unidad || unit.id === filters.unidad,
    );
    return (
      <>
        <h1>{staff ? "Cuentas corrientes" : "Mis expensas"}</h1>
        <p className="muted">
          Cada obligación pertenece a una unidad. Los responsables se conservan
          por período.
        </p>
        {staff && <Link href={root}>‹ Expensas y presupuestos</Link>}
        <Link className="outline" href="/dashboard/cobranzas">Pagar o cargar comprobante</Link>
        <form className="property-form" method="get">
          <label>
            Unidad
            <select name="unidad" defaultValue={filters.unidad ?? ""}>
              <option value="">Todas las autorizadas</option>
              {units.map((u) => (
                <option value={u.id} key={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <button className="outline">Filtrar</button>
        </form>
        {chosen.map((unit) => {
          const moves = accounts
            .filter((row) => row.unit_id === unit.id)
            .sort((a, b) =>
              String(a.created_at).localeCompare(String(b.created_at)),
            );
          const balance = moves.reduce(
            (sum, row) =>
              sum +
              (row.kind === "DEBIT"
                ? BigInt(String(row.amount_cents))
                : -BigInt(String(row.amount_cents))),
            0n,
          );
          return (
            <section className="property-section" key={unit.id}>
              <h2>{unit.name}</h2>
              <p>
                Saldo {money(balance)} {balance < 0n ? "a favor" : ""}
              </p>
              <div className="property-table">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Movimiento</th>
                      <th>Importe</th>
                      <th>Vencimiento</th>
                      <th>Fundamento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {moves.map((move) => (
                      <tr key={move.id}>
                        <td>{move.effective_on}</td>
                        <td>
                          {
                            {
                              DEBIT: "Débito",
                              CREDIT: "Crédito",
                              PAYMENT: "Pago registrado",
                            }[String(move.kind)]
                          }
                        </td>
                        <td>{money(String(move.amount_cents))}</td>
                        <td>{move.due_on ?? "—"}</td>
                        <td>{move.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!moves.length && <p>Sin movimientos registrados.</p>}
              <h3>Liquidaciones publicadas</h3>
              {charges
                .filter((row) => row.unit_id === unit.id)
                .map((charge) => (
                  <div key={charge.id}>
                    <p>
                      Vencimiento {charge.due_on} ·{" "}
                      {money(String(charge.amount_cents))}
                    </p>
                    <ExportLinks
                      id={String(charge.settlement_id)}
                      unit={unit.id}
                    />
                  </div>
                ))}
              {plans
                .filter((p) => p.unit_id === unit.id)
                .map((plan) => (
                  <Disclosure key={plan.id} title={String(plan.name)}>
                    <p>
                      Plan informativo sobre deuda existente. Las cuotas no
                      agregan un nuevo débito.
                    </p>
                    <ol>
                      {Array.from(
                        { length: Number(plan.installments) },
                        (_, i) => (
                          <li key={i}>
                            Cuota {i + 1} ·{" "}
                            {money(
                              installment(
                                BigInt(String(plan.amount_cents)),
                                Number(plan.installments),
                                i,
                              ),
                            )}{" "}
                            · fecha {installmentDate(String(plan.first_due), i)}
                          </li>
                        ),
                      )}
                    </ol>
                  </Disclosure>
                ))}
              {isAdmin && (
                <>
                  <Disclosure title="Registrar débito, crédito o pago parcial">
                    <OperationForm
                      action={financeAction}
                      hidden={{
                        operation: "entry",
                        unit_id: unit.id,
                        request_key: crypto.randomUUID(),
                      }}
                    >
                      <label>
                        Tipo
                        <select name="kind">
                          <option value="PAYMENT">
                            Pago manual confirmado
                          </option>
                          <option value="DEBIT">Débito / ajuste</option>
                          <option value="CREDIT">
                            Crédito / descuento / nota de crédito
                          </option>
                        </select>
                      </label>
                      <label>
                        Importe ARS
                        <input name="amount" required />
                      </label>
                      <label>
                        Fecha
                        <input
                          name="effective_on"
                          type="date"
                          defaultValue={today}
                          required
                        />
                      </label>
                      <label>
                        Vencimiento del débito
                        <input name="due_on" type="date" />
                      </label>
                      <label>
                        Fundamento o comprobante
                        <textarea name="reason" required maxLength={2000} />
                      </label>
                    </OperationForm>
                  </Disclosure>
                  <Disclosure title="Calcular interés simple por mora">
                    <OperationForm
                      action={financeAction}
                      hidden={{
                        operation: "interest",
                        unit_id: unit.id,
                        request_key: crypto.randomUUID(),
                      }}
                    >
                      <p>
                        Capital vencido diario, sin capitalización. Se descuenta
                        todo crédito registrado. El intervalo termina antes de
                        Hasta.
                      </p>
                      <label>
                        Tasa mensual en puntos básicos (100 = 1 %)
                        <input
                          name="rate_bps"
                          type="number"
                          min={1}
                          max={10000}
                          required
                        />
                      </label>
                      <label>
                        Desde
                        <input name="interest_from" type="date" required />
                      </label>
                      <label>
                        Hasta
                        <input
                          name="interest_to"
                          type="date"
                          max={today}
                          required
                        />
                      </label>
                      <label>
                        Fundamento contractual o reglamentario
                        <textarea name="reason" required />
                      </label>
                    </OperationForm>
                  </Disclosure>
                  <Disclosure title="Crear plan de pago">
                    <OperationForm
                      action={financeAction}
                      hidden={{ operation: "plan", unit_id: unit.id }}
                    >
                      <label>
                        Nombre
                        <input name="name" required />
                      </label>
                      <label>
                        Capital ARS
                        <input name="amount" required />
                      </label>
                      <label>
                        Cuotas
                        <input
                          name="installments"
                          type="number"
                          min={1}
                          max={120}
                          required
                        />
                      </label>
                      <label>
                        Primer vencimiento
                        <input name="first_due" type="date" required />
                      </label>
                      <label>
                        Fundamento
                        <textarea name="reason" required />
                      </label>
                    </OperationForm>
                  </Disclosure>
                </>
              )}
            </section>
          );
        })}
      </>
    );
  }
  const [
    budgets,
    items,
    categories,
    expenses,
    settlements,
    references,
    documents,
  ] = await Promise.all([
    client
      .from("budgets")
      .select("*")
      .eq("consortium_id", cid)
      .order("created_at", { ascending: false }),
    client.from("budget_items").select("*").eq("consortium_id", cid),
    client
      .from("expense_categories")
      .select("id,name")
      .eq("consortium_id", cid),
    client
      .from("expenses")
      .select("*")
      .eq("consortium_id", cid)
      .order("expense_date", { ascending: false }),
    client
      .from("settlements")
      .select("*")
      .eq("consortium_id", cid)
      .order("period", { ascending: false }),
    client
      .from("book_references")
      .select("id,name")
      .eq("consortium_id", cid)
      .eq("kind", "proveedor"),
    client.from("book_documents").select("id,title").eq("consortium_id", cid),
  ]);
  if (
    [
      budgets,
      items,
      categories,
      expenses,
      settlements,
      references,
      documents,
    ].some((r) => r.error)
  )
    throw Error("No se pudo consultar el módulo financiero.");
  const options = {
    categories: categories.data ?? [],
    units,
    suppliers: references.data ?? [],
    documents: documents.data?.map((d) => ({ id: d.id, name: d.title })) ?? [],
  };
  const id = ruta[1];
  if (id && !z.uuid().safeParse(id).success) notFound();
  if (ruta[0] === "presupuesto" && id) {
    const budget = budgets.data?.find((b) => b.id === id);
    if (!budget) notFound();
    const rows =
      items.data
        ?.filter((item) => item.budget_id === id)
        .map((item) => ({
          ...item,
          amount_cents: String(item.amount_cents),
          rule: item.rule as FinanceItem["rule"],
        })) ?? [];
    return (
      <>
        <Link href={root}>‹ Expensas y presupuestos</Link>
        <h1>{budget.name}</h1>
        <p>
          DRAFT · {budget.starts_on} · {budget.months} meses ·{" "}
          {
            {
              UNCONFIRMED: "Periodicidad sin confirmar",
              MONTHLY: "Importes mensuales repetidos durante la vigencia",
              PERIOD_TOTAL:
                "Importes totales del período, divididos en cuotas mensuales",
            }[budget.basis]
          }
        </p>
        {isAdmin && (
          <>
            <BudgetForm
              id={id}
              name={budget.name}
              start={budget.starts_on}
              months={budget.months}
              basis={budget.basis}
            />
            <OperationForm
              action={financeAction}
              hidden={{ operation: "duplicate", id }}
              submit="Duplicar presupuesto"
              outline
            />
            <ItemEditor
              id={id}
              initial={rows as FinanceItem[]}
              {...options}
              basis={budget.basis as "UNCONFIRMED" | "MONTHLY" | "PERIOD_TOTAL"}
              months={budget.months}
              start={budget.starts_on}
            />
          </>
        )}
      </>
    );
  }
  if (ruta[0] === "liquidacion" && id) {
    const settlement = settlements.data?.find((s) => s.id === id);
    if (!settlement) notFound();
    const data = snapshot(settlement.snapshot);
    const previous = snapshot(
      settlements.data?.find(
        (s) =>
          s.period < settlement.period &&
          ["PUBLISHED", "CLOSED"].includes(s.state),
      )?.snapshot,
    );
    return (
      <>
        <Link href={root}>‹ Expensas y presupuestos</Link>
        <h1>Expensas {settlement.period.slice(0, 7)}</h1>
        <p>
          {settlement.state} · Vence {settlement.due_on}
        </p>
        {isAdmin && (
          <div className="property-actions">
            {settlement.state === "DRAFT" && (
              <OperationForm
                action={financeAction}
                hidden={{ operation: "calculate", id }}
                submit="Calcular distribución"
              />
            )}
            {(
              transitions[settlement.state as keyof typeof transitions] ?? []
            ).map((state) => (
              <OperationForm
                key={state}
                action={financeAction}
                hidden={{ operation: "transition", id, state }}
                submit={
                  {
                    DRAFT: "Volver a borrador",
                    PENDING_APPROVAL: "Enviar a aprobación",
                    APPROVED: "Aprobar",
                    PUBLISHED: "Publicar y generar obligaciones",
                    CLOSED: "Cerrar",
                    CANCELLED: "Cancelar",
                  }[state]
                }
                outline
              >
                <label className="property-confirm">
                  <input type="checkbox" required /> Confirmo la transición a{" "}
                  {state}
                </label>
              </OperationForm>
            ))}
          </div>
        )}
        {data ? (
          <>
            <p>
              Total distribuido {money(data.total_cents)} · Calculado{" "}
              {data.calculated_at}
            </p>
            <Distribution rows={data.units} previous={previous?.units} />
            <ExportLinks id={id} />
            {data.units.map((unit) => (
              <Disclosure
                key={unit.id}
                title={unit.name + " · detalle por concepto"}
              >
                <table>
                  <tbody>
                    {unit.lines.flatMap((line, i) =>
                      line.concepts.map((concept, j) => (
                        <tr key={i + "-" + j}>
                          <td>{concept.concept}</td>
                          <td>{money(line.amount_cents)}</td>
                          <td>{line.rule.method}</td>
                          <td>{concept.responsibility}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
                <ExportLinks id={id} unit={unit.id} />
              </Disclosure>
            ))}
          </>
        ) : (
          <p>El borrador todavía no fue calculado.</p>
        )}
        <p className="muted">
          La publicación crea avisos privados en el portal. El envío externo por
          email o WhatsApp se integrará con Comunicaciones.
        </p>
      </>
    );
  }
  if (ruta.length) notFound();
  return (
    <>
      <h1>Expensas y presupuestos</h1>
      <div className="property-actions">
        <Link className="outline" href={root + "/cuentas"}>
          Cuenta corriente por unidad
        </Link>
      </div>
      {isAdmin && (
        <>
          <Disclosure title="Nueva categoría">
            <OperationForm
              action={financeAction}
              hidden={{ operation: "category" }}
            >
              <label>
                Nombre
                <input name="name" required maxLength={120} />
              </label>
            </OperationForm>
          </Disclosure>
          <Disclosure title="Nuevo presupuesto">
            <BudgetForm />
          </Disclosure>
          <Disclosure title="Cargar gastos del período">
            <ItemEditor expense initial={[]} {...options} />
          </Disclosure>
          <Disclosure title="Crear liquidación">
            <OperationForm
              action={financeAction}
              hidden={{ operation: "settlement" }}
            >
              <label>
                Presupuesto
                <select name="budget_id">
                  <option value="">Usar gastos cargados del período</option>
                  {budgets.data?.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} · {b.basis}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Período (primer día del mes)
                <input name="period" type="date" required />
              </label>
              <label>
                Vencimiento
                <input name="due_on" type="date" required />
              </label>
            </OperationForm>
          </Disclosure>
        </>
      )}
      <section className="property-section">
        <h2>Presupuestos</h2>
        {budgets.data?.map((b) => (
          <p key={b.id}>
            <Link href={root + "/presupuesto/" + b.id}>{b.name}</Link> · DRAFT ·{" "}
            {b.basis === "UNCONFIRMED"
              ? "Periodicidad sin confirmar"
              : b.basis === "MONTHLY"
                ? "Mensual vigente"
                : "Total del período"}
          </p>
        ))}
      </section>
      <section className="property-section">
        <h2>Liquidaciones</h2>
        {settlements.data?.length ? (
          settlements.data.map((s) => (
            <p key={s.id}>
              <Link href={root + "/liquidacion/" + s.id}>
                {s.period.slice(0, 7)}
              </Link>{" "}
              · {s.state}
            </p>
          ))
        ) : (
          <p>Todavía no hay liquidaciones.</p>
        )}
      </section>
      <section className="property-section">
        <h2>Gastos registrados</h2>
        <div className="property-table">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Concepto</th>
                <th>Importe</th>
              </tr>
            </thead>
            <tbody>
              {expenses.data?.map((e) => (
                <tr key={e.id}>
                  <td>{e.expense_date}</td>
                  <td>{e.concept}</td>
                  <td>{money(e.amount_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
function BudgetForm({
  id,
  name = "",
  start = "",
  months = 1,
  basis = "UNCONFIRMED",
}: {
  id?: string;
  name?: string;
  start?: string;
  months?: number;
  basis?: string;
}) {
  return (
    <OperationForm
      action={financeAction}
      hidden={{ operation: "budget", ...(id ? { id } : {}) }}
    >
      <label>
        Nombre
        <input name="name" defaultValue={name} required maxLength={160} />
      </label>
      <label>
        Inicio (primer día del mes)
        <input name="starts_on" type="date" defaultValue={start} required />
      </label>
      <label>
        Vigencia
        <select name="months" defaultValue={months}>
          {[
            [1, "Mensual"],
            [3, "Trimestral"],
            [6, "Semestral"],
            [12, "Anual"],
          ].map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Interpretación de los importes
        <select name="basis" defaultValue={basis}>
          <option value="UNCONFIRMED">Pendiente de confirmar</option>
          <option value="MONTHLY">
            Importes mensuales vigentes durante todo el período
          </option>
          <option value="PERIOD_TOTAL">
            Importes totales del período, repartidos en cuotas
          </option>
        </select>
      </label>
      <p className="muted">
        Modificar un presupuesto no modifica las liquidaciones ya revisadas o
        publicadas.
      </p>
    </OperationForm>
  );
}

export const metadata = { title: "Expensas · ConserjerIA" };
