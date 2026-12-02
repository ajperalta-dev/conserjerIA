import {test,expect} from '@playwright/test';
test('Base de conocimiento exige sesión y worker rechaza acceso público',async({page,request})=>{
 await page.goto('/dashboard/inteligencia-artificial/conocimiento');await expect(page).toHaveURL(/acceso/);
 expect((await request.get('/api/knowledge/index')).status()).toBe(401);
});
