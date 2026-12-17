import { expect, it } from "vitest";
import { modules } from "../../src/modules/navigation/catalog";
import { demoMetrics, demoViews } from "../../src/modules/demo/public-demo";

it("has sample content for each navigation module", () => {
  expect(Object.keys(demoViews).sort()).toEqual(modules.slice(1).map(([id]) => id).sort());
  for (const [, headers, rows] of Object.values(demoViews)) {
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every(row => row.length === headers.length)).toBe(true);
  }
});

it("reconciles the sample budget with the collection status", () => {
  const amount = (value: string) => Number(value.replace(/[^0-9]/g, ""));
  const budget = demoViews.expensas[2];
  const total = amount(budget.at(-1)![1]);
  expect(budget.slice(0, -1).reduce((sum, row) => sum + amount(row[1]), 0)).toBe(total);
  expect(demoViews.cobranzas[2].reduce((sum, row) => sum + amount(row[1]), 0)).toBe(total);
  expect(amount(demoMetrics[0].value)).toBe(amount(demoViews.cobranzas[2][0][1]));
});
