import { test, expect } from '@playwright/test';
import { trackLocalAssetErrors } from './asset-assertions.mjs';

test('Flujo 3: Acceso al Panel Admin, navegación operativa y cierre de sesión', async ({ page }) => {
    const assertCleanAssets = trackLocalAssetErrors(page);
    const adminPassword = process.env.ADMIN_PASSWORD || 'IntipalkaE2E!2026';

    await page.goto('/admin.html');

    await expect(page.getByRole('heading', { name: 'Panel Administrador' })).toBeVisible();
    await page.getByLabel('Usuario').fill('admin');
    await page.getByLabel('Contraseña').fill(adminPassword);
    await page.getByRole('button', { name: /Ingresar al Panel/i }).click();

    await expect(page.getByRole('heading', { name: /Panel de Administración|Pedidos en Vivo/i })).toBeVisible();
    await expect(page.getByText('PostgreSQL 19 Conectado').first()).toBeVisible();

    await page.getByRole('button', { name: /Stock de la Carta/i }).click();
    await expect(page.getByRole('cell', { name: 'Ceviche Clásico' })).toBeVisible();

    await page.getByRole('button', { name: /Reservas de Mesas/i }).click();
    await expect(page.getByRole('button', { name: /Mesa 01/i })).toBeVisible();

    await page.getByRole('button', { name: /Reportes y Estadísticas/i }).click();
    await expect(page.getByRole('heading', { name: /Meta Diaria de Ventas/i })).toBeVisible();

    await page.getByRole('button', { name: /Cerrar Sesión/i }).click();
    await expect(page.getByRole('heading', { name: 'Panel Administrador' })).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Usuario')).toBeVisible();
    assertCleanAssets();
});
