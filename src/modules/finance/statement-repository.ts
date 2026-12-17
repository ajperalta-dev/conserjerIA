import "server-only";
import { z } from "zod";
import { serverClient } from "@/integrations/supabase/server";
import { statementSchema } from "./statements";
import type { Json } from "@/types/database";

// Scoped adapter for the pending staging migration. Replace with generated types
// once that database is available, keeping schema validation on read responses.
type Query = {
 select(columns:string):Query;
 eq(column:string,value:string):Query;
 order(column:string,options:{ascending:boolean}):Query;
 limit(count:number):Query;
 then: PromiseLike<{data:unknown;error:{message:string}|null}>["then"];
};
type StatementDatabase = {
 from(table:"monthly_statements"):Query;
 rpc(name:"monthly_statement_command",args:{cid:string;period:string;op:string;target:string|null;reason:string|null;request_key:string|null}):Promise<{data:Json;error:{message:string}|null}>;
};
export async function statementDatabase() {
 return (await serverClient()) as unknown as StatementDatabase;
}
export async function readStatements(cid:string,month:string,id?:string) {
 const db=await statementDatabase();
 let query=db.from("monthly_statements").select("*").eq("consortium_id",cid).eq("month",month+"-01");
 if(id)query=query.eq("id",id);
 const {data,error}=await query.order("version",{ascending:false}).limit(50);
 if(error)throw Error("No se pudieron consultar las rendiciones. Verificá la migración de staging.");
 return z.array(statementSchema).parse(data);
}
