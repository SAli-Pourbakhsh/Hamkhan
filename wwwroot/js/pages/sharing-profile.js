/**
 * Page Controllers for Group 3: Sharing, Feedback & Profile (PG-10 to PG-13) — Phase 3 Real API
 */
document.addEventListener('hamkhan:ready', async (e) => {
    const { user, pageId } = e.detail;
    if (!user) return;

    if (pageId === 'PG-10') await initManageShares(user);
    if (pageId === 'PG-11') await initSharedWithMe(user);
    if (pageId === 'PG-12') await initFeedback(user);
    if (pageId === 'PG-13') await initProfile(user);
});

function renderPermBadges(sh) {
    const map = [
        ['canViewMetadata', 'فراداده'],
        ['canViewArticleFile', 'فایل PDF'],
        ['canViewSummary', 'خلاصه'],
        ['canComment', 'ثبت نظر'],
        ['canViewReadingProgress', 'پیشرفت مطالعه']
    ];
    return map.map(([k, lbl]) =>
        `<span class="hk-badge ${sh[k] ? 'badge-teal' : 'badge-to-read'}" style="${sh[k] ? '' : 'opacity:0.45; text-decoration:line-through;'}">${lbl}</span>`
    ).join(' ');
}

// ================= PG-10: Manage Shares =================
async function initManageShares(user) {
    const uaSel = document.getElementById('shUserArticle');
    const recSel = document.getElementById('shRecipient');

    const [listRes, recRes] = await Promise.all([
        ApiService.getReadingList(),
        ApiService.getRecipients()
    ]);

    const myItems = listRes.ok && Array.isArray(listRes.data) ? listRes.data : [];
    const otherUsers = recRes.ok && Array.isArray(recRes.data) ? recRes.data : [];

    uaSel.innerHTML = myItems.map(i => `<option value="${i.userArticleId}">${HamkhanUI.escapeHtml(i.article?.title)}</option>`).join('');
    recSel.innerHTML = otherUsers.map(u => `<option value="${u.userId}">${HamkhanUI.escapeHtml(u.fullName)} (${HamkhanUI.escapeHtml(u.email)})</option>`).join('');

    async function render() {
        const res = await ApiService.getOwnedShares();
        if (!res.ok) { HamkhanUI.showToast(res.error, 'error'); return; }

        const shares = Array.isArray(res.data) ? res.data : [];
        const active = shares.filter(s => s.isActive);
        const revoked = shares.filter(s => !s.isActive);

        document.getElementById('shActiveCount').textContent = `${HamkhanUI.toPersianDigits(active.length)} مورد`;
        document.getElementById('shRevokedCount').textContent = `${HamkhanUI.toPersianDigits(revoked.length)} مورد`;

        const actEl = document.getElementById('shActiveList');
        actEl.innerHTML = active.length ? active.map(sh => `
            <div class="p-3 mb-2" style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px;">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <div>
                        <div class="fw-bold">${HamkhanUI.escapeHtml(sh.article?.title || 'مقاله حذف‌شده از کتابخانه مالک')}</div>
                        <div class="text-muted" style="font-size:0.8rem;">گیرنده: <strong>${HamkhanUI.escapeHtml(sh.recipient?.fullName)}</strong> • تاریخ اشتراک: ${HamkhanUI.formatDateFa(sh.sharedAt)}</div>
                    </div>
                    <span class="hk-badge badge-completed">فعال</span>
                </div>
                <div class="d-flex flex-wrap gap-1 my-2">${renderPermBadges(sh)}</div>
                <div class="d-flex gap-2">
                    <a href="/Sharing/Feedback?shareId=${sh.articleShareId}" class="hk-btn hk-btn-secondary hk-btn-sm">مشاهده نظرات و ارزیابی</a>
                    <button type="button" class="hk-btn hk-btn-danger hk-btn-sm sh-revoke-btn" data-id="${sh.articleShareId}">لغو اشتراک</button>
                </div>
            </div>`).join('') : '<div class="hk-empty-state">اشتراک فعالی ثبت نشده است.</div>';

        const revEl = document.getElementById('shRevokedList');
        revEl.innerHTML = revoked.length ? revoked.map(sh => `
            <div class="p-3 mb-2" style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; opacity:0.88;">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <div>
                        <div class="fw-bold">${HamkhanUI.escapeHtml(sh.article?.title || 'مقاله حذف‌شده از کتابخانه مالک')}</div>
                        <div class="text-muted" style="font-size:0.8rem;">گیرنده: ${HamkhanUI.escapeHtml(sh.recipient?.fullName)} • ایجاد: ${HamkhanUI.formatDateFa(sh.sharedAt)} • لغو: ${HamkhanUI.formatDateFa(sh.revokedAt)}</div>
                    </div>
                    <span class="hk-badge badge-danger">لغوشده</span>
                </div>
                <a href="/Sharing/Feedback?shareId=${sh.articleShareId}" class="hk-btn hk-btn-outline hk-btn-sm mt-2">مشاهده سابقه نظرات (فقط‌خواندنی)</a>
            </div>`).join('') : '<div class="text-muted">سابقه اشتراک لغوشده‌ای وجود ندارد.</div>';

        actEl.querySelectorAll('.sh-revoke-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const ok = await HamkhanUI.confirmAction('لغو اشتراک مقاله', 'با لغو اشتراک، دسترسی گیرنده فوراً قطع می‌شود اما نظرات ثبت‌شده پیشین به صورت فقط‌خواندنی محفوظ می‌مانند. ادامه می‌دهید؟');
                if (!ok) return;
                const revRes = await ApiService.revokeShare(btn.getAttribute('data-id'));
                if (revRes.ok) {
                    HamkhanUI.showToast('اشتراک با موفقیت لغو شد و سابقه نظرات حفظ گردید.', 'success');
                    await render();
                } else {
                    HamkhanUI.showToast(revRes.error, 'error');
                }
            });
        });
    }

    document.getElementById('createShareForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await ApiService.createShare({
            userArticleId: Number(uaSel.value),
            recipientUserId: Number(recSel.value),
            canViewMetadata: document.getElementById('permMetadata').checked,
            canViewArticleFile: document.getElementById('permFile').checked,
            canViewSummary: document.getElementById('permSummary').checked,
            canComment: document.getElementById('permComment').checked,
            canViewReadingProgress: document.getElementById('permProgress').checked
        });
        if (!res.ok) {
            HamkhanUI.showToast(res.error, 'error');
            return;
        }
        // Reset 4 optional permissions to false (BR-10)
        document.getElementById('permMetadata').checked = true;
        document.getElementById('permFile').checked = false;
        document.getElementById('permSummary').checked = false;
        document.getElementById('permComment').checked = false;
        document.getElementById('permProgress').checked = false;
        HamkhanUI.showToast('اشتراک‌گذاری جدید با مجوزهای انتخابی ثبت شد.', 'success');
        await render();
    });

    await render();
}

// ================= PG-11: Shared With Me =================
async function initSharedWithMe(user) {
    let onlyActive = true;
    const container = document.getElementById('swmContainer');
    const countEl = document.getElementById('swmCount');

    async function render() {
        const res = await ApiService.getReceivedShares(onlyActive);
        if (!res.ok) { HamkhanUI.showToast(res.error, 'error'); return; }

        const list = Array.isArray(res.data) ? res.data : [];
        countEl.textContent = `${HamkhanUI.toPersianDigits(list.length)} اشتراک`;

        if (list.length === 0) {
            container.innerHTML = '<div class="hk-empty-state" style="grid-column:1/-1;">مقاله‌ای در این دسته با شما به اشتراک گذاشته نشده است.</div>';
            return;
        }

        container.innerHTML = list.map(sh => `
            <article class="hk-card">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                        <h3 class="hk-card-title">${HamkhanUI.escapeHtml(sh.article?.title || 'مقاله حذف‌شده از کتابخانه مالک')}</h3>
                        <div class="text-muted" style="font-size:0.82rem;">صاحب مقاله: <strong>${HamkhanUI.escapeHtml(sh.owner?.fullName)}</strong> • تاریخ اشتراک: ${HamkhanUI.formatDateFa(sh.sharedAt)}</div>
                    </div>
                    <span class="hk-badge ${sh.isActive ? 'badge-completed' : 'badge-danger'}">${sh.isActive ? 'فعال' : 'لغوشده'}</span>
                </div>

                <div class="d-flex flex-wrap gap-1 mb-3">${renderPermBadges(sh)}</div>

                ${sh.isActive ? `
                    ${sh.canViewSummary && sh.summary ? `<div class="p-2 mb-2" style="background:var(--bg-surface-alt); border-radius:8px; font-size:0.86rem;"><strong>خلاصه صاحب مقاله:</strong> ${HamkhanUI.escapeHtml(sh.summary.contentText)}</div>` : ''}
                    ${sh.canViewReadingProgress && sh.ownerReadingStatus ? `<div class="mb-2" style="font-size:0.84rem;">وضعیت مطالعه صاحب مقاله: <span class="hk-badge ${HamkhanUI.statusMeta(sh.ownerReadingStatus).cls}">${HamkhanUI.statusMeta(sh.ownerReadingStatus).label}</span></div>` : ''}
                ` : '<div class="hk-alert hk-alert-warning" style="font-size:0.82rem;">این اشتراک لغو شده است؛ تنها سابقه نظرات شما به صورت فقط‌خواندنی قابل مشاهده است.</div>'}

                <div class="d-flex flex-wrap gap-2 mt-3 pt-2" style="border-top:1px solid var(--border-color);">
                    ${sh.isActive ? `<a href="/Researcher/ArticleDetails?shareId=${sh.articleShareId}" class="hk-btn hk-btn-secondary hk-btn-sm">مشاهده اطلاعات مجاز</a>` : ''}
                    <a href="/Sharing/Feedback?shareId=${sh.articleShareId}" class="hk-btn hk-btn-primary hk-btn-sm">${sh.isActive ? 'نظرات و ارزیابی' : 'سابقه نظرات'}</a>
                    ${sh.isActive ? `<button type="button" class="hk-btn hk-btn-outline hk-btn-sm swm-add-btn" data-art-id="${sh.article?.articleId}">+ افزودن به کتابخانه من</button>` : ''}
                </div>
            </article>`).join('');

        container.querySelectorAll('.swm-add-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const addRes = await ApiService.addToReadingList(btn.getAttribute('data-art-id'));
                HamkhanUI.showToast(addRes.ok ? 'مقاله با وضعیت مستقل به کتابخانه شخصی شما اضافه شد.' : addRes.error, addRes.ok ? 'success' : 'warning');
            });
        });
    }

    document.getElementById('swmFilterActive').addEventListener('click', () => { onlyActive = true; render(); });
    document.getElementById('swmFilterAll').addEventListener('click', () => { onlyActive = false; render(); });
    await render();
}

// ================= PG-12: Feedback, Comments & 3-Criteria Review =================
async function initFeedback(user) {
    const [ownedRes, receivedRes] = await Promise.all([
        ApiService.getOwnedShares(),
        ApiService.getReceivedShares(false)
    ]);

    const owned = ownedRes.ok && Array.isArray(ownedRes.data) ? ownedRes.data : [];
    const received = receivedRes.ok && Array.isArray(receivedRes.data) ? receivedRes.data : [];
    const allShares = [...owned, ...received];
    const sel = document.getElementById('fbShareSelect');

    if (allShares.length === 0) {
        document.getElementById('fbShareBanner').innerHTML = '<div class="hk-empty-state">هیچ اشتراک‌گذاری مرتبط با حساب شما برای نمایش بازخورد وجود ندارد.</div>';
        return;
    }

    sel.innerHTML = allShares.map(sh => {
        const roleTag = sh.recipientUserId === user.userId ? 'دریافتی' : 'ارسالی من';
        const statusTag = sh.isActive ? 'فعال' : 'لغوشده';
        return `<option value="${sh.articleShareId}">[${roleTag} | ${statusTag}] ${HamkhanUI.escapeHtml(sh.article?.title || 'مقاله حذف‌شده از کتابخانه مالک')}</option>`;
    }).join('');

    const params = new URLSearchParams(window.location.search);
    const paramShareId = Number(params.get('shareId'));
    if (paramShareId && allShares.some(s => s.articleShareId === paramShareId)) {
        sel.value = String(paramShareId);
    }

    const isSecCb = document.getElementById('fbIsSection');
    const secFields = document.getElementById('fbSectionFields');
    isSecCb.addEventListener('change', () => secFields.classList.toggle('d-none', !isSecCb.checked));

    async function render() {
        const shareId = Number(sel.value);
        const [shRes, commRes, revRes] = await Promise.all([
            ApiService.getShareById(shareId),
            ApiService.getComments(shareId),
            ApiService.getReview(shareId)
        ]);

        if (!shRes.ok || !shRes.data) return;
        const sh = shRes.data;

        const isOwner = sh.owner?.userId === user.userId;
        const isRecipient = sh.recipientUserId === user.userId;
        const canPostComment = sh.isActive && (isOwner || (isRecipient && sh.canComment));

        document.getElementById('fbShareBanner').innerHTML = `
            <div class="hk-alert ${sh.isActive ? 'hk-alert-info' : 'hk-alert-warning'}">
                <strong>مقاله:</strong> ${HamkhanUI.escapeHtml(sh.article?.title || 'مقاله حذف‌شده از کتابخانه مالک')} |
                <strong>صاحب مدخل:</strong> ${HamkhanUI.escapeHtml(sh.owner?.fullName)} |
                <strong>گیرنده:</strong> ${HamkhanUI.escapeHtml(sh.recipient?.fullName)} |
                <strong>وضعیت اشتراک:</strong> ${sh.isActive ? 'فعال' : 'لغوشده (تاریخچه نظرات به صورت فقط‌خواندنی محفوظ است)'}
            </div>`;

        // Comments
        const comments = commRes.ok && Array.isArray(commRes.data) ? commRes.data : [];
        document.getElementById('fbCommentCount').textContent = `${HamkhanUI.toPersianDigits(comments.length)} نظر`;
        const listEl = document.getElementById('fbCommentsList');

        listEl.innerHTML = comments.length ? comments.map(c => {
            const canEditOrDelete = sh.isActive && c.authorUserId === user.userId;
            return `
            <div class="hk-comment-item ${c.isSectionSpecific ? 'section-specific' : ''}">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
                    <div class="fw-bold" style="font-size:0.88rem;">${HamkhanUI.escapeHtml(c.author?.fullName)}</div>
                    <div class="d-flex align-items-center gap-1">
                        ${c.isSectionSpecific ? `<span class="hk-badge badge-teal">${HamkhanUI.escapeHtml(c.targetSectionTitle)} (ص ${HamkhanUI.toPersianDigits(c.targetPageNumber)})</span>` : '<span class="hk-badge badge-to-read">نظر کلی</span>'}
                        <span class="text-muted" style="font-size:0.75rem;">${HamkhanUI.formatDateFa(c.createdAt)}${c.editedAt ? ' (ویرایش‌شده)' : ''}</span>
                    </div>
                </div>
                <p class="mb-2" style="font-size:0.9rem;">${HamkhanUI.escapeHtml(c.commentText)}</p>
                ${canEditOrDelete ? `
                    <div class="d-flex gap-1">
                        <button type="button" class="hk-btn hk-btn-secondary hk-btn-sm fb-edit-c" data-id="${c.commentId}">ویرایش</button>
                        <button type="button" class="hk-btn hk-btn-danger hk-btn-sm fb-del-c" data-id="${c.commentId}">حذف</button>
                    </div>` : ''}
            </div>`;
        }).join('') : '<div class="hk-empty-state">هنوز نظری روی این اشتراک ثبت نشده است.</div>';

        document.getElementById('fbCommentFormWrap').classList.toggle('d-none', !canPostComment);

        listEl.querySelectorAll('.fb-edit-c').forEach(btn => {
            btn.addEventListener('click', async () => {
                const c = comments.find(x => x.commentId === Number(btn.getAttribute('data-id')));
                const updated = window.prompt('ویرایش متن نظر:', c.commentText);
                if (updated && updated.trim()) {
                    const res = await ApiService.updateComment(c.commentId, updated.trim());
                    HamkhanUI.showToast(res.ok ? 'نظر ویرایش شد.' : res.error, res.ok ? 'success' : 'error');
                    if (res.ok) await render();
                }
            });
        });

        listEl.querySelectorAll('.fb-del-c').forEach(btn => {
            btn.addEventListener('click', async () => {
                const ok = await HamkhanUI.confirmAction('حذف نظر', 'آیا این نظر حذف شود؟');
                if (!ok) return;
                const res = await ApiService.deleteComment(btn.getAttribute('data-id'));
                HamkhanUI.showToast(res.ok ? 'نظر حذف شد.' : res.error, res.ok ? 'success' : 'error');
                if (res.ok) await render();
            });
        });

        // 3-Criteria Review (Relevance, Clarity, Methodology)
        const review = revRes.ok ? revRes.data : null;
        const revEl = document.getElementById('fbReviewContent');

        if (review) {
            revEl.innerHTML = `
                <div class="hk-score-box mb-3">
                    <div style="font-size:0.84rem; color:#CBD5E1;">میانگین نهایی ارزیابی علمی</div>
                    <div style="font-size:2.1rem; font-weight:800; color:#69D1D2;">${HamkhanUI.toPersianDigits(Number(review.overallAverage).toFixed(2))} <span style="font-size:0.95rem; color:#EAF2F6;">از ۵</span></div>
                    <div style="font-size:0.78rem; color:#94A3B8;">ثبت‌شده توسط ${HamkhanUI.escapeHtml(review.reviewer?.fullName)} در ${HamkhanUI.formatDateFa(review.submittedAt)}</div>
                </div>
                <div class="hk-bar-row"><div class="hk-bar-label">ارتباط با پژوهش</div><div class="hk-bar-track"><div class="hk-bar-fill" style="width:${review.relevanceScore * 20}%;"></div></div><div class="hk-bar-val">${HamkhanUI.toPersianDigits(review.relevanceScore)}/۵</div></div>
                <div class="hk-bar-row"><div class="hk-bar-label">وضوح بیان</div><div class="hk-bar-track"><div class="hk-bar-fill" style="width:${review.clarityScore * 20}%;"></div></div><div class="hk-bar-val">${HamkhanUI.toPersianDigits(review.clarityScore)}/۵</div></div>
                <div class="hk-bar-row"><div class="hk-bar-label">کیفیت روش‌شناسی</div><div class="hk-bar-track"><div class="hk-bar-fill" style="width:${review.methodologyScore * 20}%;"></div></div><div class="hk-bar-val">${HamkhanUI.toPersianDigits(review.methodologyScore)}/۵</div></div>
                ${review.qualitativeNote ? `<div class="p-2 mt-3" style="background:var(--bg-surface-alt); border-radius:8px; font-size:0.88rem;"><strong>یادداشت کیفی ارزیاب:</strong> ${HamkhanUI.escapeHtml(review.qualitativeNote)}</div>` : ''}
            `;
        } else if (sh.isActive && isRecipient && sh.canComment) {
            revEl.innerHTML = `
                <form id="fbReviewForm">
                    <div class="hk-form-group">
                        <label class="hk-label" for="revRel">ارتباط مقاله با پژوهش (Relevance: ۱ تا ۵)</label>
                        <select id="revRel" class="hk-select"><option value="5">۵ — بسیار بالا</option><option value="4" selected>۴ — بالا</option><option value="3">۳ — متوسط</option><option value="2">۲ — کم</option><option value="1">۱ — بسیار کم</option></select>
                    </div>
                    <div class="hk-form-group">
                        <label class="hk-label" for="revCla">وضوح بیان (Clarity: ۱ تا ۵)</label>
                        <select id="revCla" class="hk-select"><option value="5">۵ — بسیار شفاف</option><option value="4" selected>۴ — شفاف</option><option value="3">۳ — متوسط</option><option value="2">۲ — مبهم</option><option value="1">۱ — بسیار مبهم</option></select>
                    </div>
                    <div class="hk-form-group">
                        <label class="hk-label" for="revMet">کیفیت روش‌شناسی (Methodology: ۱ تا ۵)</label>
                        <select id="revMet" class="hk-select"><option value="5">۵ — بسیار مستحکم</option><option value="4" selected>۴ — مناسب</option><option value="3">۳ — متوسط</option><option value="2">۲ — ضعیف</option><option value="1">۱ — بسیار ضعیف</option></select>
                    </div>
                    <div class="hk-alert hk-alert-info mb-3" id="revLiveAvg">میانگین محاسبه‌شده: ۴.۰۰ از ۵</div>
                    <div class="hk-form-group">
                        <label class="hk-label" for="revNote">جمع‌بندی کیفی (اختیاری)</label>
                        <textarea id="revNote" class="hk-textarea" rows="2" placeholder="تحلیل کوتاه درباره کیفیت مقاله..."></textarea>
                    </div>
                    <button type="submit" class="hk-btn hk-btn-primary w-100">ثبت ارزیابی ساختاریافته</button>
                </form>`;

            const calcAvg = () => {
                const a = (Number(document.getElementById('revRel').value) + Number(document.getElementById('revCla').value) + Number(document.getElementById('revMet').value)) / 3;
                document.getElementById('revLiveAvg').textContent = `میانگین محاسبه‌شده: ${HamkhanUI.toPersianDigits(a.toFixed(2))} از ۵`;
            };
            ['revRel', 'revCla', 'revMet'].forEach(id => document.getElementById(id).addEventListener('change', calcAvg));

            document.getElementById('fbReviewForm').addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const res = await ApiService.submitReview(shareId, {
                    relevanceScore: Number(document.getElementById('revRel').value),
                    clarityScore: Number(document.getElementById('revCla').value),
                    methodologyScore: Number(document.getElementById('revMet').value),
                    qualitativeNote: document.getElementById('revNote').value
                });
                HamkhanUI.showToast(res.ok ? 'ارزیابی سه‌معیاره با موفقیت ثبت شد.' : res.error, res.ok ? 'success' : 'error');
                if (res.ok) await render();
            });
        } else {
            revEl.innerHTML = '<div class="hk-empty-state">ارزیابی ساختاریافته هنوز ثبت نشده است (ثبت ارزیابی تنها برای گیرنده اشتراک فعال دارای مجوز نظر مجاز است).</div>';
        }
    }

    document.getElementById('fbCommentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pageNumVal = document.getElementById('fbPageNum').value;
        const res = await ApiService.addComment(Number(sel.value), {
            commentText: document.getElementById('fbCommentText').value,
            isSectionSpecific: isSecCb.checked,
            targetSectionTitle: document.getElementById('fbSectionTitle').value || null,
            targetPageNumber: pageNumVal ? Number(pageNumVal) : null
        });
        if (!res.ok) { HamkhanUI.showToast(res.error, 'error'); return; }
        document.getElementById('fbCommentText').value = '';
        document.getElementById('fbSectionTitle').value = '';
        document.getElementById('fbPageNum').value = '';
        isSecCb.checked = false;
        secFields.classList.add('d-none');
        HamkhanUI.showToast('نظر شما با موفقیت ثبت شد.', 'success');
        await render();
    });

    sel.addEventListener('change', () => render());
    await render();
}

// ================= PG-13: Profile & Settings =================
async function initProfile(user) {
    document.getElementById('profFullName').value = user.fullName;
    document.getElementById('profEmail').value = user.email;
    document.getElementById('profAffiliation').value = user.academicAffiliation;
    document.getElementById('profRoleLabel').textContent = user.role === 'Administrator' ? 'مدیر سامانه (Administrator)' : 'پژوهشگر (Researcher)';
    document.getElementById('profStatusBadge').textContent = user.isActive ? 'حساب فعال' : 'غیرفعال';

    document.getElementById('profileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await ApiService.updateProfile({
            fullName: document.getElementById('profFullName').value,
            academicAffiliation: document.getElementById('profAffiliation').value
        });
        if (res.ok && res.data) {
            HamkhanUI.showToast('اطلاعات پروفایل به‌روزرسانی شد.', 'success');
            if (window.HamkhanNav) HamkhanNav.updateHeaderUser(res.data);
        } else {
            HamkhanUI.showToast(res.error, 'error');
        }
    });

    document.getElementById('profPwdForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const oldPwd = document.getElementById('profOldPwd').value;
        const nw = document.getElementById('profNewPwd').value;
        const cf = document.getElementById('profConfirmPwd')?.value ?? nw;
        const alertEl = document.getElementById('profPwdAlert');

        if (nw.length < 8) {
            if (alertEl) { alertEl.className = 'hk-alert hk-alert-danger'; alertEl.textContent = 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد.'; }
            HamkhanUI.showToast('رمز عبور جدید باید حداقل ۸ کاراکتر باشد.', 'error');
            return;
        }
        if (nw !== cf) {
            if (alertEl) { alertEl.className = 'hk-alert hk-alert-danger'; alertEl.textContent = 'رمز عبور جدید و تکرار آن یکسان نیستند.'; }
            HamkhanUI.showToast('رمز عبور جدید و تکرار آن یکسان نیستند.', 'error');
            return;
        }
        const res = await ApiService.changePassword({ currentPassword: oldPwd, newPassword: nw, confirmPassword: cf });
        if (!res.ok) {
            if (alertEl) { alertEl.className = 'hk-alert hk-alert-danger'; alertEl.textContent = res.error; }
            HamkhanUI.showToast(res.error, 'error');
            return;
        }
        document.getElementById('profOldPwd').value = '';
        document.getElementById('profNewPwd').value = '';
        if (document.getElementById('profConfirmPwd')) document.getElementById('profConfirmPwd').value = '';
        if (alertEl) {
            alertEl.className = 'hk-alert hk-alert-info';
            alertEl.textContent = 'رمز عبور شما با موفقیت تغییر یافت. از این پس هنگام ورود باید رمز عبور جدید را وارد کنید.';
        }
        window.HamkhanNotifications?.refresh?.();
        HamkhanUI.showToast('رمز عبور با موفقیت تغییر یافت و ذخیره شد.', 'success');
    });

    const exportBtn = document.getElementById('profExportJsonBtn');
    if (exportBtn) {
        if (user.role !== 'Administrator') {
            exportBtn.classList.add('d-none');
        } else {
            exportBtn.addEventListener('click', () => {
                window.location.href = ApiService.getExportUrl();
                HamkhanUI.showToast('در حال دریافت فایل JSON داده‌های سامانه...', 'info');
            });
        }
    }

    document.getElementById('profResetDemoBtn')?.addEventListener('click', async () => {
        const ok = await HamkhanUI.confirmAction('بازنشانی داده‌های نمونه', 'آیا داده‌های آزمایشی روی سرور به وضعیت اولیه hamkhan.seed.json بازگردانده شوند؟');
        if (ok) {
            const res = await ApiService.resetDemoData();
            if (res.ok) {
                HamkhanUI.showToast('داده‌های نمونه با موفقیت بازنشانی شدند.', 'success');
                setTimeout(() => window.location.reload(), 350);
            } else {
                HamkhanUI.showToast(res.error, 'error');
            }
        }
    });
}
