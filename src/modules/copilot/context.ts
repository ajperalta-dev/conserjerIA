import 'server-only';
/** Request-time boundary for deterministic reminder queries in server routes. */
export function reminderHorizon(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Mendoza'}).format(new Date(Date.now()+7*86400000));}
