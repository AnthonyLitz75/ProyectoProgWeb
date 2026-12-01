import { test, expect } from '@playwright/test';
import { trackLocalAssetErrors } from './asset-assertions.mjs';

function getNextWeekdayIso(daysOffset = 3) {
    const target = new Date();
    target.setDate(target.getDate() + daysOffset);
    if (target.getDay() === 0) {
        target.setDate(target.getDate() + 1);
    }
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, '0');
    const d = String(target.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

test('Flujo 2: Crear reservación y consultar estado por código #INT', async ({ page }) => {
    const assertCleanAssets = trackLocalAssetErrors(page);
    await page.goto('/reserva.html');

    await expect(page.getByRole('button', { name: /CONFIRMAR MI RESERVACIÓN/i })).toBeVisible();

    await page.getByLabel(/Nombre Completo/i).fill('Mateo Quispe');
    await page.getByLabel(/Teléfono \/ WhatsApp/i).fill('+51 987 111 222');
    await page.getByLabel(/Correo Electrónico/i).fill('mateo.quispe@example.com');
    await page.getByLabel(/Número de Personas/i).selectOption('2');
    const uniqueDaysAhead = 4 + (Math.floor(Date.now() / 1000) % 150);
    await page.getByLabel(/Fecha de la Reserva/i).fill(getNextWeekdayIso(uniqueDaysAhead));
    await page.getByLabel(/Horario \/ Turno/i).selectOption('12:00');

    const freeTableBtn = page
        .locator('#clientTablesPickerGrid button:not([disabled])')
        .first();
    await expect(freeTableBtn).toBeVisible();
    await freeTableBtn.click();

    await page.getByRole('button', { name: /CONFIRMAR MI RESERVACIÓN/i }).click();

    await expect(page).toHaveURL(/confirmacion\.html\?code=/i);
    await expect(page.getByText(/Mateo Quispe/).first()).toBeVisible();

    const codeText = (await page.locator('#voucherCodeText').innerText()).trim();
    expect(codeText).toMatch(/^#(INT|RES)-[A-Z0-9]+$/);

    await page.getByRole('button', { name: /Consultar Estado de mi Reserva/i }).click();
    await page.getByLabel('Código de reserva').fill(codeText);
    await page.getByRole('button', { name: 'CONSULTAR', exact: true }).click();

    await expect(page.getByText(new RegExp(`${codeText}.*Mateo Quispe`))).toBeVisible();
    assertCleanAssets();
});
