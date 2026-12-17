import { expect, it } from "vitest";
import { bankRows } from "../../src/modules/finance/bank-import";
it("preserves exact cents and signs",()=>{expect(bankRows([["fecha","referencia","importe"],["2027-01-01","ref-1","123,45"],["2027-01-02","ref-2","-0.01"]],"Banco").map(row=>row.amount_cents)).toEqual(["12345","-1"]);});
it("rejects ambiguous amounts and invalid dates",()=>{expect(()=>bankRows([["fecha","referencia","importe"],["2027-01-01","ref","1.000,00"]],"Banco")).toThrow();expect(()=>bankRows([["fecha","referencia","importe"],["2027-02-30","ref","10"]],"Banco")).toThrow();});
it("requires header mapping and account",()=>{expect(()=>bankRows([["wrong"],["value"]],"Banco")).toThrow();expect(()=>bankRows([["fecha","referencia","importe"],["2027-01-01","ref","10"]],"")).toThrow();});
