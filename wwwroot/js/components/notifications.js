/**
 * HAMKHAN Server-Backed Notification Center (Phase 3 — Server API Only)
 */
(function () {
    let currentUser = null;
    let itemsCache = [];

    async function refresh() {
        if (!currentUser || !window.ApiService) return;
        const res = await window.ApiService.getNotifications();
        if (res.ok && Array.isArray(res.data)) {
            itemsCache = res.data;
            render();
        }
    }

    function render() {
        const badge = document.getElementById('hkNotifBadge');
        const listEl = document.getElementById('hkNotifList');
        const countLbl = document.getElementById('hkNotifCountLabel');
        if (!badge || !listEl || !currentUser) return;

        const items = itemsCache;
        const unread = items.filter(n => !n.isRead).length;
        const toFa = window.HamkhanUI ? HamkhanUI.toPersianDigits : (s => String(s));

        if (unread > 0) {
            badge.textContent = toFa(unread);
            badge.classList.remove('d-none');
        } else {
            badge.classList.add('d-none');
        }

        if (countLbl) {
            countLbl.textContent = `${toFa(unread)} خوانده‌نشده`;
        }

        if (!items.length) {
            listEl.innerHTML = '<div class="hk-notif-empty">اعلان جدیدی وجود ندارد.</div>';
            return;
        }

        const esc = window.HamkhanUI ? HamkhanUI.escapeHtml : (s => s);
        listEl.innerHTML = items.slice(0, 10).map(n => {
            const fmt = window.HamkhanMessages
                ? HamkhanMessages.formatNotification(n)
                : { title: 'اعلان جدید', body: n.subjectTitle || '' };
            const dateStr = (() => {
                try {
                    return new Date(n.createdAt).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' });
                } catch (e) { return ''; }
            })();
            return `
                <div class="hk-notif-item ${n.isRead ? 'read' : 'unread'}" data-notif-id="${esc(n.id)}" data-notif-href="${esc(n.href || '#')}">
                    <div class="hk-notif-dot" aria-hidden="true"></div>
                    <div class="hk-notif-content">
                        <div class="hk-notif-item-title">${esc(fmt.title)}</div>
                        <div class="hk-notif-item-body">${esc(fmt.body)}</div>
                        <div class="hk-notif-item-time">${esc(dateStr)}</div>
                    </div>
                </div>`;
        }).join('');

        listEl.querySelectorAll('.hk-notif-item').forEach(el => {
            el.addEventListener('click', async () => {
                const id = el.getAttribute('data-notif-id');
                const href = el.getAttribute('data-notif-href');
                await window.ApiService.markNotificationRead(id);
                const item = itemsCache.find(x => x.id === id);
                if (item) item.isRead = true;
                render();
                if (href && href !== '#' && !href.startsWith('javascript:')) {
                    window.location.href = href;
                }
            });
        });
    }

    function init(user) {
        currentUser = user;
        const btn = document.getElementById('hkNotifBtn');
        const dropdown = document.getElementById('hkNotifDropdown');
        const markAllBtn = document.getElementById('hkNotifMarkAllBtn');
        if (!btn || !dropdown) return;

        refresh();

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = dropdown.classList.toggle('open');
            btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            if (isOpen) refresh();
        });

        dropdown.addEventListener('click', (e) => e.stopPropagation());

        document.addEventListener('click', () => {
            dropdown.classList.remove('open');
            btn.setAttribute('aria-expanded', 'false');
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                dropdown.classList.remove('open');
                btn.setAttribute('aria-expanded', 'false');
            }
        });

        markAllBtn?.addEventListener('click', async () => {
            if (!currentUser) return;
            const res = await window.ApiService.markAllNotificationsRead();
            if (res.ok) {
                itemsCache.forEach(n => { n.isRead = true; });
                render();
            }
        });
    }

    window.HamkhanNotifications = { init, refresh, render };
})();
