import { test, expect } from '@playwright/test';
import { trackLocalAssetErrors } from './asset-assertions.mjs';

test('Flujo 1: Carta y registro de pedido con seguimiento en vivo', async ({ page }) => {
    const assertCleanAssets = trackLocalAssetErrors(page);
    await page.goto('/menu.html');

    await expect(page.getByRole('heading', { name: 'Platos de la Casa' })).toBeVisible();

    const addBtn = page.getByRole('button', { name: 'Agregar Ceviche Clásico al pedido' });
    await expect(addBtn).toBeVisible();
    await addBtn.click();

    const cartFab = page.getByRole('button', { name: 'Ver tu pedido' });
    await expect(cartFab).toContainText('1');
    await cartFab.click();

    await expect(page.getByRole('complementary', { name: 'Tu pedido' })).toBeVisible();
    await expect(page.getByText('Ceviche Clásico').first()).toBeVisible();

    await page.getByRole('button', { name: /Confirmar Pedido/i }).click();

    const nameInput = page.getByLabel('Tu nombre (para el pedido)');
    await expect(nameInput).toBeVisible();
    await nameInput.fill('Lucía Paredes');

    await page.getByRole('button', { name: '¡Confirmar mi pedido!' }).click();

    await expect(page.getByRole('heading', { name: /¡Pedido recibido!/i })).toBeVisible();
    await expect(page.getByText(/Gracias, Lucía Paredes/)).toBeVisible();

    await page.getByRole('button', { name: /Hacer seguimiento de mi pedido en vivo/i }).click();
    await expect(page.getByRole('heading', { name: 'Seguimiento de tu Pedido' })).toBeVisible();
    await expect(page.getByText(/#INTI-\d+/).first()).toBeVisible();
    assertCleanAssets();
});
