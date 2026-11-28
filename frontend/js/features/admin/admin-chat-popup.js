/* ============================================================
   features/admin/admin-chat-popup.js  –  Ventana Aparte Chat Box
   Construye el pop-up mediante DOM seguro (sin document.write) y
   envía mensajes autenticados a través de IntipalkaApi.
   ============================================================ */

import { IntipalkaApi } from '../../core/api-client.js';
import { STORAGE_KEYS } from '../../core/storage.js';
import { getLiveChatMessages, showAdminToast } from './admin-shared.js';

const POPUP_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #faf6f1; color: #2b1d1e; display: flex; flex-direction: column; height: 100vh; }
  header { background: linear-gradient(135deg, #580f1b 0%, #85182a 100%); color: #fff; padding: 16px 18px; border-bottom: 3px solid #e5b382; }
  header h1 { font-family: 'Fraunces', Georgia, serif; font-size: 1.05rem; }
  header small { font-size: 0.74rem; color: #f3dec8; display: flex; align-items: center; gap: 6px; margin-top: 2px; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #34d399; display: inline-block; }
  .quick-bar { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 14px; background: #f3ebe1; border-bottom: 1px solid #e2d3c3; }
  .chip { padding: 5px 10px; border-radius: 999px; border: 1px solid #d4bea7; background: #fff; color: #580f1b; font-size: 0.73rem; font-weight: 700; cursor: pointer; }
  .chip:hover { background: #85182a; color: #fff; border-color: #85182a; }
  #feed { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
  .msg { max-width: 84%; padding: 10px 13px; border-radius: 12px; font-size: 0.83rem; line-height: 1.45; }
  .msg-meta { display: flex; justify-content: space-between; gap: 10px; font-size: 0.69rem; opacity: 0.85; margin-bottom: 4px; }
  .is-client { align-self: flex-start; background: #fff3cd; border: 1.5px solid #f5c26b; color: #4a3208; }
  .is-bot { align-self: flex-end; background: #eee5dc; border: 1px solid #dfd1c2; color: #4a3537; }
  .is-admin { align-self: flex-end; background: #85182a; color: #fff; }
  form { display: flex; gap: 8px; padding: 12px 14px; background: #fff; border-top: 1px solid #e2d3c3; }
  input { flex: 1; padding: 10px 14px; border-radius: 999px; border: 1.5px solid #d5c3b2; font-family: inherit; font-size: 0.84rem; outline: none; }
  input:focus { border-color: #85182a; }
  button[type="submit"] { padding: 10px 18px; border-radius: 999px; border: none; background: #85182a; color: #fff; font-weight: 700; font-size: 0.82rem; cursor: pointer; }
  button[type="submit"]:hover { background: #580f1b; }
`;

const QUICK_REPLIES = [
    { label: '👋 Saludo', text: '¡Hola! Te saluda el Administrador en vivo. ¿En qué puedo ayudarte?' },
    { label: '🍳 En cocina', text: 'Tu pedido ya está en cocina y saldrá muy pronto. 🍳' },
    { label: '✔ Reserva OK', text: '¡Tu reserva de mesa está confirmada! Te esperamos. 🍷' },
    { label: '🎟️ Cupón 15%', text: 'Usa el cupón INTIPALKA15 para 15% de descuento. 🎟️' }
];

function renderFeedIntoPopup(doc, feedEl) {
    if (!feedEl) return;
    while (feedEl.firstChild) feedEl.removeChild(feedEl.firstChild);

    getLiveChatMessages().forEach(m => {
        const cls = m.sender === 'client' ? 'is-client' : (m.sender === 'admin' ? 'is-admin' : 'is-bot');
        const msgBox = doc.createElement('div');
        msgBox.className = `msg ${cls}`;

        const meta = doc.createElement('div');
        meta.className = 'msg-meta';
        const authorEl = doc.createElement('strong');
        authorEl.textContent = m.author || 'Usuario';
        const timeEl = doc.createElement('span');
        timeEl.textContent = m.time || '';
        meta.append(authorEl, timeEl);

        const bodyEl = doc.createElement('div');
        bodyEl.textContent = m.text || '';

        msgBox.append(meta, bodyEl);
        feedEl.appendChild(msgBox);
    });

    feedEl.scrollTop = feedEl.scrollHeight;
}

export function openAdminChatStandaloneWindow({ onSendMessage }) {
    const popup = window.open('', 'IntipalkaAdminChatWindow', 'width=440,height=640,resizable=yes,scrollbars=yes');
    if (!popup) {
        showAdminToast('Permite las ventanas emergentes en tu navegador para abrir la ventana aparte');
        return;
    }

    const doc = popup.document;
    doc.title = 'Chat Box en Vivo — Administrador | El Intipalka';
    while (doc.head.firstChild) doc.head.removeChild(doc.head.firstChild);
    while (doc.body.firstChild) doc.body.removeChild(doc.body.firstChild);

    const styleEl = doc.createElement('style');
    styleEl.textContent = POPUP_STYLES;
    doc.head.appendChild(styleEl);

    const header = doc.createElement('header');
    const titleEl = doc.createElement('h1');
    titleEl.textContent = '👨‍💼 Chat Box — El Intipalka';
    const subEl = doc.createElement('small');
    const dotEl = doc.createElement('span');
    dotEl.className = 'dot';
    subEl.append(dotEl, doc.createTextNode(' Ventana Aparte del Administrador (En Vivo)'));
    header.append(titleEl, subEl);

    const quickBar = doc.createElement('div');
    quickBar.className = 'quick-bar';
    QUICK_REPLIES.forEach(item => {
        const chip = doc.createElement('button');
        chip.type = 'button';
        chip.className = 'chip';
        chip.textContent = item.label;
        chip.addEventListener('click', () => handleSend(item.text));
        quickBar.appendChild(chip);
    });

    const feedEl = doc.createElement('div');
    feedEl.id = 'feed';

    const form = doc.createElement('form');
    const input = doc.createElement('input');
    input.type = 'text';
    input.placeholder = 'Escribe al cliente en tiempo real...';
    input.autocomplete = 'off';
    input.required = true;
    const submitBtn = doc.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.textContent = 'Enviar ↗';
    form.append(input, submitBtn);

    doc.body.append(header, quickBar, feedEl, form);

    function handleSend(rawText) {
        const text = (rawText || '').trim();
        if (!text) return;
        onSendMessage(text);
        renderFeedIntoPopup(doc, feedEl);
    }

    form.addEventListener('submit', e => {
        e.preventDefault();
        handleSend(input.value);
        input.value = '';
        input.focus();
    });

    const onSync = () => {
        if (!popup.closed) renderFeedIntoPopup(doc, feedEl);
    };
    const onStorage = e => {
        if (!e.key || e.key === STORAGE_KEYS.LIVE_CHAT) onSync();
    };

    window.addEventListener('intipalka:db-sync', onSync);
    window.addEventListener('storage', onStorage);
    popup.addEventListener('beforeunload', () => {
        window.removeEventListener('intipalka:db-sync', onSync);
        window.removeEventListener('storage', onStorage);
    });

    renderFeedIntoPopup(doc, feedEl);
    IntipalkaApi.syncFromDatabase().catch(() => {});
    popup.focus();
}
