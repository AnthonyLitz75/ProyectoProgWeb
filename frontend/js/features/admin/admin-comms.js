/* ============================================================
   features/admin/admin-comms.js  –  Mensajes, Reseñas y Chat Box
   ============================================================ */

import { qsa, clearChildren, el, svgFromMarkup } from '../../core/dom.js';
import { STORAGE_KEYS, removeStorage } from '../../core/storage.js';
import { IntipalkaApi } from '../../core/api-client.js';
import { openAdminChatStandaloneWindow } from './admin-chat-popup.js';
import {
    ADMIN_SVGS,
    showAdminToast,
    getMessages,
    saveMessages,
    getLiveChatMessages,
    saveLiveChatMessages
} from './admin-shared.js';
import { initReviewsModule } from './admin-reviews.js';

function renderChatList(container, list, classResolver) {
    clearChildren(container);
    list.forEach(m => {
        container.appendChild(
            el('div', { className: classResolver(m) },
                el('div', { className: container.id === 'adminLiveChatFeed' ? 'admin-livechat-meta' : 'inti-chat-bubble-meta' },
                    el('strong', { textContent: m.author || 'Usuario' }),
                    ' ',
                    el('span', { textContent: m.time || '' })
                ),
                el('p', { textContent: m.text || '' })
            )
        );
    });
    container.scrollTop = container.scrollHeight;
}

export function initCommsModule({ onRenderAll }) {
    const msgsListEl = document.getElementById('adminMessagesList');
    const { renderReviewsSection } = initReviewsModule();

    function renderAdminLiveChat() {
        const feedEl = document.getElementById('adminLiveChatFeed');
        const floatFeedEl = document.getElementById('adminFloatChatFeed');
        const navBadgeEl = document.getElementById('navBadgeChatbox');

        const list = getLiveChatMessages();
        if (navBadgeEl) {
            const clientCount = list.filter(m => m.sender === 'client').length;
            navBadgeEl.textContent = clientCount > 0 ? clientCount : list.length;
        }

        if (feedEl) {
            renderChatList(feedEl, list, m => {
                const roleClass = m.sender === 'client' ? 'is-client' : (m.sender === 'admin' ? 'is-admin' : 'is-bot');
                return `admin-livechat-msg ${roleClass}`;
            });
        }

        if (floatFeedEl) {
            renderChatList(floatFeedEl, list, m => {
                const bubbleClass = m.sender === 'client'
                    ? 'inti-chat-bubble--bot'
                    : (m.sender === 'admin' ? 'inti-chat-bubble--client' : 'inti-chat-bubble--admin');
                return `inti-chat-bubble ${bubbleClass}`;
            });
        }
    }

    function renderMessagesSection(msgList) {
        if (!msgsListEl) return;
        clearChildren(msgsListEl);

        if (msgList.length === 0) {
            msgsListEl.appendChild(
                el('p', { className: 'admin-empty-msg', textContent: 'No hay mensajes ni consultas de clientes por el momento.' })
            );
            renderReviewsSection();
            renderAdminLiveChat();
            return;
        }

        msgList.forEach(msg => {
            const isReplied = msg.status === 'Respondido';
            const toggleReplyBtn = el('button', {
                type: 'button',
                className: `admin-stage-btn ${isReplied ? 'is-current' : ''}`,
                textContent: '✔ Marcar como Respondido'
            });
            const mailLink = el('a', {
                href: `mailto:${encodeURIComponent(msg.email || '')}?subject=${encodeURIComponent(`Respuesta de El Intipalka (${msg.id || ''})`)}`,
                className: 'admin-stage-btn',
                style: { textDecoration: 'none' }
            }, svgFromMarkup(ADMIN_SVGS.mail), ' Responder al correo');
            const deleteBtn = el('button', {
                type: 'button',
                className: 'admin-stage-btn res-act-cancel'
            }, svgFromMarkup(ADMIN_SVGS.trash), ' Eliminar');

            const card = el('article', { className: `admin-order-card ${isReplied ? 'stage-3' : ''}` },
                el('div', { className: 'admin-order-top' },
                    el('div', {},
                        el('span', { className: 'admin-order-code', textContent: msg.id || '#MSJ' }),
                        el('strong', { className: 'admin-order-client' }, svgFromMarkup(ADMIN_SVGS.user), ` ${msg.name || ''}`),
                        el('span', { className: 'admin-order-time' },
                            svgFromMarkup(ADMIN_SVGS.mail),
                            ` ${msg.email || ''} · `,
                            svgFromMarkup(ADMIN_SVGS.clock),
                            ` ${msg.createdAt || 'Hoy'}`
                        )
                    ),
                    el('div', { className: 'admin-order-right' },
                        el('span', {
                            className: `admin-status-badge ${isReplied ? 'is-available' : 'is-soldout'}`,
                            textContent: isReplied ? '✔ Respondido' : '● Pendiente de respuesta'
                        })
                    )
                ),
                el('div', {
                    className: 'admin-order-items',
                    style: { marginBottom: '12px', lineHeight: '1.55' },
                    textContent: `"${msg.message || ''}"`
                }),
                el('div', { className: 'admin-order-footer' },
                    el('span', { className: 'admin-stage-label', textContent: 'Gestionar consulta:' }),
                    el('div', { className: 'admin-stage-group' }, toggleReplyBtn, mailLink, deleteBtn)
                )
            );

            toggleReplyBtn.addEventListener('click', () => {
                const list = getMessages();
                const target = list.find(m => m.id === msg.id);
                if (!target) return;
                target.status = target.status === 'Respondido' ? 'Pendiente' : 'Respondido';
                saveMessages(list);
                IntipalkaApi.toggleContactMessage(msg.id).catch(err => {
                    showAdminToast(err?.message || `Error al actualizar consulta ${msg.id}`);
                    IntipalkaApi.syncFromDatabase();
                });
                onRenderAll();
                showAdminToast(`Consulta ${msg.id} marcada como: ${target.status}`);
            });

            deleteBtn.addEventListener('click', () => {
                if (card.parentNode === msgsListEl) msgsListEl.removeChild(card);
                saveMessages(getMessages().filter(m => m.id !== msg.id));
                IntipalkaApi.deleteContactMessage(msg.id).catch(err => {
                    showAdminToast(err?.message || `Error al eliminar consulta ${msg.id}`);
                    IntipalkaApi.syncFromDatabase();
                });
                onRenderAll();
                showAdminToast(`Consulta de ${msg.name} eliminada`);
            });

            msgsListEl.appendChild(card);
        });

        renderReviewsSection();
        renderAdminLiveChat();
    }

    function sendAdminLiveMessage(text) {
        const clean = (text || '').trim();
        if (!clean) return;
        const nowStr = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
        const list = getLiveChatMessages();
        list.push({
            id: `msg-${Date.now()}`,
            sender: 'admin',
            author: '👨‍💼 Administrador En Vivo',
            text: clean,
            time: nowStr
        });
        saveLiveChatMessages(list);
        IntipalkaApi.sendChatMessage('admin', '👨‍💼 Administrador En Vivo', clean)
            .then(() => IntipalkaApi.syncFromDatabase())
            .catch(err => {
                showAdminToast(err?.message || 'Error al enviar mensaje de chat al servidor');
                IntipalkaApi.syncFromDatabase();
            });
        renderAdminLiveChat();
        showAdminToast('Respuesta enviada al Chat Box del cliente en tiempo real');
    }

    function bindChatForm(formId, inputId) {
        const form = document.getElementById(formId);
        if (!form) return;
        form.addEventListener('submit', e => {
            e.preventDefault();
            const input = document.getElementById(inputId);
            const text = input ? input.value.trim() : '';
            if (!text) return;
            input.value = '';
            sendAdminLiveMessage(text);
        });
    }

    bindChatForm('adminLiveChatForm', 'adminLiveChatInput');
    bindChatForm('adminFloatChatForm', 'adminFloatChatInput');

    qsa('[data-admin-reply]').forEach(chip => {
        chip.addEventListener('click', () => {
            const replyText = chip.getAttribute('data-admin-reply');
            if (replyText) sendAdminLiveMessage(replyText);
        });
    });

    const adminFloatChatFab = document.getElementById('adminFloatChatFab');
    const adminFloatChatWindow = document.getElementById('adminFloatChatWindow');
    const adminFloatChatClose = document.getElementById('adminFloatChatClose');

    if (adminFloatChatFab && adminFloatChatWindow) {
        adminFloatChatFab.addEventListener('click', () => {
            const willOpen = adminFloatChatWindow.hidden;
            adminFloatChatWindow.hidden = !willOpen;
            adminFloatChatFab.setAttribute('aria-expanded', String(willOpen));
            if (willOpen) renderAdminLiveChat();
        });
    }
    if (adminFloatChatClose && adminFloatChatWindow) {
        adminFloatChatClose.addEventListener('click', () => {
            adminFloatChatWindow.hidden = true;
            adminFloatChatFab?.setAttribute('aria-expanded', 'false');
        });
    }

    const openPopup = () => openAdminChatStandaloneWindow({ onSendMessage: sendAdminLiveMessage });
    document.getElementById('adminOpenChatPopupBtn')?.addEventListener('click', openPopup);
    document.getElementById('adminFloatPopoutBtn')?.addEventListener('click', openPopup);

    document.getElementById('adminClearLiveChatBtn')?.addEventListener('click', () => {
        removeStorage(STORAGE_KEYS.LIVE_CHAT);
        IntipalkaApi.clearChat()
            .then(() => IntipalkaApi.syncFromDatabase())
            .catch(err => showAdminToast(err?.message || 'Error al reiniciar el Chat Box en el servidor'));
        renderAdminLiveChat();
        showAdminToast('Historial de Chat Box reiniciado');
    });

    return { renderMessagesSection, renderReviewsSection, renderAdminLiveChat };
}
