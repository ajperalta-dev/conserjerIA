import 'server-only';
import { serverClient } from '@/integrations/supabase/server';
import type { Json } from '@/types/database';
export type Rule = { id:string;kind:string;enabled:boolean;next_at:string;last_at:string|null };
export type Run = { id:string;state:string;scheduled_at:string;attempts:number;error_code:string|null;result:Json };
export async function automationClient(){return await serverClient();}
