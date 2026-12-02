import {test,expect} from '@playwright/test';
test('Analítica financiera exige sesión',async({page})=>{
 await page.goto('/dashboard/finanzas/inteligencia');
 await expect(page).toHaveURL(/acceso/);
 await expect(page.getByRole('heading',{name:'Inteligencia financiera'})).toHaveCount(0);
});
