/**
 * HAMKHAN Interactive Notification Center
 * Persisted in localStorage with unread badge, mark-as-read, mark-all-read, and live triggers.
 */
(function () {
    const STORAGE_KEY = 'hamkhan_notifications_v1';

    function getSeedNotifications() {
        return [
            {
                id: 'n-101',
                userId: 1,
                type: 'comment',
                titleFa: 'نظر علمی جدید از رضا حسینی',
                titleEn: 'New comment from Reza Hosseini',
                bodyFa: 'رضا حسینی روی مقاله «Attention Is All You Need» در بخش معماری انکودر نظر ثبت کرد.',
                bodyEn: 'Reza Hosseini commented on "Attention Is All You Need" in the Encoder Architecture section.',
                href: '/Sharing/Feedback',
                createdAt: '2026-11-20T14:30:00Z',
                isRead: false
            },
            {
                id: 'n-102',
                userId: 1,
                type: 'review',
                titleFa: 'ارزیابی سه‌معیاره ثبت شد',
                titleEn: '3-Criteria Review Submitted',
                bodyFa: 'مهدی نادری ارزیابی علمی مقاله اشتراکی شما را با میانگین ۴.۶۷ ثبت کرد.',
                bodyEn: 'Dr. Atieh Naderi submitted a scientific review with a 4.67 average score.',
                href: '/Sharing/Feedback',
                createdAt: '2026-11-19T10:15:00Z',
                isRead: false
            },
            {
                id: 'n-103',
                userId: 1,
                type: 'share',
                titleFa: 'اشتراک‌گذاری جدید با شما',
                titleEn: 'New Article Shared With You',
                bodyFa: 'رضا حسینی مقاله «Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks» را با شما به اشتراک گذاشت.',
                bodyEn: 'Reza Hosseini shared "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks" with you.',
                href: '/Sharing/SharedWithMe',
                createdAt: '2026-11-18T16:45:00Z',
                isRead: true
            },
            {
                id: 'n-201',
                userId: 3,
                type: 'share',
                titleFa: 'اشتراک‌گذاری جدید از امیررضا کاظمی',
                titleEn: 'New Share from Amirreza Kazemi',
                bodyFa: 'امیررضا کاظمی مقاله «Attention Is All You Need» را با مجوز مشاهده خلاصه و ثبت نظر با شما به اشتراک گذاشت.',
                bodyEn: 'Amirreza Kazemi shared "Attention Is All You Need" with summary and commenting access.',
                href: '/Sharing/SharedWithMe',
                createdAt: '2026-11-20T11:20:00Z',
                isRead: false
            },
            {
                id: 'n-301',
                userId: 2,
                type: 'system',
                titleFa: 'گزارش هفتگی سامانه آماده است',
                titleEn: 'Weekly Platform Report Ready',
                bodyFa: 'آمار تجمیعی ۱۶ مقاله مرجع و تعاملات علمی هفته جاری در بخش گزارش‌های تحلیلی به‌روزرسانی شد.',
                bodyEn: 'Aggregated stats for 16 reference articles and weekly interactions are now updated in Reports.',
                href: '/Admin/Reports',
                createdAt: '2026-11-20T08:00:00Z',
                isRead: false
            }
        ];
    }

    function loadAll() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (e) { /* ignore */ }
        const seed = getSeedNotifications();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
    }

    function saveAll(list) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch (e) { /* ignore */ }
    }

    function reset() {
        const seed = getSeedNotifications();
        saveAll(seed);
        render();
    }

    function getForUser(userId) {
        return loadAll()
            .filter(n => n.userId === Number(userId))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    function push({ userId, type = 'system', titleFa, titleEn, bodyFa, bodyEn, href = '#' }) {
        const list = loadAll();
        list.unshift({
            id: 'n-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            userId: Number(userId),
            type,
            titleFa: titleFa || titleEn || 'اعلان جدید',
            titleEn: titleEn || titleFa || 'New Notification',
            bodyFa: bodyFa || bodyEn || '',
            bodyEn: bodyEn || bodyFa || '',
            href,
            createdAt: new Date().toISOString(),
            isRead: false
        });
        saveAll(list.slice(0, 60));
        render();
    }

    function markRead(id) {
        const list = loadAll();
        const item = list.find(n => n.id === id);
        if (item) {
            item.isRead = true;
            saveAll(list);
            render();
        }
    }

    function markAllRead(userId) {
        const list = loadAll();
        list.forEach(n => {
            if (n.userId === Number(userId)) n.isRead = true;
        });
        saveAll(list);
        render();
    }

    let currentUser = null;

    function render() {
        const badge = document.getElementById('hkNotifBadge');
        const listEl = document.getElementById('hkNotifList');
        const countLbl = document.getElementById('hkNotifCountLabel');
        if (!badge || !listEl || !currentUser) return;

        const lang = window.HamkhanI18n ? HamkhanI18n.getLang() : 'fa';
        const items = getForUser(currentUser.userId);
        const unread = items.filter(n => !n.isRead).length;

        if (unread > 0) {
            badge.textContent = lang === 'fa' && window.HamkhanUI ? HamkhanUI.toPersianDigits(unread) : String(unread);
            badge.classList.remove('d-none');
        } else {
            badge.classList.add('d-none');
        }

        if (countLbl) {
            const unreadStr = lang === 'fa' && window.HamkhanUI ? HamkhanUI.toPersianDigits(unread) : String(unread);
            countLbl.textContent = `${unreadStr} ${window.HamkhanI18n ? HamkhanI18n.t('notif_unread_suffix') : 'خوانده‌نشده'}`;
        }

        if (!items.length) {
            listEl.innerHTML = `<div class="hk-notif-empty">${window.HamkhanI18n ? HamkhanI18n.t('notif_empty') : 'اعلان جدیدی وجود ندارد.'}</div>`;
            return;
        }

        listEl.innerHTML = items.slice(0, 8).map(n => {
            const title = lang === 'en' ? n.titleEn : n.titleFa;
            const body = lang === 'en' ? n.bodyEn : n.bodyFa;
            const esc = window.HamkhanUI ? HamkhanUI.escapeHtml : (s => s);
            const dateStr = (() => {
                try {
                    const d = new Date(n.createdAt);
                    return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'fa-IR', { month: 'short', day: 'numeric' });
                } catch (e) { return ''; }
            })();
            return `
                <div class="hk-notif-item ${n.isRead ? 'read' : 'unread'}" data-notif-id="${esc(n.id)}" data-notif-href="${esc(n.href)}">
                    <div class="hk-notif-dot" aria-hidden="true"></div>
                    <div class="hk-notif-content">
                        <div class="hk-notif-item-title">${esc(title)}</div>
                        <div class="hk-notif-item-body">${esc(body)}</div>
                        <div class="hk-notif-item-time">${esc(dateStr)}</div>
                    </div>
                </div>`;
        }).join('');

        listEl.querySelectorAll('.hk-notif-item').forEach(el => {
            el.addEventListener('click', () => {
                const id = el.getAttribute('data-notif-id');
                const href = el.getAttribute('data-notif-href');
                markRead(id);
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

        render();

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = dropdown.classList.toggle('open');
            btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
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

        markAllBtn?.addEventListener('click', () => {
            if (currentUser) markAllRead(currentUser.userId);
        });

        document.addEventListener('hamkhan:langchange', render);
    }

    window.HamkhanNotifications = { init, push, markRead, markAllRead, getForUser, reset, render };
})();
