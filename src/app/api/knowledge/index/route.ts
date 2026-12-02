import {timingSafeEqual} from 'node:crypto';
import {indexNext} from '@/modules/knowledge/worker';
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET,actual=request.headers.get('authorization')??'';
 if(!secret||Buffer.byteLength(actual)!==Buffer.byteLength('Bearer '+secret)||!timingSafeEqual(Buffer.from(actual),Buffer.from('Bearer '+secret)))return new Response(null,{status:401});
 try{return Response.json(await indexNext());}catch{return Response.json({error:'Worker no disponible'},{status:503});}
}
