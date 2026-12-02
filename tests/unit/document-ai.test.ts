import {describe,it,expect} from 'vitest';
import {validateExtraction} from '../../src/modules/document-ai/schema';
describe('Extracción documental',()=>{
 it('Conserva campos ausentes como nulos',()=>{const r=validateExtraction({kind:'factura',fields:[],warnings:[]},'factura');expect(r.data.fields.every(f=>f.value===null)).toBe(true);expect(r.checks).toContain('Pendiente: cuit');});
 it('Valida matemática sin punto flotante',()=>{const fields=[['neto','0.10'],['impuestos','0.20'],['total','0.30']].map(([name,value])=>({name,value,page:1,evidence:value}));expect(validateExtraction({kind:'factura',fields,warnings:[]},'factura').checks).not.toContain('Neto e impuestos no coinciden con total');fields[2].value='0.31';expect(validateExtraction({kind:'factura',fields,warnings:[]},'factura').checks).toContain('Neto e impuestos no coinciden con total');});
 it('Rechaza campos inyectados y tipos incorrectos',()=>{expect(()=>validateExtraction({kind:'contrato',fields:[],warnings:[]},'factura')).toThrow();expect(()=>validateExtraction({kind:'factura',fields:[{name:'execute_sql',value:'delete',page:null,evidence:null}],warnings:[]},'factura')).toThrow();});
 it('Distingue referencias y CUIT no verificados',()=>{expect(validateExtraction({kind:'factura',fields:[{name:'cuit',value:'123',page:null,evidence:null}],warnings:[]},'factura').checks).toEqual(expect.arrayContaining(['CUIT inválido','Sin referencia verificable: cuit']));});
});
