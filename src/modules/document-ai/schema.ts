import { z } from 'zod';
export const documentKinds=['factura','comprobante','poliza','contrato','presupuesto','acta','plano','mensura','tecnico'] as const;
export const extractionSchema=z.object({
 kind:z.enum(documentKinds),
 fields:z.array(z.object({name:z.string().max(80),value:z.string().max(2000).nullable(),page:z.number().int().min(1).max(10).nullable(),evidence:z.string().max(500).nullable()})).max(60),
 warnings:z.array(z.string().max(500)).max(20),
});
export type Extraction=z.infer<typeof extractionSchema>;
export const requiredFields={
 factura:['razon_social','proveedor','cuit','numero_factura','tipo_comprobante','numero_cliente','numero_suministro','emision','vencimiento','neto','impuestos','total','moneda','codigo_pago','concepto','categoria'],
 comprobante:['razon_social','proveedor','cuit','numero_factura','tipo_comprobante','numero_cliente','numero_suministro','emision','vencimiento','neto','impuestos','total','moneda','codigo_pago','concepto','categoria'],
 poliza:['aseguradora','numero_poliza','inicio','fin','coberturas','importe','vencimiento'],
 contrato:['partes','objeto','inicio','fin','importe','obligaciones','renovacion'],
 presupuesto:['proveedor','cuit','emision','vencimiento','neto','impuestos','total','moneda','concepto'],
 acta:['fecha','participantes','temas','decisiones','compromisos'],
 plano:['identificacion','pisos','unidades','superficies','coeficientes','catastro','elementos_tecnicos'],
 mensura:['identificacion','pisos','unidades','superficies','coeficientes','catastro','elementos_tecnicos'],
 tecnico:['identificacion','fecha','elementos_tecnicos','indicaciones'],
} satisfies Record<Extraction['kind'],string[]>;
export function validateExtraction(input:unknown,kind:Extraction['kind']){
 const data=extractionSchema.parse(input);
 if(data.kind!==kind)throw Error('Tipo documental inesperado');
 const names=requiredFields[kind] as string[];
 if(data.fields.some(f=>!names.includes(f.name))||new Set(data.fields.map(f=>f.name)).size!==data.fields.length)throw Error('Campos inesperados o duplicados');
 data.fields=names.map(name=>data.fields.find(f=>f.name===name)??{name,value:null,page:null,evidence:null});
 const warnings:string[]=[];
 const value=(name:string)=>data.fields.find(f=>f.name===name)?.value;
 for(const f of data.fields){
  if(f.value===null){warnings.push('Pendiente: '+f.name);continue;}
  if(['emision','vencimiento','inicio','fin','fecha'].includes(f.name)&&!z.iso.date().safeParse(f.value).success)warnings.push('Fecha inválida: '+f.name);
  if(['neto','impuestos','total','importe'].includes(f.name)&&!/^\d{1,11}\.\d{2}$/.test(f.value))warnings.push('Importe inválido: '+f.name);
  if(f.page===null||f.evidence===null)warnings.push('Sin referencia verificable: '+f.name);
 }
 const amounts=['neto','impuestos','total'].map(value);
 if(amounts.every(x=>x&&/^\d{1,11}\.\d{2}$/.test(x))){const cents=amounts.map(x=>BigInt(x!.replace('.','')));if(cents[0]+cents[1]!==cents[2])warnings.push('Neto e impuestos no coinciden con total');}
 if(value('emision')&&value('vencimiento')&&value('emision')!>value('vencimiento')!)warnings.push('Vencimiento anterior a emisión');
 const cuit=value('cuit');if(cuit){const digits=cuit.replace(/-/g,'');const weights=[5,4,3,2,7,6,5,4,3,2];const sum=weights.reduce((a,w,i)=>a+w*Number(digits[i]),0);const check=(11-sum%11)%11;if(!/^\d{11}$/.test(digits)||check===10||check!==Number(digits[10]))warnings.push('CUIT inválido');}
 return {data,checks:warnings};
}
