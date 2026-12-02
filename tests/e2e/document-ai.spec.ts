import {test,expect} from '@playwright/test';
test('IA documental requiere sesión antes de revelar versión o extracción',async({page})=>{
 await page.goto('/dashboard/libro/ia/00000000-0000-0000-0000-000000000001');
 await expect(page).toHaveURL(/acceso/);
 await expect(page.getByRole('heading',{name:'Procesamiento documental con IA'})).toHaveCount(0);
});
