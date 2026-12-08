/**
 * Page Controllers for Group 2: Researcher Environment (PG-04 to PG-09)
 */
document.addEventListener('hamkhan:ready', (e) => {
    const { user, pageId } = e.detail;
    if (!user) return;

    if (pageId === 'PG-04') initDashboard(user);
    if (pageId === 'PG-05') initReadingList(user);
    if (pageId === 'PG-06') initArticleExplorer(user);
    if (pageId === 'PG-07') initArticleDetails(user);
    if (pageId === 'PG-08') initAddEditArticle(user);
    if (pageId === 'PG-09') initWorkspace(user);
});

// ================= PG-04: Researcher Dashboard =================
function initDashboard(user) {
    const myItems = MockDataService.getUserArticles(user.userId);
    const total = myItems.length;
    const toRead = myItems.filter(x => x.readingStatus === 'TO_READ').length;
    const inProg = myItems.filter(x => x.readingStatus === 'IN_PROGRESS').length;
    const completed = myItems.filter(x => x.readingStatus === 'COMPLETED').length;
    const pct = total ? Math.round((completed / total) * 100) : 0;

    document.getElementById('dashWelcomeSub').textContent = `خوش آمدید، ${user.fullName} — ${user.academicAffiliation}`;
    document.getElementById('dashCompletionBadge').textContent = `${HamkhanUI.toPersianDigits(pct)}٪ تکمیل`;
    document.getElementById('dashProgressText').textContent = `${HamkhanUI.toPersianDigits(pct)}٪`;
    document.getElementById('dashProgressBar').style.width = `${pct}%`;

    document.getElementById('dashKpiGrid').innerHTML = `
        <div class="hk-kpi-card"><span class="hk-kpi-label">کل مقالات شخصی</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(total)}</span><span class="hk-kpi-meta">در کتابخانه مطالعه</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">در صف مطالعه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(toRead)}</span><span class="hk-kpi-meta">وضعیت TO_READ</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">در حال مطالعه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(inProg)}</span><span class="hk-kpi-meta">وضعیت IN_PROGRESS</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">تکمیل‌شده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(completed)}</span><span class="hk-kpi-meta">${HamkhanUI.toPersianDigits(pct)}٪ نرخ تکمیل</span></div>
    `;

    HamkhanCharts.renderDonutChart(document.getElementById('dashStatusDonut'), [
        { label: 'در صف مطالعه', value: toRead, color: '#38BDF8' },
        { label: 'در حال مطالعه', value: inProg, color: '#F59E0B' },
        { label: 'تکمیل‌شده', value: completed, color: '#10B981' }
    ], 'کل مقالات');

    const received = MockDataService.getReceivedShares(user.userId).slice(0, 4);
    const sharesEl = document.getElementById('dashRecentShares');
    if (received.length === 0) {
        sharesEl.innerHTML = '<div class="hk-empty-state">هنوز مقاله‌ای با شما به اشتراک گذاشته نشده است.</div>';
    } else {
        sharesEl.innerHTML = received.map(sh => `
            <div class="d-flex justify-content-between align-items-center py-2 mb-2" style="border-bottom:1px solid var(--border-color);">
                <div>
                    <div class="fw-bold" style="font-size:0.9rem;">${HamkhanUI.escapeHtml(sh.article?.title)}</div>
                    <div class="text-muted" style="font-size:0.8rem;">از طرف: ${HamkhanUI.escapeHtml(sh.owner?.fullName)} • ${HamkhanUI.formatDateFa(sh.sharedAt)}</div>
                </div>
                <span class="hk-badge ${sh.isActive ? 'badge-completed' : 'badge-danger'}">${sh.isActive ? 'فعال' : 'لغوشده'}</span>
            </div>`).join('');
    }

    const recentEl = document.getElementById('dashRecentArticles');
    if (myItems.length === 0) {
        recentEl.innerHTML = '<div class="hk-empty-state">مقاله‌ای در کتابخانه شما ثبت نشده است.</div>';
    } else {
        recentEl.innerHTML = myItems.slice(0, 4).map(item => {
            const st = HamkhanUI.statusMeta(item.readingStatus);
            return `
            <div class="d-flex justify-content-between align-items-center mb-2 pb-2" style="border-bottom:1px solid var(--border-color); gap:0.6rem;">
                <div>
                    <a href="/Researcher/ArticleDetails?id=${item.articleId}" class="fw-bold" style="font-size:0.9rem;">${HamkhanUI.escapeHtml(item.article?.title)}</a>
                    <div class="text-muted" style="font-size:0.78rem;">خلاصه: ${item.summary ? 'ثبت‌شده' : 'ندارد'} • یادداشت خصوصی: ${HamkhanUI.toPersianDigits(item.notesCount)}</div>
                </div>
                <span class="hk-badge ${st.cls}">${st.label}</span>
            </div>`;
        }).join('');
    }

    const actEl = document.getElementById('dashActivityFeed');
    actEl.innerHTML = myItems.slice(0, 3).map(item => `
        <div class="text-secondary mb-2" style="font-size:0.84rem;">
            • افزودن «<strong>${HamkhanUI.escapeHtml(item.article?.title.slice(0, 48))}...</strong>» در ${HamkhanUI.formatDateFa(item.addedAt)}
        </div>`).join('') || '<div class="text-muted">فعالیتی ثبت نشده است.</div>';
}

// ================= PG-05: My Reading List =================
function initReadingList(user) {
    let viewMode = 'cards';
    const searchInput = document.getElementById('rlSearchInput');
    const statusFilter = document.getElementById('rlStatusFilter');
    const container = document.getElementById('rlContainer');
    const countBadge = document.getElementById('rlCountBadge');

    function render() {
        const q = (searchInput.value || '').trim().toLowerCase();
        const stFilter = statusFilter.value;
        let items = MockDataService.getUserArticles(user.userId);
        if (stFilter !== 'ALL') items = items.filter(i => i.readingStatus === stFilter);
        if (q) {
            items = items.filter(i =>
                (i.article?.title || '').toLowerCase().includes(q) ||
                (i.article?.authors || []).join(' ').toLowerCase().includes(q) ||
                (i.article?.doi || '').toLowerCase().includes(q)
            );
        }

        countBadge.textContent = `${HamkhanUI.toPersianDigits(items.length)} مقاله`;
        if (items.length === 0) {
            container.innerHTML = '<div class="hk-empty-state">مقاله‌ای با این فیلتر در کتابخانه شخصی شما یافت نشد.</div>';
            return;
        }

        if (viewMode === 'cards') {
            container.innerHTML = `<div class="hk-grid-auto">${items.map((item, idx) => {
                const st = HamkhanUI.statusMeta(item.readingStatus);
                const pr = HamkhanUI.priorityMeta(item.personalPriority);
                const coverIdx = ((item.articleId % 6) + 1);
                return `
                <article class="hk-article-card">
                    <img src="/assets/article-covers/cover-${coverIdx}.svg" alt="کاور مقاله" class="hk-article-cover" />
                    <div class="hk-article-body">
                        <div class="d-flex justify-content-between align-items-center gap-1 flex-wrap">
                            <span class="hk-badge ${st.cls}">${st.label}</span>
                            <span class="hk-badge ${pr.cls}">${pr.label}</span>
                        </div>
                        <h3 style="font-size:1rem; font-weight:700; margin:0.2rem 0;">
                            <a href="/Researcher/ArticleDetails?id=${item.articleId}">${HamkhanUI.escapeHtml(item.article?.title)}</a>
                        </h3>
                        <div class="text-muted" style="font-size:0.82rem;">${HamkhanUI.escapeHtml((item.article?.authors || []).join('، '))} (${HamkhanUI.toPersianDigits(item.article?.publicationYear)})</div>
                        <div class="mt-2">
                            <label class="hk-label" style="font-size:0.78rem;">تغییر وضعیت مطالعه (BR-07):</label>
                            <select class="hk-select rl-status-select" data-ua-id="${item.userArticleId}">
                                <option value="TO_READ" ${item.readingStatus === 'TO_READ' ? 'selected' : ''}>در صف مطالعه (TO_READ)</option>
                                <option value="IN_PROGRESS" ${item.readingStatus === 'IN_PROGRESS' ? 'selected' : ''}>در حال مطالعه (IN_PROGRESS)</option>
                                <option value="COMPLETED" ${item.readingStatus === 'COMPLETED' ? 'selected' : ''}>تکمیل‌شده (COMPLETED)</option>
                            </select>
                        </div>
                        <div class="d-flex flex-wrap gap-1 mt-auto pt-2" style="border-top:1px solid var(--border-color);">
                            <a href="/Researcher/Workspace?userArticleId=${item.userArticleId}" class="hk-btn hk-btn-primary hk-btn-sm">فضای خلاصه و یادداشت</a>
                            <a href="/Researcher/ArticleDetails?id=${item.articleId}" class="hk-btn hk-btn-secondary hk-btn-sm">جزئیات</a>
                            <button type="button" class="hk-btn hk-btn-danger hk-btn-sm rl-remove-btn" data-ua-id="${item.userArticleId}">حذف</button>
                        </div>
                    </div>
                </article>`;
            }).join('')}</div>`;
        } else {
            container.innerHTML = `
            <div class="hk-card"><div class="hk-table-wrap"><table class="hk-table">
                <thead><tr><th>عنوان مقاله</th><th>اولویت</th><th>وضعیت مطالعه</th><th>خلاصه / یادداشت</th><th>عملیات</th></tr></thead>
                <tbody>${items.map(item => {
                    const pr = HamkhanUI.priorityMeta(item.personalPriority);
                    return `<tr>
                        <td><a href="/Researcher/ArticleDetails?id=${item.articleId}" class="fw-bold">${HamkhanUI.escapeHtml(item.article?.title)}</a></td>
                        <td><span class="hk-badge ${pr.cls}">${pr.label}</span></td>
                        <td>
                            <select class="hk-select rl-status-select" data-ua-id="${item.userArticleId}" style="min-width:165px;">
                                <option value="TO_READ" ${item.readingStatus === 'TO_READ' ? 'selected' : ''}>در صف مطالعه</option>
                                <option value="IN_PROGRESS" ${item.readingStatus === 'IN_PROGRESS' ? 'selected' : ''}>در حال مطالعه</option>
                                <option value="COMPLETED" ${item.readingStatus === 'COMPLETED' ? 'selected' : ''}>تکمیل‌شده</option>
                            </select>
                        </td>
                        <td>${item.summary ? 'دارای خلاصه' : 'بدون خلاصه'} • ${HamkhanUI.toPersianDigits(item.notesCount)} یادداشت</td>
                        <td>
                            <div class="d-flex gap-1">
                                <a href="/Researcher/Workspace?userArticleId=${item.userArticleId}" class="hk-btn hk-btn-primary hk-btn-sm">خلاصه</a>
                                <button type="button" class="hk-btn hk-btn-danger hk-btn-sm rl-remove-btn" data-ua-id="${item.userArticleId}">حذف</button>
                            </div>
                        </td>
                    </tr>`;
                }).join('')}</tbody>
            </table></div></div>`;
        }

        // Bind events
        container.querySelectorAll('.rl-status-select').forEach(sel => {
            sel.addEventListener('change', () => {
                const res = MockDataService.updateReadingStatus(sel.getAttribute('data-ua-id'), sel.value);
                if (!res.ok) {
                    HamkhanUI.showToast(res.error, 'error');
                    render();
                    return;
                }
                HamkhanUI.showToast('وضعیت مطالعه با موفقیت به‌روزرسانی شد.', 'success');
                render();
            });
        });

        container.querySelectorAll('.rl-remove-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const ok = await HamkhanUI.confirmAction('حذف از فهرست شخصی', 'آیا این مدخل از کتابخانه شخصی شما حذف شود؟ (مقاله مرجع در مخزن سامانه حفظ می‌شود.)');
                if (!ok) return;
                MockDataService.removeUserArticle(btn.getAttribute('data-ua-id'));
                HamkhanUI.showToast('مدخل از کتابخانه شخصی حذف شد.', 'success');
                render();
            });
        });
    }

    searchInput.addEventListener('input', render);
    statusFilter.addEventListener('change', render);
    document.getElementById('rlViewCards').addEventListener('click', () => { viewMode = 'cards'; render(); });
    document.getElementById('rlViewTable').addEventListener('click', () => { viewMode = 'table'; render(); });
    render();
}

// ================= PG-06: Article Explorer =================
function initArticleExplorer(user) {
    const qInput = document.getElementById('expQuery');
    const catSel = document.getElementById('expCategory');
    const yearSel = document.getElementById('expYear');
    const stSel = document.getElementById('expStatus');
    const sortSel = document.getElementById('expSort');
    const grid = document.getElementById('expGrid');
    const pagEl = document.getElementById('expPagination');
    const countEl = document.getElementById('expResultCount');
    let currentPage = 1;
    const PAGE_SIZE = 6;

    // Populate filter dropdowns
    MockDataService.getCategories().filter(c => c.isActive).forEach(c => {
        catSel.insertAdjacentHTML('beforeend', `<option value="${c.categoryId}">${HamkhanUI.escapeHtml(c.name)}</option>`);
    });
    const years = [...new Set(MockDataService.getArticles().map(a => a.publicationYear))].sort((a, b) => b - a);
    years.forEach(y => {
        yearSel.insertAdjacentHTML('beforeend', `<option value="${y}">${HamkhanUI.toPersianDigits(y)}</option>`);
    });

    function render() {
        const q = (qInput.value || '').trim().toLowerCase();
        const catId = catSel.value;
        const yearVal = yearSel.value;
        const stVal = stSel.value;
        const myMap = new Map(MockDataService.getUserArticles(user.userId).map(u => [u.articleId, u]));

        let list = MockDataService.getArticles().map(a => ({
            ...a,
            categories: MockDataService.getArticleCategories(a.articleId),
            myEntry: myMap.get(a.articleId) || null
        }));

        if (q) {
            list = list.filter(a =>
                a.title.toLowerCase().includes(q) ||
                a.authors.join(' ').toLowerCase().includes(q) ||
                (a.doi || '').toLowerCase().includes(q) ||
                (a.abstractText || '').toLowerCase().includes(q) ||
                a.keywords.join(' ').toLowerCase().includes(q)
            );
        }
        if (catId !== 'ALL') list = list.filter(a => a.categories.some(c => c.categoryId === Number(catId)));
        if (yearVal !== 'ALL') list = list.filter(a => a.publicationYear === Number(yearVal));
        if (stVal === 'NOT_ADDED') list = list.filter(a => !a.myEntry);
        else if (stVal !== 'ALL') list = list.filter(a => a.myEntry && a.myEntry.readingStatus === stVal);

        if (sortSel.value === 'year_desc') list.sort((a, b) => b.publicationYear - a.publicationYear);
        else if (sortSel.value === 'year_asc') list.sort((a, b) => a.publicationYear - b.publicationYear);
        else list.sort((a, b) => a.title.localeCompare(b.title, 'fa'));

        countEl.textContent = `${HamkhanUI.toPersianDigits(list.length)} مقاله یافت شد`;
        const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = 1;
        const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

        if (pageItems.length === 0) {
            grid.innerHTML = '<div class="hk-empty-state" style="grid-column:1/-1;">مقاله‌ای مطابق با معیارهای جست‌وجو یافت نشد.</div>';
            pagEl.innerHTML = '';
            return;
        }

        grid.innerHTML = pageItems.map(a => {
            const coverIdx = ((a.articleId % 6) + 1);
            const stBadge = a.myEntry
                ? `<span class="hk-badge ${HamkhanUI.statusMeta(a.myEntry.readingStatus).cls}">${HamkhanUI.statusMeta(a.myEntry.readingStatus).label}</span>`
                : '<span class="hk-badge badge-teal">در مخزن عمومی</span>';
            return `
            <article class="hk-article-card">
                <img src="/assets/article-covers/cover-${coverIdx}.svg" alt="کاور انتزاعی مقاله" class="hk-article-cover" />
                <div class="hk-article-body">
                    <div class="d-flex justify-content-between align-items-center gap-1 flex-wrap">
                        ${stBadge}
                        <span class="text-muted" style="font-size:0.8rem;">سال ${HamkhanUI.toPersianDigits(a.publicationYear)}</span>
                    </div>
                    <h3 style="font-size:0.98rem; font-weight:700; margin:0.2rem 0;">
                        <a href="/Researcher/ArticleDetails?id=${a.articleId}">${HamkhanUI.escapeHtml(a.title)}</a>
                    </h3>
                    <div class="text-muted" style="font-size:0.8rem;">${HamkhanUI.escapeHtml(a.authors.join('، '))}</div>
                    <div class="d-flex flex-wrap gap-1 mt-1">
                        ${a.categories.map(c => `<span class="hk-badge badge-to-read" style="font-size:0.72rem;">${HamkhanUI.escapeHtml(c.name)}</span>`).join('')}
                    </div>
                    <div class="text-muted mt-1" style="font-size:0.78rem;">DOI: <span class="ltr-inline">${HamkhanUI.escapeHtml(a.doi || 'فاقد DOI')}</span></div>
                    <div class="d-flex justify-content-between gap-2 mt-auto pt-2" style="border-top:1px solid var(--border-color);">
                        <a href="/Researcher/ArticleDetails?id=${a.articleId}" class="hk-btn hk-btn-secondary hk-btn-sm">مشاهده جزئیات</a>
                        ${a.myEntry
                            ? `<a href="/Researcher/Workspace?userArticleId=${a.myEntry.userArticleId}" class="hk-btn hk-btn-primary hk-btn-sm">ورود به خلاصه</a>`
                            : `<button type="button" class="hk-btn hk-btn-primary hk-btn-sm exp-add-btn" data-art-id="${a.articleId}">+ افزودن به کتابخانه</button>`}
                    </div>
                </div>
            </article>`;
        }).join('');

        grid.querySelectorAll('.exp-add-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const res = MockDataService.addToReadingList(user.userId, btn.getAttribute('data-art-id'));
                if (res.ok) {
                    HamkhanUI.showToast('مقاله با موفقیت به کتابخانه شخصی شما اضافه شد.', 'success');
                    render();
                } else {
                    HamkhanUI.showToast(res.error, 'warning');
                }
            });
        });

        pagEl.innerHTML = Array.from({ length: totalPages }, (_, i) => i + 1).map(p =>
            `<button type="button" class="hk-page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${HamkhanUI.toPersianDigits(p)}</button>`
        ).join('');
        pagEl.querySelectorAll('[data-page]').forEach(b => {
            b.addEventListener('click', () => { currentPage = Number(b.getAttribute('data-page')); render(); });
        });
    }

    [qInput, catSel, yearSel, stSel, sortSel].forEach(el => el.addEventListener('input', () => { currentPage = 1; render(); }));
    document.getElementById('expClearBtn').addEventListener('click', () => {
        qInput.value = ''; catSel.value = 'ALL'; yearSel.value = 'ALL'; stSel.value = 'ALL'; sortSel.value = 'year_desc';
        currentPage = 1; render();
    });
    render();
}

// ================= PG-07: Article Details =================
function initArticleDetails(user) {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('shareId');
    let articleId = Number(params.get('id'));
    let share = null;

    if (shareId) {
        share = MockDataService.getShareById(shareId);
        if (share && share.article) articleId = share.article.articleId;
    }
    if (!articleId) {
        const first = MockDataService.getArticles()[0];
        articleId = first ? first.articleId : 101;
    }

    const article = MockDataService.getArticleById(articleId);
    if (!article) {
        document.getElementById('detBody').innerHTML = '<div class="hk-empty-state">مقاله موردنظر یافت نشد.</div>';
        return;
    }

    const cats = MockDataService.getArticleCategories(article.articleId);
    const myEntry = MockDataService.getUserArticles(user.userId).find(u => u.articleId === article.articleId);
    const canViewFile = !share || (share.isActive && share.canViewArticleFile);

    document.getElementById('detTitle').textContent = article.title;
    document.getElementById('detMetaSub').textContent = `${article.authors.join('، ')} • ${article.venueOrJournal || 'محل انتشار نامشخص'}`;
    document.getElementById('detYearBadge').textContent = `سال ${HamkhanUI.toPersianDigits(article.publicationYear)}`;

    if (share) {
        const notice = document.getElementById('detShareNotice');
        notice.className = share.isActive ? 'hk-alert hk-alert-info' : 'hk-alert hk-alert-danger';
        notice.innerHTML = share.isActive
            ? `این مقاله توسط <strong>${HamkhanUI.escapeHtml(share.owner?.fullName)}</strong> با شما به اشتراک گذاشته شده است. نمایش اطلاعات بر اساس ۵ مجوز فعال کنترل می‌شود (یادداشت‌های خصوصی صاحب مقاله هرگز نمایش داده نمی‌شوند).`
            : 'این اشتراک لغو شده است و دسترسی شما به فایل و خلاصه آن قطع شده است.';
    }

    const actionBar = document.getElementById('detActionBar');
    if (myEntry) {
        actionBar.insertAdjacentHTML('afterbegin', `<a href="/Researcher/Workspace?userArticleId=${myEntry.userArticleId}" class="hk-btn hk-btn-primary">ورود به فضای خلاصه و یادداشت</a>`);
        actionBar.insertAdjacentHTML('afterbegin', `<a href="/Researcher/AddEditArticle?id=${article.articleId}" class="hk-btn hk-btn-outline">ویرایش مشخصات</a>`);
    } else {
        actionBar.insertAdjacentHTML('afterbegin', `<button type="button" class="hk-btn hk-btn-primary" id="detAddToLibBtn">+ افزودن به کتابخانه شخصی</button>`);
        document.getElementById('detAddToLibBtn')?.addEventListener('click', () => {
            const res = MockDataService.addToReadingList(user.userId, article.articleId);
            if (res.ok) { HamkhanUI.showToast('مقاله به کتابخانه شخصی اضافه شد.', 'success'); window.location.reload(); }
        });
    }

    document.getElementById('detBody').innerHTML = `
        <div class="mb-3"><strong>نویسندگان:</strong> ${HamkhanUI.escapeHtml(article.authors.join('، '))}</div>
        <div class="mb-3"><strong>شناسه DOI:</strong> <span class="ltr-inline">${HamkhanUI.escapeHtml(article.doi || 'فاقد DOI')}</span></div>
        <div class="mb-3"><strong>دسته‌بندی‌ها:</strong> ${cats.map(c => `<span class="hk-badge badge-teal">${HamkhanUI.escapeHtml(c.name)}</span>`).join(' ')}</div>
        <div class="mb-3"><strong>کلیدواژه‌ها:</strong> ${article.keywords.map(k => `<span class="hk-badge badge-to-read">${HamkhanUI.escapeHtml(k)}</span>`).join(' ')}</div>
        <div class="mb-3"><strong>چکیده مقاله:</strong><p class="text-secondary mt-1">${HamkhanUI.escapeHtml(article.abstractText || 'چکیده‌ای ثبت نشده است.')}</p></div>
        ${article.externalAccessUrl ? `<div><strong>لینک دسترسی:</strong> <a href="${HamkhanUI.escapeHtml(article.externalAccessUrl)}" target="_blank" rel="noopener" class="ltr-inline">${HamkhanUI.escapeHtml(article.externalAccessUrl)}</a></div>` : ''}
    `;

    const filesEl = document.getElementById('detFilesList');
    if (!canViewFile) {
        filesEl.innerHTML = '<div class="hk-alert hk-alert-warning mb-0">مجوز مشاهده فایل مقاله (CanViewArticleFile) در این اشتراک فعال نیست.</div>';
    } else {
        const atts = MockDataService.getAttachmentsForArticle(article.articleId);
        filesEl.innerHTML = atts.length ? atts.map(att => `
            <div class="d-flex justify-content-between align-items-center mb-2 p-2" style="background:var(--bg-surface-alt); border-radius:8px;">
                <div>
                    <div class="fw-bold ltr-inline" style="font-size:0.82rem;">${HamkhanUI.escapeHtml(att.originalFileName)}</div>
                    <div class="text-muted" style="font-size:0.76rem;">${HamkhanUI.formatBytes(att.fileSizeBytes)}</div>
                </div>
                <button type="button" class="hk-btn hk-btn-secondary hk-btn-sm det-dl-btn" data-fname="${HamkhanUI.escapeHtml(att.originalFileName)}">دانلود آزمایشی</button>
            </div>`).join('') : '<div class="text-muted">فایل PDF ضمیمه‌ای ثبت نشده است.</div>';
        filesEl.querySelectorAll('.det-dl-btn').forEach(b => {
            b.addEventListener('click', () => HamkhanUI.showToast(`شبیه‌سازی دانلود فایل ${b.getAttribute('data-fname')} انجام شد.`, 'info'));
        });
    }

    const extraEl = document.getElementById('detExtraContent');
    if (share && share.isActive) {
        extraEl.innerHTML = `
            <div class="mb-2"><strong>خلاصه صاحب مقاله:</strong> ${share.canViewSummary && share.summary ? `<p class="text-secondary mt-1">${HamkhanUI.escapeHtml(share.summary.contentText)}</p>` : '<span class="text-muted">مجوز مشاهده خلاصه فعال نیست یا خلاصه‌ای ثبت نشده است.</span>'}</div>
            <div class="mb-2"><strong>پیشرفت مطالعه صاحب مقاله:</strong> ${share.canViewReadingProgress ? `<span class="hk-badge ${HamkhanUI.statusMeta(share.ownerReadingStatus).cls}">${HamkhanUI.statusMeta(share.ownerReadingStatus).label}</span>` : '<span class="text-muted">مجوز غیرفعال</span>'}</div>
            ${share.canComment ? `<a href="/Sharing/Feedback?shareId=${share.articleShareId}" class="hk-btn hk-btn-primary hk-btn-sm w-100 mt-2">مشاهده و ثبت نظر / ارزیابی</a>` : '<div class="text-muted mt-2">مجوز ثبت نظر غیرفعال است.</div>'}
        `;
    } else if (myEntry) {
        const st = HamkhanUI.statusMeta(myEntry.readingStatus);
        extraEl.innerHTML = `
            <div class="mb-2"><strong>وضعیت مطالعه شما:</strong> <span class="hk-badge ${st.cls}">${st.label}</span></div>
            <div class="mb-2"><strong>تعداد یادداشت‌های خصوصی:</strong> ${HamkhanUI.toPersianDigits(myEntry.notesCount)}</div>
            <a href="/Sharing/ManageShares" class="hk-btn hk-btn-secondary hk-btn-sm w-100 mt-2">مدیریت اشتراک‌گذاری این مقاله</a>
        `;
    } else {
        extraEl.innerHTML = '<div class="text-muted">این مقاله هنوز در کتابخانه شخصی شما نیست. با دکمه بالا آن را اضافه کنید.</div>';
    }
}

// ================= PG-08: Add / Edit Article =================
function initAddEditArticle(user) {
    const params = new URLSearchParams(window.location.search);
    const editId = Number(params.get('id')) || null;
    const catBox = document.getElementById('aeCategoriesBox');
    const cats = MockDataService.getCategories().filter(c => c.isActive);

    catBox.innerHTML = cats.map(c => `
        <label class="d-flex align-items-center gap-1" style="background:var(--bg-surface-alt); padding:0.4rem 0.75rem; border-radius:8px; border:1px solid var(--border-color); cursor:pointer; font-size:0.86rem;">
            <input type="checkbox" name="aeCat" value="${c.categoryId}" />
            <span>${HamkhanUI.escapeHtml(c.name)}</span>
        </label>`).join('');

    if (editId) {
        const art = MockDataService.getArticleById(editId);
        if (art) {
            document.getElementById('aeArticleId').value = art.articleId;
            document.getElementById('aePageTitle').textContent = 'ویرایش مشخصات مقاله';
            document.getElementById('aeBreadcrumbTitle').textContent = 'ویرایش مقاله';
            document.getElementById('aeTitle').value = art.title;
            document.getElementById('aeVenue').value = art.venueOrJournal || '';
            document.getElementById('aeYear').value = art.publicationYear;
            document.getElementById('aeDoi').value = art.doi || '';
            document.getElementById('aeAuthors').value = art.authors.join('، ');
            document.getElementById('aeKeywords').value = art.keywords.join('، ');
            document.getElementById('aeAbstract').value = art.abstractText || '';
            document.getElementById('aeExternalUrl').value = art.externalAccessUrl || '';
            const assigned = MockDataService.getArticleCategories(art.articleId).map(c => c.categoryId);
            catBox.querySelectorAll('input[name="aeCat"]').forEach(cb => {
                cb.checked = assigned.includes(Number(cb.value));
            });
        }
    }

    // Live DOI duplicate check & DOI-less similarity warning
    const doiInput = document.getElementById('aeDoi');
    const titleInput = document.getElementById('aeTitle');
    const authorsInput = document.getElementById('aeAuthors');
    const yearInput = document.getElementById('aeYear');
    const doiAlert = document.getElementById('aeDoiAlert');
    const simAlert = document.getElementById('aeSimilarityAlert');

    function checkDuplicates() {
        const doi = doiInput.value.trim();
        if (doi) {
            simAlert.className = 'd-none';
            const existing = MockDataService.findArticleByDoi(doi, editId);
            if (existing) {
                doiAlert.className = 'hk-alert hk-alert-danger';
                doiAlert.innerHTML = `<strong>DOI تکراری شناسایی شد (قانون BR-03):</strong> مقاله «${HamkhanUI.escapeHtml(existing.title)}» قبلاً ثبت شده است. <button type="button" class="hk-btn hk-btn-primary hk-btn-sm" id="aeUseExistingBtn" style="margin-right:8px;">افزودن مقاله موجود به کتابخانه من</button>`;
                document.getElementById('aeUseExistingBtn')?.addEventListener('click', () => {
                    const res = MockDataService.addToReadingList(user.userId, existing.articleId);
                    HamkhanUI.showToast(res.ok ? 'مقاله موجود به کتابخانه شخصی شما اضافه شد.' : res.error, res.ok ? 'success' : 'warning');
                    if (res.ok) window.location.href = '/Researcher/ReadingList';
                });
                return;
            }
            doiAlert.className = 'd-none';
        } else {
            doiAlert.className = 'd-none';
            const firstAuthor = (authorsInput.value.split(/[،,]/)[0] || '').trim();
            const similar = HamkhanValidation.findSimilarNoDoiArticles(MockDataService.getArticles(), titleInput.value, firstAuthor, yearInput.value, editId);
            if (similar.length > 0) {
                simAlert.className = 'hk-alert hk-alert-warning';
                simAlert.innerHTML = `<strong>هشدار تشابه برای مقاله فاقد DOI (قانون BR-04):</strong> مقاله مشابه «${HamkhanUI.escapeHtml(similar[0].title)}» (${HamkhanUI.toPersianDigits(similar[0].publicationYear)}) در سامانه وجود دارد. در صورت اطمینان از متفاوت بودن مقاله، می‌توانید ثبت را ادامه دهید.`;
            } else {
                simAlert.className = 'd-none';
            }
        }
    }

    [doiInput, titleInput, authorsInput, yearInput].forEach(el => el.addEventListener('blur', checkDuplicates));

    const fileInput = document.getElementById('aePdfFile');
    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        const v = HamkhanValidation.validatePdfFile(file);
        document.getElementById('errAeFile').textContent = v.valid ? '' : v.message;
        document.getElementById('aeFilePreview').textContent = file && v.valid
            ? `فایل انتخاب‌شده: ${file.name} (${HamkhanUI.formatBytes(file.size)})`
            : 'اعتبارسنجی امنیتی نهایی و Magic Bytes در فاز Backend اجرا می‌شود.';
    });

    document.getElementById('articleForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const title = titleInput.value.trim();
        const authors = authorsInput.value.split(/[،,]/).map(s => s.trim()).filter(Boolean);
        const keywords = document.getElementById('aeKeywords').value.split(/[،,]/).map(s => s.trim()).filter(Boolean);
        const year = Number(yearInput.value);
        const catIds = [...catBox.querySelectorAll('input[name="aeCat"]:checked')].map(c => Number(c.value));
        const file = fileInput.files[0] || null;
        const fileCheck = HamkhanValidation.validatePdfFile(file);

        let hasErr = false;
        const setErr = (id, msg) => { document.getElementById(id).textContent = msg; if (msg) hasErr = true; };
        setErr('errAeTitle', title.length < 3 ? 'عنوان مقاله الزامی است.' : '');
        setErr('errAeAuthors', authors.length === 0 ? 'حداقل یک نویسنده وارد کنید.' : '');
        setErr('errAeYear', (!year || year < 1950 || year > 2030) ? 'سال انتشار معتبر وارد کنید.' : '');
        setErr('errAeCategories', catIds.length === 0 ? 'حداقل یک دسته‌بندی انتخاب کنید.' : '');
        setErr('errAeFile', fileCheck.valid ? '' : fileCheck.message);
        if (hasErr) return;

        const res = MockDataService.saveArticle({
            articleId: editId,
            title, authors, keywords,
            publicationYear: year,
            doi: doiInput.value.trim() || null,
            venueOrJournal: document.getElementById('aeVenue').value,
            abstractText: document.getElementById('aeAbstract').value,
            externalAccessUrl: document.getElementById('aeExternalUrl').value,
            categoryIds: catIds,
            personalPriority: document.getElementById('aePriority').value,
            pdfFile: file
        }, user.userId);

        if (!res.ok) {
            HamkhanUI.showToast(res.error, 'error');
            checkDuplicates();
            return;
        }
        HamkhanUI.showToast(editId ? 'مشخصات مقاله با موفقیت ویرایش شد.' : 'مقاله جدید با موفقیت ثبت و به کتابخانه اضافه شد.', 'success');
        setTimeout(() => { window.location.href = `/Researcher/ArticleDetails?id=${res.data.articleId}`; }, 500);
    });
}

// ================= PG-09: Personal Reading Workspace =================
function initWorkspace(user) {
    const myItems = MockDataService.getUserArticles(user.userId);
    const select = document.getElementById('wsArticleSelect');
    if (myItems.length === 0) {
        document.getElementById('wsHeaderCard').innerHTML = '<div class="hk-empty-state">ابتدا مقاله‌ای به کتابخانه شخصی خود اضافه کنید.</div>';
        return;
    }

    select.innerHTML = myItems.map(i => `<option value="${i.userArticleId}">${HamkhanUI.escapeHtml(i.article?.title)}</option>`).join('');
    const params = new URLSearchParams(window.location.search);
    const paramUaId = Number(params.get('userArticleId'));
    if (paramUaId && myItems.some(i => i.userArticleId === paramUaId)) {
        select.value = String(paramUaId);
    }

    function loadWorkspace() {
        const uaId = Number(select.value);
        const item = MockDataService.getUserArticles(user.userId).find(i => i.userArticleId === uaId);
        if (!item) return;

        const st = HamkhanUI.statusMeta(item.readingStatus);
        document.getElementById('wsHeaderCard').innerHTML = `
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                    <div class="fw-bold" style="font-size:1.05rem;">${HamkhanUI.escapeHtml(item.article?.title)}</div>
                    <div class="text-muted" style="font-size:0.82rem;">${HamkhanUI.escapeHtml((item.article?.authors || []).join('، '))} • DOI: <span class="ltr-inline">${HamkhanUI.escapeHtml(item.article?.doi || '—')}</span></div>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <span class="hk-badge ${st.cls}">${st.label}</span>
                    <a href="/Researcher/ArticleDetails?id=${item.articleId}" class="hk-btn hk-btn-secondary hk-btn-sm">جزئیات مقاله</a>
                </div>
            </div>`;

        // Summary
        const sum = MockDataService.getSummaryByUserArticle(uaId);
        document.getElementById('wsSumTitle').value = sum ? sum.summaryTitle : '';
        document.getElementById('wsSumContent').value = sum ? sum.contentText : '';
        document.getElementById('wsSumFindings').value = sum ? (sum.keyFindings || []).join('\n') : '';
        const sumAtts = sum ? MockDataService.getAttachmentsForSummary(sum.summaryId) : [];
        document.getElementById('wsSumAttachments').innerHTML = sumAtts.map(a =>
            `<span class="hk-badge badge-teal ltr-inline">📎 ${HamkhanUI.escapeHtml(a.originalFileName)} (${HamkhanUI.formatBytes(a.fileSizeBytes)})</span>`
        ).join(' ');

        // Private Notes (BR-09)
        const notes = MockDataService.getPersonalNotes(uaId, user.userId);
        const notesList = document.getElementById('wsNotesList');
        if (notes.length === 0) {
            notesList.innerHTML = '<div class="hk-empty-state">هنوز یادداشت خصوصی برای این مقاله ثبت نکرده‌اید.</div>';
        } else {
            notesList.innerHTML = notes.map(n => `
                <div class="hk-note-item">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                        <span class="hk-badge badge-private">${n.pageReference ? `صفحه ${HamkhanUI.toPersianDigits(n.pageReference)}` : 'یادداشت کلی'}</span>
                        <span class="text-muted" style="font-size:0.76rem;">${HamkhanUI.formatDateFa(n.updatedAt)}</span>
                    </div>
                    <p class="mb-2" style="font-size:0.9rem;">${HamkhanUI.escapeHtml(n.noteText)}</p>
                    <div class="d-flex gap-1">
                        <button type="button" class="hk-btn hk-btn-secondary hk-btn-sm ws-edit-note" data-id="${n.personalNoteId}">ویرایش</button>
                        <button type="button" class="hk-btn hk-btn-danger hk-btn-sm ws-del-note" data-id="${n.personalNoteId}">حذف</button>
                    </div>
                </div>`).join('');

            notesList.querySelectorAll('.ws-edit-note').forEach(btn => {
                btn.addEventListener('click', () => {
                    const note = notes.find(x => x.personalNoteId === Number(btn.getAttribute('data-id')));
                    if (!note) return;
                    document.getElementById('wsNoteId').value = note.personalNoteId;
                    document.getElementById('wsNoteText').value = note.noteText;
                    document.getElementById('wsNotePage').value = note.pageReference || '';
                    document.getElementById('wsSaveNoteBtn').textContent = 'ذخیره ویرایش یادداشت';
                    document.getElementById('wsCancelNoteEdit').classList.remove('d-none');
                });
            });

            notesList.querySelectorAll('.ws-del-note').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const ok = await HamkhanUI.confirmAction('حذف یادداشت خصوصی', 'آیا این یادداشت شخصی حذف شود؟');
                    if (!ok) return;
                    MockDataService.deletePersonalNote(btn.getAttribute('data-id'), user.userId);
                    HamkhanUI.showToast('یادداشت خصوصی حذف شد.', 'success');
                    loadWorkspace();
                });
            });
        }
    }

    select.addEventListener('change', loadWorkspace);

    document.getElementById('wsSummaryForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const uaId = Number(select.value);
        const title = document.getElementById('wsSumTitle').value.trim();
        const content = document.getElementById('wsSumContent').value.trim();
        const findings = document.getElementById('wsSumFindings').value.split('\n').map(s => s.trim()).filter(Boolean);
        const file = document.getElementById('wsSumFile').files[0] || null;
        if (title.length < 2 || content.length < 5) {
            HamkhanUI.showToast('عنوان و متن خلاصه باید کامل وارد شوند.', 'error');
            return;
        }
        const v = HamkhanValidation.validatePdfFile(file);
        if (!v.valid) { HamkhanUI.showToast(v.message, 'error'); return; }

        MockDataService.saveSummary(uaId, { summaryTitle: title, contentText: content, keyFindings: findings, attachmentFile: file }, user.userId);
        document.getElementById('wsSumFile').value = '';
        HamkhanUI.showToast('خلاصه مقاله با موفقیت ذخیره شد.', 'success');
        loadWorkspace();
    });

    document.getElementById('wsDeleteSummaryBtn').addEventListener('click', async () => {
        const ok = await HamkhanUI.confirmAction('حذف خلاصه مقاله', 'آیا از حذف خلاصه این مقاله اطمینان دارید؟');
        if (!ok) return;
        MockDataService.deleteSummary(Number(select.value));
        HamkhanUI.showToast('خلاصه مقاله حذف شد.', 'success');
        loadWorkspace();
    });

    document.getElementById('wsCancelNoteEdit').addEventListener('click', () => {
        document.getElementById('wsNoteId').value = '';
        document.getElementById('wsNoteText').value = '';
        document.getElementById('wsNotePage').value = '';
        document.getElementById('wsSaveNoteBtn').textContent = '+ ثبت یادداشت خصوصی';
        document.getElementById('wsCancelNoteEdit').classList.add('d-none');
    });

    document.getElementById('wsNoteForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const noteText = document.getElementById('wsNoteText').value.trim();
        if (!noteText) { HamkhanUI.showToast('متن یادداشت نمی‌تواند خالی باشد.', 'error'); return; }
        const res = MockDataService.savePersonalNote(Number(select.value), {
            personalNoteId: document.getElementById('wsNoteId').value || null,
            noteText,
            pageReference: document.getElementById('wsNotePage').value || null
        }, user.userId);
        if (res.ok) {
            document.getElementById('wsCancelNoteEdit').click();
            HamkhanUI.showToast('یادداشت خصوصی شما ذخیره شد.', 'success');
            loadWorkspace();
        }
    });

    loadWorkspace();
}
