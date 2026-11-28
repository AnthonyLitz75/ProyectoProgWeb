/* ============================================================
   features/admin/admin-auth.js  –  Sesión, Menú Lateral y Tema SVG
   Controla autenticación del administrador, expiración de token,
   navegación por pestañas/hash y el menú hamburguesa responsive.
   ============================================================ */

import { qs, qsa, clearChildren, svgFromMarkup } from '../../core/dom.js';
import {
    SESSION_KEYS,
    readSession,
    writeSession,
    removeSession
} from '../../core/storage.js';
import { IntipalkaApi } from '../../core/api-client.js';
import { ADMIN_SVGS, showAdminToast } from './admin-shared.js';

/**
 * Inicializa sesión, navegación lateral y controles generales de admin.html.
 */
export function initAdminShell({ onRenderAll }) {
    const loginBackdrop = document.getElementById('adminLoginBackdrop');
    const loginForm = document.getElementById('adminLoginForm');
    const loginError = document.getElementById('adminLoginError');
    const dashboardEl = document.getElementById('adminDashboard');
    const logoutBtn = document.getElementById('adminLogoutBtn');

    const adminSidebar = document.getElementById('adminSidebar');
    const adminHamburgerBtn = document.getElementById('adminHamburgerBtn');
    const adminTopbarHamburgerBtn = document.getElementById('adminTopbarHamburgerBtn');

    function hasValidSession() {
        return readSession(SESSION_KEYS.ADMIN_LOGGED) === 'true'
            && Boolean(readSession(SESSION_KEYS.ADMIN_TOKEN));
    }

    function checkSession() {
        if (hasValidSession()) {
            loginBackdrop.hidden = true;
            dashboardEl.hidden = false;
            onRenderAll();
            return;
        }
        removeSession(SESSION_KEYS.ADMIN_LOGGED);
        removeSession(SESSION_KEYS.ADMIN_TOKEN);
        loginBackdrop.hidden = false;
        dashboardEl.hidden = true;
    }

    window.addEventListener('intipalka:auth-expired', () => {
        checkSession();
        showAdminToast('Sesión expirada. Inicia sesión nuevamente.');
    });

    if (loginForm) {
        loginForm.addEventListener('submit', async e => {
            e.preventDefault();
            const user = document.getElementById('adminUser').value.trim();
            const pass = document.getElementById('adminPass').value.trim();

            if (!user || !pass) {
                loginError.textContent = 'Ingresa tu usuario y contraseña.';
                loginError.hidden = false;
                return;
            }

            try {
                const authUser = await IntipalkaApi.login(user, pass);
                writeSession(SESSION_KEYS.ADMIN_LOGGED, 'true');
                loginError.hidden = true;
                await IntipalkaApi.syncFromDatabase();
                checkSession();
                showAdminToast(`Bienvenido ${authUser.nombreCompleto || user} · PostgreSQL Conectado`);
            } catch (_) {
                loginError.textContent = IntipalkaApi.isOnline()
                    ? 'Credenciales incorrectas. Verifica tu usuario y contraseña.'
                    : 'No se pudo conectar con el servidor backend para autenticar.';
                loginError.hidden = false;
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            removeSession(SESSION_KEYS.ADMIN_LOGGED);
            removeSession(SESSION_KEYS.ADMIN_TOKEN);
            IntipalkaApi.logout().catch(() => {});
            checkSession();
        });
    }

    function toggleAdminHamburgerMenu() {
        if (window.innerWidth <= 960) {
            if (!adminSidebar) return;
            const isOpen = adminSidebar.classList.toggle('is-menu-open');
            if (adminHamburgerBtn) {
                adminHamburgerBtn.classList.toggle('is-active', isOpen);
                adminHamburgerBtn.setAttribute('aria-expanded', String(isOpen));
            }
            if (adminTopbarHamburgerBtn) {
                adminTopbarHamburgerBtn.classList.toggle('is-active', isOpen);
            }
            return;
        }

        if (!dashboardEl) return;
        const isCollapsed = dashboardEl.classList.toggle('is-sidebar-collapsed');
        if (adminTopbarHamburgerBtn) {
            adminTopbarHamburgerBtn.classList.toggle('is-active', !isCollapsed);
        }
    }

    if (adminHamburgerBtn) adminHamburgerBtn.addEventListener('click', toggleAdminHamburgerMenu);
    if (adminTopbarHamburgerBtn) adminTopbarHamburgerBtn.addEventListener('click', toggleAdminHamburgerMenu);

    const navBtns = qsa('.admin-nav-btn');
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            qsa('.admin-panel-section').forEach(sec => {
                sec.classList.toggle('is-visible', sec.id === `tab-${targetTab}`);
            });

            if (window.innerWidth <= 960 && adminSidebar?.classList.contains('is-menu-open')) {
                adminSidebar.classList.remove('is-menu-open');
                if (adminHamburgerBtn) {
                    adminHamburgerBtn.classList.remove('is-active');
                    adminHamburgerBtn.setAttribute('aria-expanded', 'false');
                }
            }
        });
    });

    const adminDarkBtn = document.getElementById('darkModeToggle');
    function syncAdminDarkIcon() {
        if (!adminDarkBtn) return;
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        clearChildren(adminDarkBtn);
        adminDarkBtn.appendChild(svgFromMarkup(isDark ? ADMIN_SVGS.sun : ADMIN_SVGS.moon));
    }
    if (adminDarkBtn) {
        syncAdminDarkIcon();
        adminDarkBtn.addEventListener('click', () => setTimeout(syncAdminDarkIcon, 10));
    }

    function applyHashTabSelection() {
        const hashTab = (window.location.hash || '').replace(/^#/, '').trim();
        if (!hashTab) return;
        const targetBtn = qs(`.admin-nav-btn[data-tab="${hashTab}"]`);
        if (targetBtn) targetBtn.click();
    }

    window.addEventListener('hashchange', applyHashTabSelection);

    const urlParams = new URLSearchParams(window.location.search);
    const wasValid = hasValidSession();
    checkSession();
    applyHashTabSelection();

    if (urlParams.get('autoprint') === 'reportes' && wasValid) {
        const repBtn = qs('.admin-nav-btn[data-tab="reportes"]');
        if (repBtn) repBtn.click();
        setTimeout(() => {
            onRenderAll();
            window.print();
        }, 700);
    }

    return { checkSession, hasValidSession };
}
