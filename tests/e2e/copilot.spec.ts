import {test,expect} from '@playwright/test';
test('Copilot exige sesión y rechaza solicitudes de otro origen',async({page,request})=>{
 await page.goto('/dashboard/inteligencia-artificial');await expect(page).toHaveURL(/acceso/);
 expect((await request.post('/api/copilot',{data:{question:'Pagar ahora'}})).status()).toBe(403);
});
