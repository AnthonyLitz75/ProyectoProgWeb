/* ==========================================================================
   core/dom.js  –  Utilidades compartidas del DOM y sanitización XSS
   ========================================================================== */

export function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function sanitizeImageUrl(url, fallback = 'assets/images/comida_1.jpg') {
    const raw = String(url ?? '').trim();
    if (!raw) return fallback;
    if (/^(assets\/|https?:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(raw)) {
        return raw;
    }
    return fallback;
}

export function slugifyDishName(name) {
    return String(name ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
}

export function qs(selector, root = document) {
    return root ? root.querySelector(selector) : null;
}

export function qsa(selector, root = document) {
    return root ? [...root.querySelectorAll(selector)] : [];
}

export function onDomReady(fn) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fn);
    } else {
        fn();
    }
}

export function clearChildren(node) {
    if (!node) return;
    while (node.firstChild) {
        node.removeChild(node.firstChild);
    }
}

/**
 * Crea un nodo DOM de forma segura usando textContent para cadenas.
 */
export function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    if (attrs && typeof attrs === 'object') {
        Object.entries(attrs).forEach(([key, val]) => {
            if (val === undefined || val === null || val === false) return;
            if (key === 'className') {
                node.className = String(val);
            } else if (key === 'textContent') {
                node.textContent = String(val);
            } else if (key === 'dataset' && typeof val === 'object') {
                Object.entries(val).forEach(([dk, dv]) => {
                    if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
                });
            } else if (key === 'style' && typeof val === 'object') {
                Object.assign(node.style, val);
            } else if (key.startsWith('on') && typeof val === 'function') {
                node.addEventListener(key.slice(2).toLowerCase(), val);
            } else if (key in node && typeof val === 'boolean') {
                node[key] = val;
            } else {
                node.setAttribute(key, val === true ? '' : String(val));
            }
        });
    }
    children.flat(Infinity).forEach(child => {
        if (child === null || child === undefined || child === false) return;
        if (child instanceof Node) {
            node.appendChild(child);
        } else {
            node.appendChild(document.createTextNode(String(child)));
        }
    });
    return node;
}

/**
 * Parsea de forma segura un SVG estático mediante DOMParser (sin innerHTML).
 */
export function svgFromMarkup(markup) {
    const raw = String(markup ?? '').trim();
    const withNs = raw.includes('xmlns=')
        ? raw
        : raw.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const doc = new DOMParser().parseFromString(withNs, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() === 'parsererror') {
        return document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    }
    return document.importNode(root, true);
}
