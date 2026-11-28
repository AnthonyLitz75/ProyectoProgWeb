/* ============================================================
   features/admin/admin-coupons.js  –  Cupones de Descuento
   ============================================================ */

import { clearChildren, el } from '../../core/dom.js';
import { IntipalkaApi } from '../../core/api-client.js';
import { showAdminToast, getCouponsList, saveCouponsList } from './admin-shared.js';

export function initCouponsModule() {
    const newCouponForm = document.getElementById('adminNewCouponForm');

    function renderCouponsSection() {
        const couponsListEl = document.getElementById('adminCouponsList');
        if (!couponsListEl) return;
        clearChildren(couponsListEl);

        getCouponsList().forEach(cp => {
            const badgeLabel = cp.type === 'percent' ? `${cp.value}% OFF` : `− S/ ${Number(cp.value).toFixed(2)}`;
            const toggleBtn = el('button', {
                type: 'button',
                className: 'res-act-btn',
                textContent: cp.active ? '● Activo en Carrito' : '○ Inactivo'
            });
            const deleteBtn = el('button', {
                type: 'button',
                className: 'res-act-btn res-act-cancel',
                textContent: 'Eliminar'
            });

            const row = el('div', { className: 'admin-coupon-item' },
                el('div', { className: 'admin-coupon-left' },
                    el('span', { className: 'admin-order-code', textContent: cp.code }),
                    el('strong', { className: 'admin-coupon-val', textContent: badgeLabel }),
                    el('span', { className: 'admin-order-time', textContent: cp.desc || '' })
                ),
                el('div', { className: 'admin-res-actions' }, toggleBtn, deleteBtn)
            );

            toggleBtn.addEventListener('click', () => {
                const all = getCouponsList();
                const target = all.find(c => c.code === cp.code);
                if (!target) return;
                target.active = !target.active;
                saveCouponsList(all);
                IntipalkaApi.toggleCoupon(cp.code).catch(err => {
                    showAdminToast(err?.message || `Error al actualizar el cupón ${cp.code}`);
                    IntipalkaApi.syncFromDatabase();
                });
                renderCouponsSection();
                showAdminToast(`Cupón ${cp.code} ${target.active ? 'activado' : 'desactivado'}`);
            });

            deleteBtn.addEventListener('click', () => {
                if (row.parentNode === couponsListEl) couponsListEl.removeChild(row);
                saveCouponsList(getCouponsList().filter(c => c.code !== cp.code));
                IntipalkaApi.deleteCoupon(cp.code).catch(err => {
                    showAdminToast(err?.message || `Error al eliminar el cupón ${cp.code}`);
                    IntipalkaApi.syncFromDatabase();
                });
                renderCouponsSection();
                showAdminToast(`Cupón ${cp.code} eliminado`);
            });

            couponsListEl.appendChild(row);
        });
    }

    if (newCouponForm) {
        newCouponForm.addEventListener('submit', e => {
            e.preventDefault();
            const codeInp = document.getElementById('couponCodeInput');
            const typeInp = document.getElementById('couponTypeInput');
            const valInp = document.getElementById('couponValInput');

            const code = (codeInp ? codeInp.value : '').trim().toUpperCase().replace(/\s+/g, '');
            const type = typeInp ? typeInp.value : 'percent';
            const val = valInp ? parseFloat(valInp.value) : NaN;

            if (!code || isNaN(val) || val <= 0) {
                showAdminToast('Ingresa un código válido y un valor mayor a 0');
                return;
            }

            const all = getCouponsList();
            const desc = type === 'percent' ? `${val}% de descuento en el pedido` : `S/ ${val.toFixed(2)} de descuento directo`;
            const existIdx = all.findIndex(c => c.code === code);
            if (existIdx >= 0) all[existIdx] = { code, type, value: val, desc, active: true };
            else all.unshift({ code, type, value: val, desc, active: true });

            saveCouponsList(all);
            IntipalkaApi.createCoupon(code, type, val).catch(err => {
                showAdminToast(err?.message || `Error al guardar el cupón "${code}"`);
                IntipalkaApi.syncFromDatabase();
            });
            newCouponForm.reset();
            renderCouponsSection();
            showAdminToast(`✔ Cupón "${code}" creado y habilitado para el carrito del cliente`);
        });
    }

    return { renderCouponsSection };
}
