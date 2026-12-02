import 'server-only';
export async function extractText(bytes:Uint8Array,mime:string){
 if(bytes.length>5*1024*1024)throw Error('Límite IA: 5 MB.');
 if(mime.startsWith('image/'))return null;
 if(mime==='application/pdf'){
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task=getDocument({data:new Uint8Array(bytes),useSystemFonts:false});
  const doc=await task.promise;
  try{
   if(doc.numPages>5)throw Error('Seleccioná un extracto de hasta cinco páginas y cargalo como versión independiente.');
   const pages:string[]=[];
   for(let p=1;p<=doc.numPages;p++){
    const text=await(await doc.getPage(p)).getTextContent();
    const value=text.items.map(i=>'str' in i?i.str:'').join(' ');
    if(value.trim().length<40)return null;
    pages.push('[Página '+p+'] '+value);
   }
   const text=pages.join('\n');if(text.length>30000)throw Error('Texto demasiado extenso; cargá un extracto.');return text;
  }finally{await task.destroy();}
 }
 throw Error('IA admite PDF, PNG y JPG. Otros formatos conservan carga manual.');
}
