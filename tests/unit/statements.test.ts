import { expect, it } from "vitest";
import { safeCsv, statementRows, statementSchema } from "../../src/modules/finance/statements";

const report = {
 id:"00000000-0000-4000-8000-000000000001",
 month:"2027-04-01",version:1,state:"PUBLISHED",
 reason:"Revisión mensual documentada",
 created_at:"2027-05-01",approved_at:"2027-05-02",published_at:"2027-05-03",
 snapshot:{
  month:"2027-04-01",consortium:"Consorcio ficticio",
  movements:[{date:"2027-04-03",kind:"PAYMENT",count:1,cents:"9000000000001"}],
  pending_bank_count:0,journal:[],
 },
};

it("preserves exact amounts from a frozen statement",()=>{
 const parsed=statementSchema.parse(report);
 expect(statementRows(parsed)[1][3]).toBe("9000000000001");
});

it("rejects malformed snapshots",()=>{
 expect(()=>statementSchema.parse({...report,snapshot:{...report.snapshot,movements:[{date:"2027-04-03",kind:"PAYMENT",count:1,cents:100}]}})).toThrow();
});

it("protects spreadsheet exports and quotes multiline fields",()=>{
 const csv=safeCsv([["=FORMULA","normal",'un "texto"',"dos\nlíneas"]]);
 expect(csv.startsWith("\uFEFF")).toBe(true);
 expect(csv).toContain(String.fromCharCode(34,39) + "=FORMULA" + String.fromCharCode(34));
 expect(csv).toContain('"un ""texto"""');
 expect(csv).toContain('"dos\nlíneas"');
});
