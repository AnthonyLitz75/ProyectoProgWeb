/* ============================================================
   components/chat-widget.js  –  Asistente Virtual & Chat en Vivo
   Burbuja flotante en todas las páginas públicas, sincronizada con Admin.
   ============================================================ */

import { qs, qsa, clearChildren, el } from '../core/dom.js';
import { STORAGE_KEYS, readJson, writeJson } from '../core/storage.js';
import { IntipalkaApi } from '../core/api-client.js';

const WELCOME_MESSAGES = [
    {
        sender: 'bot',
        author: 'Asistente El Intipalka',
        text: '¡Bienvenido a El Intipalka! 🍷 Soy tu asistente virtual y también estoy conectado en vivo con Administración. ¿En qué puedo ayudarte hoy?',
        time: 'Ahora'
    }
];

function getAutoBotReply(userText) {
    const lower = userText.toLowerCase();
    if (lower.includes('plato') || lower.includes('recomend') || lower.includes('carta') || lower.includes('comer')) {
        return 'Te recomendamos nuestro plato estrella: Lomo Saltado al Pisco (S/ 62.00) o como entrada el Ceviche Clásico (S/ 48.00). Puedes personalizarlos en la sección Carta.';
    }
    if (lower.includes('vino') || lower.includes('marida') || lower.includes('pisco') || lower.includes('copa')) {
        return 'Para carnes rojas sugerimos Intipalka Tannat o Malbec Reserva; para pescados y mariscos, nuestro Sauvignon Blanc bien frío.';
    }
    if (lower.includes('cupon') || lower.includes('cupón') || lower.includes('descuento') || lower.includes('promo')) {
        return '¡Claro! Usa el cupón INTIPALKA15 en tu carrito de compras para obtener 15% de descuento, o VALLE10 para descontar S/ 10.00.';
    }
    if (lower.includes('horario') || lower.includes('ubicacion') || lower.includes('ubicación') || lower.includes('direccion') || lower.includes('donde')) {
        return 'Atendemos de Lunes a Viernes (8:00 am – 5:30 pm) y Sábados (9:00 am – 1:00 pm) en Carretera San José de los Molinos Km 11, Ica.';
    }
    if (lower.includes('reserva') || lower.includes('mesa')) {
        return 'Puedes reservar tu mesa en la sección Reservar eligiendo Terraza Viñedos, Salón Principal o Cava Privada. Recibirás tu comprobante #INT al instante.';
    }
    return '✔ Hemos enviado tu mensaje en tiempo real al Panel de Administrador. Un encargado te responderá por esta misma ventana en breves instantes.';
}

/**
 * Monta el widget flotante de Chat en Vivo en páginas de clientes (no en admin).
 */
export function initClientChatWidget() {
    if (document.body.classList.contains('admin-body')) return;
    if (document.getElementById('intiChatFab')) return;

    const isMenuPage = Boolean(qs('.menu-container'));

    function getChatHistory() {
        const parsed = readJson(STORAGE_KEYS.LIVE_CHAT, null);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        writeJson(STORAGE_KEYS.LIVE_CHAT, WELCOME_MESSAGES);
        return [...WELCOME_MESSAGES];
    }

    function saveChatHistory(list) {
        writeJson(STORAGE_KEYS.LIVE_CHAT, list);
    }

    const chatWidget = document.createElement('div');
    chatWidget.className = `inti-chat-widget ${isMenuPage ? 'inti-chat--left' : 'inti-chat--right'}`;
    chatWidget.innerHTML = `
        <button type="button" class="inti-chat-fab" id="intiChatFab" aria-label="Abrir chat de atención El Intipalka">
            <span class="inti-chat-fab-icon">💬</span>
            <span class="inti-chat-fab-label">Chat en Vivo</span>
            <span class="inti-chat-fab-dot"></span>
        </button>

        <div class="inti-chat-window" id="intiChatWindow" hidden role="dialog" aria-label="Chat de atención El Intipalka">
            <div class="inti-chat-header">
                <div class="inti-chat-header-info">
                    <img src="assets/icons/logo-intipalka.svg" alt="" width="28" height="28">
                    <div>
                        <strong>Asistente &amp; Chat en Vivo</strong>
                        <span><i class="inti-chat-online-dot"></i> Conectado con Administración</span>
                    </div>
                </div>
                <button type="button" class="inti-chat-close" id="intiChatClose" aria-label="Cerrar chat">×</button>
            </div>

            <div class="inti-chat-quick-bar" id="intiChatQuickBar">
                <button type="button" class="inti-quick-chip" data-q="¿Cuál es el plato recomendado de la casa?">🍽️ Plato recomendado</button>
                <button type="button" class="inti-quick-chip" data-q="¿Qué vino me recomiendan para maridar?">🍷 Maridaje</button>
                <button type="button" class="inti-quick-chip" data-q="¿Tienen algún cupón de descuento activo?">🎟️ Cupón 15% OFF</button>
                <button type="button" class="inti-quick-chip" data-q="¿Cuáles son los horarios y ubicación?">🕒 Horarios</button>
            </div>

            <div class="inti-chat-messages" id="intiChatMessages"></div>

            <form class="inti-chat-form" id="intiChatForm" novalidate>
                <input type="text" id="intiChatInput" placeholder="Escribe tu mensaje aquí..." autocomplete="off" required>
                <button type="submit" aria-label="Enviar mensaje">➤</button>
            </form>
        </div>
    `;
    document.body.appendChild(chatWidget);

    const chatFab = qs('#intiChatFab', chatWidget);
    const chatWindow = qs('#intiChatWindow', chatWidget);
    const chatClose = qs('#intiChatClose', chatWidget);
    const chatMsgsEl = qs('#intiChatMessages', chatWidget);
    const chatForm = qs('#intiChatForm', chatWidget);
    const chatInput = qs('#intiChatInput', chatWidget);
    const quickChips = qsa('.inti-quick-chip', chatWidget);

    function renderChatMessages() {
        clearChildren(chatMsgsEl);
        const history = getChatHistory();
        history.forEach(msg => {
            const safeSender = ['client', 'admin', 'bot'].includes(msg.sender) ? msg.sender : 'bot';
            const bubble = el('div', { className: `inti-chat-bubble inti-chat-bubble--${safeSender}` },
                el('div', { className: 'inti-chat-author' },
                    `${msg.author || 'El Intipalka'} · `,
                    el('span', { textContent: msg.time || 'Hoy' })
                ),
                el('div', { className: 'inti-chat-text', textContent: msg.text || '' })
            );
            chatMsgsEl.appendChild(bubble);
        });
        chatMsgsEl.scrollTop = chatMsgsEl.scrollHeight;
    }

    function sendClientChatMessage(text) {
        const clean = (text || '').trim();
        if (!clean) return;
        const nowStr = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
        const history = getChatHistory();

        history.push({
            sender: 'client',
            author: 'Tú (Cliente)',
            text: clean,
            time: nowStr
        });
        saveChatHistory(history);
        renderChatMessages();

        const botReplyText = getAutoBotReply(clean);
        IntipalkaApi.sendChatMessage('client', 'Cliente Web', clean)
            .then(() => IntipalkaApi.sendChatMessage('bot', 'Asistente El Intipalka', botReplyText))
            .then(() => IntipalkaApi.syncFromDatabase())
            .catch(() => {});

        setTimeout(() => {
            const updated = getChatHistory();
            updated.push({
                sender: 'bot',
                author: 'Asistente El Intipalka',
                text: botReplyText,
                time: nowStr
            });
            saveChatHistory(updated);
            renderChatMessages();
        }, 450);
    }

    chatFab.addEventListener('click', () => {
        chatWindow.hidden = !chatWindow.hidden;
        if (!chatWindow.hidden) {
            renderChatMessages();
            chatInput.focus();
        }
    });

    chatClose.addEventListener('click', () => {
        chatWindow.hidden = true;
    });

    chatForm.addEventListener('submit', e => {
        e.preventDefault();
        const val = chatInput.value;
        chatInput.value = '';
        sendClientChatMessage(val);
    });

    quickChips.forEach(chip => {
        chip.addEventListener('click', () => {
            sendClientChatMessage(chip.dataset.q);
        });
    });

    window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEYS.LIVE_CHAT || e.key === STORAGE_KEYS.DB_SYNC_EVENT) {
            renderChatMessages();
        }
    });
}
