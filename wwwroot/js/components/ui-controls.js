/**
 * HAMKHAN UI Controls — Toasts, Confirmation Modal, Persian Formatting & Escaping
 */
(function () {
    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function toPersianDigits(val) {
        const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        return String(val ?? '').replace(/\d/g, d => map[Number(d)]);
    }

    function formatDateFa(isoStr) {
        if (!isoStr) return '—';
        try {
            const d = new Date(isoStr);
            return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
        } catch {
            return isoStr.slice(0, 10);
        }
    }

    function formatBytes(bytes) {
        if (!bytes) return '۰ بایت';
        const mb = bytes / (1024 * 1024);
        if (mb >= 1) return `${toPersianDigits(mb.toFixed(2))} مگابایت`;
        return `${toPersianDigits(Math.round(bytes / 1024))} کیلوبایت`;
    }

    function statusMeta(status) {
        switch (status) {
            case 'TO_READ': return { label: 'در صف مطالعه', cls: 'badge-to-read' };
            case 'IN_PROGRESS': return { label: 'در حال مطالعه', cls: 'badge-in-progress' };
            case 'COMPLETED': return { label: 'تکمیل‌شده', cls: 'badge-completed' };
            default: return { label: status || 'نامشخص', cls: 'badge-to-read' };
        }
    }

    function priorityMeta(priority) {
        switch (priority) {
            case 'HIGH': return { label: 'اولویت بالا', cls: 'badge-danger' };
            case 'NORMAL': return { label: 'اولویت عادی', cls: 'badge-teal' };
            case 'LOW': return { label: 'اولویت پایین', cls: 'badge-to-read' };
            default: return { label: 'عادی', cls: 'badge-teal' };
        }
    }

    function showToast(message, type = 'info') {
        const container = document.getElementById('hkToastContainer');
        if (!container) return;
        const el = document.createElement('div');
        el.className = `hk-toast toast-${type}`;
        el.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" style="background:none;border:none;color:inherit;cursor:pointer;font-weight:700;" aria-label="بستن">✕</button>`;
        el.querySelector('button').addEventListener('click', () => el.remove());
        container.appendChild(el);
        setTimeout(() => { if (el.parentNode) el.remove(); }, 4200);
    }

    function confirmAction(title, message) {
        return new Promise((resolve) => {
            const backdrop = document.getElementById('hkConfirmModal');
            if (!backdrop) {
                resolve(window.confirm(message));
                return;
            }
            const titleEl = document.getElementById('hkConfirmTitle');
            const msgEl = document.getElementById('hkConfirmMessage');
            const okBtn = document.getElementById('hkConfirmOk');
            const cancelBtn = document.getElementById('hkConfirmCancel');
            const closeBtn = document.getElementById('hkConfirmClose');

            titleEl.textContent = title || 'تأیید عملیات';
            msgEl.textContent = message || 'آیا از انجام این عملیات اطمینان دارید؟';
            backdrop.classList.add('show');

            function cleanup(result) {
                backdrop.classList.remove('show');
                okBtn.onclick = null;
                cancelBtn.onclick = null;
                closeBtn.onclick = null;
                resolve(result);
            }
            okBtn.onclick = () => cleanup(true);
            cancelBtn.onclick = () => cleanup(false);
            closeBtn.onclick = () => cleanup(false);
        });
    }

    window.HamkhanUI = {
        escapeHtml,
        toPersianDigits,
        formatDateFa,
        formatBytes,
        statusMeta,
        priorityMeta,
        showToast,
        confirmAction
    };
})();
