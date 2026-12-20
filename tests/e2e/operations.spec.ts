import {test,expect,type Page} from "@playwright/test";
import {existsSync} from "node:fs";
if(existsSync(".env.pellegrini-demo.local"))process.loadEnvFile(".env.pellegrini-demo.local");
async function enter(page:Page,role:"OWNER"|"TENANT"){
 const email=process.env["PELLEGRINI_"+role+"_EMAIL"],password=process.env["PELLEGRINI_"+role+"_PASSWORD"];
 test.skip(!email||!password,"Requiere cuentas ficticias locales.");
 await page.goto("/acceso");await page.getByRole("button",{name:"Elegir perfil "+(role==="OWNER"?"Propietario":"Inquilino")}).click();await page.getByLabel("Email",{exact:true}).fill(email!);await page.getByLabel("Contraseña",{exact:true}).fill(password!);await page.getByRole("button",{name:"Ingresar",exact:true}).click();await expect(page).toHaveURL(/(?:seleccionar|dashboard)/,{timeout:20000});if(new URL(page.url()).pathname==="/seleccionar")await page.getByRole("button",{name:"Ingresar al consorcio"}).click();await expect(page).toHaveURL(/dashboard$/);
}
test("operaciones y QR requieren sesión",async({page})=>{await page.goto("/dashboard/mantenimiento");await expect(page).toHaveURL(/acceso/);await page.goto("/dashboard/mantenimiento/qr/00000000-0000-0000-0000-000000000001");await expect(page).toHaveURL(/acceso/);});
test("residente reporta desde móvil y otro residente no accede al reporte",async({page,browser})=>{
 await page.setViewportSize({width:390,height:844});await enter(page,"OWNER");await page.goto("/dashboard/mantenimiento");
 await expect(page.getByRole("heading",{name:"Mis incidencias",exact:true})).toBeVisible();await page.getByText("Reportar una incidencia",{exact:true}).click();
 const title="E2E · reporte ficticio "+Date.now();
 await page.getByLabel("Título",{exact:true}).fill(title);await page.getByLabel("Descripción",{exact:true}).fill("Reporte ficticio de verificación del portal móvil; no es una falla real.");await page.getByLabel("Ubicación",{exact:true}).fill("Ubicación ficticia de prueba");await page.getByLabel("Categoría",{exact:true}).fill("Prueba E2E");await page.getByRole("button",{name:"Crear incidencia",exact:true}).click();await expect(page).toHaveURL(/mantenimiento\/incidencia\/[-a-f0-9]+$/);
 const route=page.url();await expect(page.getByRole("heading",{name:title,exact:true})).toBeVisible();await page.getByLabel("Comentario",{exact:true}).fill("Comentario ficticio de seguimiento");await page.getByRole("button",{name:"Agregar comentario",exact:true}).click();await expect(page.getByText(/Comentario ficticio de seguimiento/).first()).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 const context=await browser.newContext({viewport:{width:390,height:844}}),tenant=await context.newPage();await enter(tenant,"TENANT");await tenant.goto(route);await expect(tenant.getByRole("heading",{name:title,exact:true})).toHaveCount(0);await context.close();
});
