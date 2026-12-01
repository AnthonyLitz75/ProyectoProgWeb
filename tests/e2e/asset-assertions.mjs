import { expect } from '@playwright/test';

export function trackLocalAssetErrors(page) {
    const failedAssets = [];
    const pageErrors = [];

    page.on('response', response => {
        const url = response.url();
        if (url.startsWith('http://127.0.0.1:8080/') && !url.includes('/api/')) {
            if (response.status() >= 400) {
                failedAssets.push(`${response.status()} ${url}`);
            }
        }
    });

    page.on('pageerror', err => {
        pageErrors.push(err.message || String(err));
    });

    return () => {
        expect(failedAssets, `Recursos locales con error HTTP: ${failedAssets.join(', ')}`).toEqual([]);
        expect(pageErrors, `Errores JS no capturados: ${pageErrors.join(', ')}`).toEqual([]);
    };
}
