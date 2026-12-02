import {test,expect} from '@playwright/test';
test('Panel de gobernanza requiere sesión',async({page})=>{await page.goto('/dashboard/inteligencia-artificial/gobernanza');await expect(page).toHaveURL(/acceso/);});
