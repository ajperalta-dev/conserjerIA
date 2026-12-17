import {expect,it} from "vitest";
import {unitBalances, proofLabels} from "../../src/modules/resident/model";

it("keeps debt and credit in different units separate",()=>{
 const result=unitBalances([
 {unit_id:"a",kind:"DEBIT",amount_cents:"10000",effective_on:"2026-12-01"},
 {unit_id:"b",kind:"CREDIT",amount_cents:"10000",effective_on:"2026-12-01"},
 ],"2026-12-17");
 expect(result.debt).toBe(10000n);
 expect(result.credit).toBe(10000n);
});
it("counts partial payments once and excludes future movements",()=>{
 const result=unitBalances([
 {unit_id:"a",kind:"DEBIT",amount_cents:"10001",effective_on:"2026-12-01"},
 {unit_id:"a",kind:"PAYMENT",amount_cents:"3333",effective_on:"2026-12-02"},
 {unit_id:"a",kind:"DEBIT",amount_cents:"99999",effective_on:"2027-01-01"},
 ],"2026-12-17");
 expect(result.debt).toBe(6668n);
});
it("preserves exact cents for accumulated balances",()=>{
 const result=unitBalances([{unit_id:"a",kind:"DEBIT",amount_cents:"9007199254740993",effective_on:"2026-01-01"}],"2026-12-17");
 expect(result.debt).toBe(9007199254740993n);
});
it("returns an empty balance without movements",()=>{
 expect(unitBalances([],"2026-12-17").debt).toBe(0n);
});

it("shows the persisted accepted proof state",()=>{expect(proofLabels.accepted).toBe("Aceptado");});
