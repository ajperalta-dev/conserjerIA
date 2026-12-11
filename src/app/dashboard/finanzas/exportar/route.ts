import { propertyWorkspace } from "@/modules/properties/repository";
import { decimalMoney } from "@/modules/finance/engine";
import {textPdf} from '@/modules/finance/pdf';
import * as XLSX from 'xlsx';
import { requirePlanFeature } from '@/modules/saas/access';
export async function GET(request:Request) {
  await requirePlanFeature('accounting.manage');
  const { read } = await propertyWorkspace();
  const [accounts, lines] = await Promise.all([
    read("chart_of_accounts"),
    read("journal_lines"),
  ]);
  const cell = (v: string) => '"' + (/^[=+@-]/.test(v)?"'"+v:v).replace(/"/g, '""') + '"';
  const rows = [
    ["Cuenta", "Nombre", "Debe ARS", "Haber ARS"],
    ...accounts.map((a) => {
      const m = lines.filter((l) => l.account_id === a.id);
      return [
        String(a.code),
        String(a.name),
        decimalMoney(
          m.reduce((n, l) => n + BigInt(String(l.debit_cents)), 0n).toString(),
        ),
        decimalMoney(
          m.reduce((n, l) => n + BigInt(String(l.credit_cents)), 0n).toString(),
        ),
      ];
    }),
  ];
  const format=new URL(request.url).searchParams.get('format');
  const headers={'Cache-Control':'private, no-store'};
  if(format==='pdf')return new Response(new Uint8Array(textPdf(['ConserjerIA · Sumas y saldos · Comprobante interno',...rows.map(r=>r.join(' | '))])),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="sumas-saldos.pdf"'}});
  if(format==='xlsx'){const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),'Sumas y saldos');return new Response(new Uint8Array(XLSX.write(book,{type:'array',bookType:'xlsx'})),{headers:{...headers,'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="sumas-saldos.xlsx"'}});}
  return new Response(
    "\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n"),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="sumas-saldos.csv"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}
