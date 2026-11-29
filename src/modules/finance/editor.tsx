"use client";
import { useMemo, useState } from "react";
import { OperationForm } from "@/modules/properties/forms";
import { financeAction } from "./actions";
import {
  allocate,
  cents,
  decimalUnits,
  money,
  periodAmount,
  decimalMoney,
} from "./engine";
export type FinanceItem = {
  category_id: string;
  concept: string;
  amount_cents: string;
  periodicity: "MONTHLY" | "ONCE";
  expense_date: string;
  ordinary: boolean;
  habitual: boolean;
  fixed: boolean;
  scope: "COMMON" | "INDIVIDUAL";
  component: string;
  responsibility: string;
  supplier_id: string | null;
  document_id: string | null;
  rule: {
    method: string;
    weights: Record<string, string>;
    excluded: string[];
    reason: string;
  };
};
type Option = { id: string; name: string };
export type Unit = {
  id: string;
  name: string;
  registry: string;
  group_id: string;
  group_name: string;
  coefficient: string | null;
  area: string | null;
};
export function ItemEditor({
  id,
  initial,
  categories,
  units,
  suppliers,
  documents,
  expense = false,
  basis = "MONTHLY",
  months = 1,
  start = "",
}: {
  id?: string;
  initial: FinanceItem[];
  categories: Option[];
  units: Unit[];
  suppliers: Option[];
  documents: Option[];
  expense?: boolean;
  basis?: "UNCONFIRMED" | "MONTHLY" | "PERIOD_TOTAL";
  months?: number;
  start?: string;
}) {
  const [items, setItems] = useState(initial),
    [compare, setCompare] = useState<FinanceItem[] | null>(null),
    [increase, setIncrease] = useState("0"),
    [index, setIndex] = useState(0),
    [full, setFull] = useState(basis === "UNCONFIRMED");
  const update = (n: number, key: string, value: unknown) =>
    setItems((rows) =>
      rows.map((row, i) => (i === n ? { ...row, [key]: value } : row)),
    );
  const changeRule = (n: number, key: string, value: unknown) =>
    update(n, "rule", { ...items[n].rule, [key]: value });
  const add = () =>
    setItems([
      ...items,
      {
        category_id: categories[0]?.id ?? "",
        concept: "",
        amount_cents: "100",
        periodicity: "MONTHLY",
        expense_date: new Date().toISOString().slice(0, 10),
        ordinary: true,
        habitual: true,
        fixed: false,
        scope: "COMMON",
        component: "EXPENSE",
        responsibility: "",
        supplier_id: null,
        document_id: null,
        rule: { method: "COEFFICIENT", weights: {}, excluded: [], reason: "" },
      },
    ]);
  const simulate = (rows: FinanceItem[]) => {
    const totals = new Map(units.map((unit) => [unit.id, 0n]));
    const pools = new Map<
      string,
      { rule: FinanceItem["rule"]; amount: bigint }
    >();
    for (const row of rows) {
      const at = new Date(
        Date.UTC(
          Number(start.slice(0, 4) || 2026),
          Number(start.slice(5, 7) || 1) - 1 + index,
          1,
        ),
      )
        .toISOString()
        .slice(0, 7);
      if (
        !full &&
        basis === "MONTHLY" &&
        row.periodicity === "ONCE" &&
        row.expense_date.slice(0, 7) !== at
      )
        continue;
      const amount = full
        ? BigInt(row.amount_cents)
        : periodAmount(BigInt(row.amount_cents), basis, months, index);
      const key =
        JSON.stringify(row.rule) + (amount < 0n ? "negative" : "positive");
      const pool = pools.get(key) ?? { rule: row.rule, amount: 0n };
      pool.amount += amount;
      pools.set(key, pool);
    }
    for (const { rule, amount } of pools.values()) {
      if (rule.excluded.length && !rule.reason.trim())
        throw Error("Documentá la exclusión autorizada.");
      if (
        rule.method === "COEFFICIENT" &&
        (units.some((u) => u.coefficient === null) ||
          units.reduce((s, u) => s + decimalUnits(u.coefficient!), 0n) !==
            100000000n)
      )
        throw Error("Los coeficientes deben sumar 100 %.");
      const weights = units
        .filter((u) => !rule.excluded.includes(u.id))
        .map((u) => ({
          id: u.id,
          group: u.group_id,
          weight:
            rule.method === "COEFFICIENT"
              ? decimalUnits(u.coefficient!)
              : rule.method === "AREA"
                ? decimalUnits(u.area ?? "")
                : rule.method === "EQUAL"
                  ? 1n
                  : decimalUnits(rule.weights[u.id] ?? "0"),
        }));
      const groups = Array.from(new Set(weights.map((u) => u.group)))
        .map((id) => ({
          id,
          weight: weights
            .filter((w) => w.group === id)
            .reduce((s, w) => s + w.weight, 0n),
        }))
        .filter((w) => w.weight > 0n);
      for (const group of allocate(amount, groups)) {
        const members = weights.filter((u) => u.group === group.id);
        for (const share of allocate(group.cents, members))
          totals.set(share.id, totals.get(share.id)! + share.cents);
      }
    }
    return totals;
  };
  const simulation = useMemo(() => {
    try {
      return {
        rows: simulate(items),
        previous: compare ? simulate(compare) : null,
        error: "",
      };
    } catch (e) {
      return { rows: null, previous: null, error: (e as Error).message };
    }
  }, [items, compare, full, basis, months, index, units]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section>
      <h2>Conceptos y simulador</h2>
      <p className="muted">
        Los cambios de esta pantalla se simulan hasta guardar. La publicación
        requiere una liquidación aprobada.
      </p>
      <div className="property-actions">
        <button className="outline" onClick={add}>
          Añadir concepto
        </button>
        <button
          className="outline"
          onClick={() => setCompare(structuredClone(items))}
        >
          Guardar escenario de comparación
        </button>
        <label>
          Aumento %
          <input
            value={increase}
            onChange={(e) => setIncrease(e.target.value)}
            inputMode="decimal"
          />
        </label>
        <button
          className="outline"
          onClick={() => {
            try {
              const bps = decimalUnits(increase, 2);
              setItems((rows) =>
                rows.map((row) => ({
                  ...row,
                  amount_cents: (
                    (BigInt(row.amount_cents) * (10000n + bps)) /
                    10000n
                  ).toString(),
                })),
              );
            } catch {
              alert("Ingresá un porcentaje positivo con hasta dos decimales.");
            }
          }}
        >
          Simular aumento
        </button>
      </div>
      <label>
        <input
          type="checkbox"
          checked={full}
          onChange={(e) => setFull(e.target.checked)}
        />{" "}
        Simular el importe completo, sin generar obligaciones
      </label>
      {!full && (
        <label>
          Cuota del período
          <select
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
          >
            {Array.from({ length: months }, (_, i) => (
              <option key={i} value={i}>
                Mes {i + 1}
              </option>
            ))}
          </select>
        </label>
      )}
      {items.map((row, n) => (
        <details className="property-disclosure" key={n} open>
          <summary>{row.concept || "Nuevo concepto"}</summary>
          <div className="property-fields">
            <label>
              Concepto
              <input
                value={row.concept}
                onChange={(e) => update(n, "concept", e.target.value)}
              />
            </label>
            <label>
              Importe ARS
              <input
                key={row.amount_cents}
                defaultValue={decimalMoney(row.amount_cents)}
                onBlur={(e) => {
                  try {
                    update(n, "amount_cents", cents(e.target.value).toString());
                    e.currentTarget.setCustomValidity("");
                  } catch {
                    e.currentTarget.setCustomValidity("Importe inválido");
                    e.currentTarget.reportValidity();
                  }
                }}
              />
            </label>
            <label>
              Categoría
              <select
                value={row.category_id}
                onChange={(e) => update(n, "category_id", e.target.value)}
              >
                <option value="">Elegir</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Periodicidad
              <select
                value={row.periodicity}
                onChange={(e) => update(n, "periodicity", e.target.value)}
              >
                <option value="MONTHLY">Mensual</option>
                <option value="ONCE">Una vez en su fecha</option>
              </select>
            </label>
            <label>
              Fecha
              <input
                type="date"
                value={row.expense_date}
                onChange={(e) => update(n, "expense_date", e.target.value)}
              />
            </label>
            <label>
              Clasificación
              <select
                value={row.component}
                onChange={(e) => update(n, "component", e.target.value)}
              >
                {[
                  "EXPENSE",
                  "RESERVE",
                  "PARTICULAR",
                  "DISCOUNT",
                  "ADJUSTMENT",
                  "CREDIT_NOTE",
                ].map((c) => (
                  <option key={c} value={c}>
                    {
                      {
                        EXPENSE: "Gasto",
                        RESERVE: "Fondo de reserva",
                        PARTICULAR: "Particular",
                        DISCOUNT: "Descuento (importe negativo)",
                        ADJUSTMENT: "Ajuste",
                        CREDIT_NOTE: "Nota de crédito (importe negativo)",
                      }[c]
                    }
                  </option>
                ))}
              </select>
            </label>
            {(["ordinary", "habitual", "fixed"] as const).map((key) => (
              <label key={key}>
                {key === "ordinary"
                  ? "Ordinario / extraordinario"
                  : key === "habitual"
                    ? "Habitual / no habitual"
                    : "Fijo / variable"}
                <select
                  value={String(row[key])}
                  onChange={(e) => update(n, key, e.target.value === "true")}
                >
                  <option value="true">
                    {key === "ordinary"
                      ? "Ordinario"
                      : key === "habitual"
                        ? "Habitual"
                        : "Fijo"}
                  </option>
                  <option value="false">
                    {key === "ordinary"
                      ? "Extraordinario"
                      : key === "habitual"
                        ? "No habitual"
                        : "Variable"}
                  </option>
                </select>
              </label>
            ))}
            <label>
              Alcance
              <select
                value={row.scope}
                onChange={(e) => update(n, "scope", e.target.value)}
              >
                <option value="COMMON">Común</option>
                <option value="INDIVIDUAL">Individual</option>
              </select>
            </label>
            <label>
              Distribución
              <select
                value={row.rule.method}
                onChange={(e) => changeRule(n, "method", e.target.value)}
              >
                {[
                  ["COEFFICIENT", "Coeficiente de expensas"],
                  ["AREA", "Superficie total"],
                  ["EQUAL", "Partes iguales"],
                  ["CONSUMPTION", "Consumo individual"],
                  ["CUSTOM", "Personalizada / unidad específica"],
                ].map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Proveedor
              <select
                value={row.supplier_id ?? ""}
                onChange={(e) =>
                  update(n, "supplier_id", e.target.value || null)
                }
              >
                <option value="">Sin asociación</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Respaldo privado
              <select
                value={row.document_id ?? ""}
                onChange={(e) =>
                  update(n, "document_id", e.target.value || null)
                }
              >
                <option value="">Sin documento</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Responsable de pago y fundamento (contrato, reglamento o norma)
              <textarea
                value={row.responsibility}
                onChange={(e) => update(n, "responsibility", e.target.value)}
              />
            </label>
            <label>
              Fundamento de exclusiones autorizadas
              <textarea
                value={row.rule.reason}
                onChange={(e) => changeRule(n, "reason", e.target.value)}
              />
            </label>
            <div className="property-table">
              <table>
                <thead>
                  <tr>
                    <th>Unidad</th>
                    <th>Excluir</th>
                    {["CUSTOM", "CONSUMPTION"].includes(row.rule.method) && (
                      <th>Ponderación / consumo</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {units.map((unit) => (
                    <tr key={unit.id}>
                      <td>{unit.name}</td>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={"Excluir " + unit.name}
                          checked={row.rule.excluded.includes(unit.id)}
                          onChange={(e) =>
                            changeRule(
                              n,
                              "excluded",
                              e.target.checked
                                ? [...row.rule.excluded, unit.id]
                                : row.rule.excluded.filter(
                                    (id) => id !== unit.id,
                                  ),
                            )
                          }
                        />
                      </td>
                      {["CUSTOM", "CONSUMPTION"].includes(row.rule.method) && (
                        <td>
                          <input
                            aria-label={"Ponderación " + unit.name}
                            value={row.rule.weights[unit.id] ?? "0"}
                            onChange={(e) =>
                              changeRule(n, "weights", {
                                ...row.rule.weights,
                                [unit.id]: e.target.value,
                              })
                            }
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              className="outline"
              onClick={() => setItems(items.filter((_, i) => i !== n))}
            >
              Quitar concepto
            </button>
          </div>
        </details>
      ))}
      <OperationForm
        action={financeAction}
        hidden={{
          operation: expense ? "expense" : "budget_items",
          payload: JSON.stringify({ ...(id ? { id } : {}), items }),
        }}
        submit={expense ? "Registrar gastos" : "Guardar conceptos del borrador"}
      />
      {simulation.error ? (
        <p role="status">{simulation.error}</p>
      ) : (
        <div className="property-table">
          <h3>Impacto simulado por unidad</h3>
          <table>
            <thead>
              <tr>
                <th>Unidad</th>
                <th>Escenario actual</th>
                <th>Comparación</th>
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => (
                <tr key={unit.id}>
                  <td>{unit.name}</td>
                  <td>{money(simulation.rows?.get(unit.id) ?? 0n)}</td>
                  <td>
                    {simulation.previous
                      ? money(simulation.previous.get(unit.id) ?? 0n)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Grupos de cobranza</h3>
          <table>
            <tbody>
              {Array.from(new Set(units.map((u) => u.group_id))).map((id) => (
                <tr key={id}>
                  <td>{units.find((u) => u.group_id === id)?.group_name}</td>
                  <td>
                    {money(
                      units
                        .filter((u) => u.group_id === id)
                        .reduce(
                          (s, u) => s + (simulation.rows?.get(u.id) ?? 0n),
                          0n,
                        ),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
