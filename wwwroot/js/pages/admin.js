/**
 * Page Controllers for Group 4: Admin Panel (PG-14 to PG-17) — Phase 3 Real API
 */
document.addEventListener('hamkhan:ready', async (e) => {
    const { user, pageId } = e.detail;
    if (!user || user.role !== 'Administrator') return;

    if (pageId === 'PG-14') await initAdminOverview();
    if (pageId === 'PG-15') await initAdminUsers();
    if (pageId === 'PG-16') await initAdminCategories();
    if (pageId === 'PG-17') await initAdminReports();
});

// ================= PG-14: Admin Overview =================
async function initAdminOverview() {
    const res = await ApiService.getAdminOverview();
    if (!res.ok || !res.data) {
        HamkhanUI.showToast(res.error, 'error');
        return;
    }

    const d = res.data;
    document.getElementById('admKpiGrid').innerHTML = `
        <div class="hk-kpi-card"><span class="hk-kpi-label">کل کاربران سامانه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(d.totalUsers)}</span><span class="hk-kpi-meta">${HamkhanUI.toPersianDigits(d.activeUsers)} فعال — ${HamkhanUI.toPersianDigits(d.inactiveUsers)} غیرفعال</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">مقالات ثبت‌شده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(d.totalArticles)}</span><span class="hk-kpi-meta">در ${HamkhanUI.toPersianDigits(d.totalCategories)} دسته‌بندی علمی</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">اشتراک‌گذاری‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(d.totalShares)}</span><span class="hk-kpi-meta">${HamkhanUI.toPersianDigits(d.activeShares)} اشتراک فعال</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">نظرات و ارزیابی‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(d.totalComments + d.totalReviews)}</span><span class="hk-kpi-meta">${HamkhanUI.toPersianDigits(d.totalComments)} نظر — ${HamkhanUI.toPersianDigits(d.totalReviews)} ارزیابی</span></div>
    `;

    HamkhanCharts.renderBarChart(document.getElementById('admCatChart'), d.articlesPerCategory || []);

    HamkhanCharts.renderDonutChart(document.getElementById('admStatusDonut'), [
        { label: 'در صف مطالعه', value: d.toReadCount, color: '#38BDF8' },
        { label: 'در حال مطالعه', value: d.inProgressCount, color: '#F59E0B' },
        { label: 'تکمیل‌شده', value: d.completedCount, color: '#10B981' }
    ], 'مداخل مطالعه');

    const avgRev = Number(d.averageReviewScore || 0).toFixed(2);
    document.getElementById('admSummaryTable').innerHTML = `
        <div class="hk-table-wrap"><table class="hk-table">
            <thead><tr><th>شاخص کلان سامانه</th><th>مقدار تجمیعی</th><th>توضیح حریم خصوصی</th></tr></thead>
            <tbody>
                <tr><td>تعداد کل مداخل مطالعه (UserArticles)</td><td class="fw-bold">${HamkhanUI.toPersianDigits(d.totalUserArticles)}</td><td>شاخص عددی بدون دسترسی به یادداشت‌های شخصی</td></tr>
                <tr><td>میانگین امتیاز ارزیابی‌های ساختاریافته</td><td class="fw-bold">${HamkhanUI.toPersianDigits(avgRev)} از ۵</td><td>محاسبه‌شده از ${HamkhanUI.toPersianDigits(d.totalReviews)} ارزیابی سه‌معیاره</td></tr>
                <tr><td>تعداد فایل‌های پیوست ثبت‌شده</td><td class="fw-bold">${HamkhanUI.toPersianDigits(d.totalAttachments)}</td><td>مجموع فایل‌های مقاله و ضمائم خلاصه</td></tr>
            </tbody>
        </table></div>`;

    const auditContainer = document.getElementById('admAuditLogTable');
    const refreshBtn = document.getElementById('admAuditRefreshBtn');

    async function loadAuditLogs() {
        if (!auditContainer) return;
        const aRes = await ApiService.getAdminAuditLogs(10);
        if (!aRes.ok) {
            auditContainer.innerHTML = `<div class="hk-empty-state">${HamkhanUI.escapeHtml(aRes.error || 'خطا در دریافت رویدادهای ممیزی.')}</div>`;
            return;
        }

        const logs = Array.isArray(aRes.data) ? aRes.data : [];
        if (logs.length === 0) {
            auditContainer.innerHTML = '<div class="hk-empty-state">هنوز هیچ رویداد ممیزی در سامانه ثبت نشده است.</div>';
            return;
        }

        auditContainer.innerHTML = `
            <div class="hk-table-wrap"><table class="hk-table">
                <thead><tr><th>زمان</th><th>رویداد</th><th>عامل</th><th>هدف</th><th>وضعیت</th><th>جزئیات عملیاتی</th></tr></thead>
                <tbody>${logs.map(item => {
                    const actionLabel = window.HamkhanMessages
                        ? HamkhanMessages.formatAuditAction(item.actionCode)
                        : (item.actionCode || '');
                    const isSuccess = String(item.outcome || '').toUpperCase() === 'SUCCESS';
                    const targetDisplay = [item.targetType, item.targetId].filter(Boolean).join(' #');
                    return `<tr>
                        <td>${HamkhanUI.formatDateFa(item.timestampUtc)}</td>
                        <td class="fw-bold">${HamkhanUI.escapeHtml(actionLabel)}</td>
                        <td>${HamkhanUI.escapeHtml(item.actorName || 'سیستم')}</td>
                        <td class="ltr-inline">${HamkhanUI.escapeHtml(targetDisplay)}</td>
                        <td><span class="hk-badge ${isSuccess ? 'badge-completed' : 'badge-danger'}">${isSuccess ? 'موفق' : 'ردشده'}</span></td>
                        <td class="ltr-inline">${HamkhanUI.escapeHtml(item.details || '')}</td>
                    </tr>`;
                }).join('')}</tbody>
            </table></div>`;
    }

    refreshBtn?.addEventListener('click', () => loadAuditLogs());
    await loadAuditLogs();
}

// ================= PG-15: User Management =================
async function initAdminUsers() {
    const searchEl = document.getElementById('auSearch');
    const roleEl = document.getElementById('auRoleFilter');
    const stEl = document.getElementById('auStatusFilter');
    const tbody = document.getElementById('auTableBody');
    const pagEl = document.getElementById('auPagination');
    let page = 1;
    const PAGE_SIZE = 5;

    async function render() {
        const res = await ApiService.getAdminUsers({
            query: (searchEl.value || '').trim() || undefined,
            role: roleEl.value !== 'ALL' ? roleEl.value : undefined,
            status: stEl.value !== 'ALL' ? stEl.value : undefined,
            page,
            pageSize: PAGE_SIZE
        });

        if (!res.ok || !res.data) {
            HamkhanUI.showToast(res.error, 'error');
            return;
        }

        const paged = res.data;
        page = paged.page;
        const rows = paged.items || [];

        if (rows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7"><div class="hk-empty-state">کاربری با این فیلتر یافت نشد.</div></td></tr>';
            pagEl.innerHTML = '';
            return;
        }

        tbody.innerHTML = rows.map(u => `
            <tr>
                <td class="fw-bold">${HamkhanUI.escapeHtml(u.fullName)}</td>
                <td class="ltr-inline">${HamkhanUI.escapeHtml(u.email)}</td>
                <td>${HamkhanUI.escapeHtml(u.academicAffiliation)}</td>
                <td><span class="hk-badge ${u.role === 'Administrator' ? 'badge-private' : 'badge-teal'}">${u.role === 'Administrator' ? 'مدیر سامانه' : 'پژوهشگر'}</span></td>
                <td><span class="hk-badge ${u.isActive ? 'badge-completed' : 'badge-danger'}">${u.isActive ? 'فعال' : 'غیرفعال'}</span></td>
                <td>${HamkhanUI.formatDateFa(u.createdAt)}</td>
                <td>
                    <button type="button" class="hk-btn ${u.isActive ? 'hk-btn-danger' : 'hk-btn-primary'} hk-btn-sm au-toggle-btn" data-id="${u.userId}">
                        ${u.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                    </button>
                </td>
            </tr>`).join('');

        tbody.querySelectorAll('.au-toggle-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const tRes = await ApiService.toggleUserActive(btn.getAttribute('data-id'));
                HamkhanUI.showToast(tRes.ok ? 'وضعیت حساب کاربر به‌روزرسانی شد.' : tRes.error, tRes.ok ? 'success' : 'error');
                if (tRes.ok) await render();
            });
        });

        pagEl.innerHTML = Array.from({ length: paged.totalPages }, (_, i) => i + 1).map(p =>
            `<button type="button" class="hk-page-btn ${p === page ? 'active' : ''}" data-p="${p}">${HamkhanUI.toPersianDigits(p)}</button>`
        ).join('');
        pagEl.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { page = Number(b.getAttribute('data-p')); render(); }));
    }

    let userSearchTimer = null;
    searchEl.addEventListener('input', () => {
        clearTimeout(userSearchTimer);
        userSearchTimer = setTimeout(() => { page = 1; render(); }, 250);
    });
    roleEl.addEventListener('change', () => { page = 1; render(); });
    stEl.addEventListener('change', () => { page = 1; render(); });
    await render();
}

// ================= PG-16: Categories Management =================
async function initAdminCategories() {
    const tbody = document.getElementById('acTableBody');
    const searchEl = document.getElementById('acSearch');
    const form = document.getElementById('acForm');
    const cancelBtn = document.getElementById('acCancelBtn');

    const delModal = document.getElementById('acDeleteModal');
    const delSummary = document.getElementById('acDeleteSummary');
    const delDepsBox = document.getElementById('acDeleteDepsBox');
    const delDepsAlert = document.getElementById('acDeleteDepsAlert');
    const repWrap = document.getElementById('acReplacementWrap');
    const repSelect = document.getElementById('acReplacementSelect');
    const noRepAlert = document.getElementById('acNoReplacementAlert');
    const delConfirmBtn = document.getElementById('acDeleteConfirmBtn');
    const delCancelBtn = document.getElementById('acDeleteCancelBtn');
    const delCloseBtn = document.getElementById('acDeleteCloseBtn');
    let pendingDeleteId = null;
    let allCatsCache = [];

    function closeDeleteModal() {
        pendingDeleteId = null;
        delModal?.classList.remove('show');
    }

    function openDeleteModal(catId) {
        const cat = allCatsCache.find(x => x.categoryId === Number(catId));
        if (!cat) return;

        pendingDeleteId = cat.categoryId;
        const artCount = Number(cat.articleCount || 0);
        const replacements = allCatsCache.filter(x => x.categoryId !== cat.categoryId);

        if (artCount === 0) {
            delSummary.innerHTML = `آیا از حذف دائمی دسته‌بندی <strong>«${HamkhanUI.escapeHtml(cat.name)}»</strong> اطمینان دارید؟ هیچ مقاله‌ای به این دسته‌بندی متصل نیست و این عملیات قابل بازگشت نخواهد بود.`;
            delDepsBox.classList.add('d-none');
            delConfirmBtn.disabled = false;
            delConfirmBtn.textContent = 'تأیید و حذف دائمی';
        } else {
            delSummary.innerHTML = `دسته‌بندی <strong>«${HamkhanUI.escapeHtml(cat.name)}»</strong> دارای مقاله وابسته است و امکان حذف مستقیم بدون تعیین تکلیف مقالات وجود ندارد.`;
            delDepsBox.classList.remove('d-none');
            delDepsAlert.innerHTML = `تعداد <strong>${HamkhanUI.toPersianDigits(artCount)} مقاله</strong> به دسته‌بندی «${HamkhanUI.escapeHtml(cat.name)}» متصل است.`;

            if (replacements.length > 0) {
                repWrap.classList.remove('d-none');
                noRepAlert.classList.add('d-none');
                repSelect.innerHTML = replacements.map(r =>
                    `<option value="${r.categoryId}">${HamkhanUI.escapeHtml(r.name)}${r.isActive ? '' : ' (غیرفعال)'}</option>`
                ).join('');
                delConfirmBtn.disabled = false;
                delConfirmBtn.textContent = 'انتقال مقالات و حذف دائمی';
            } else {
                repWrap.classList.add('d-none');
                noRepAlert.classList.remove('d-none');
                repSelect.innerHTML = '';
                delConfirmBtn.disabled = true;
                delConfirmBtn.textContent = 'ابتدا دسته‌بندی جدید بسازید';
            }
        }

        delModal?.classList.add('show');
    }

    delCloseBtn?.addEventListener('click', closeDeleteModal);
    delCancelBtn?.addEventListener('click', closeDeleteModal);
    delModal?.addEventListener('click', (e) => { if (e.target === delModal) closeDeleteModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && delModal?.classList.contains('show')) closeDeleteModal(); });

    delConfirmBtn?.addEventListener('click', async () => {
        if (!pendingDeleteId) return;
        const repVal = repSelect && !repWrap.classList.contains('d-none') ? Number(repSelect.value) : null;
        const res = await ApiService.deleteCategory(pendingDeleteId, repVal);
        if (!res.ok) {
            HamkhanUI.showToast(res.error, 'error');
            return;
        }
        if (Number(document.getElementById('acId').value) === pendingDeleteId) {
            resetForm();
        }
        closeDeleteModal();
        await render();
        const d = res.data;
        if (d && d.movedCount > 0) {
            HamkhanUI.showToast(
                `دسته‌بندی «${d.deletedName}» حذف شد و ${HamkhanUI.toPersianDigits(d.movedCount)} مقاله به «${d.replacementName}» منتقل گردید.`,
                'success'
            );
        } else {
            HamkhanUI.showToast(`دسته‌بندی «${d?.deletedName || ''}» به‌صورت دائمی حذف شد.`, 'success');
        }
    });

    function resetForm() {
        document.getElementById('acId').value = '';
        document.getElementById('acName').value = '';
        document.getElementById('acSlug').value = '';
        document.getElementById('acDesc').value = '';
        document.getElementById('acFormTitle').textContent = 'افزودن دسته‌بندی جدید';
        cancelBtn.classList.add('d-none');
    }

    async function render() {
        const allRes = await ApiService.getAdminCategories();
        if (!allRes.ok) { HamkhanUI.showToast(allRes.error, 'error'); return; }
        allCatsCache = Array.isArray(allRes.data) ? allRes.data : [];

        const q = (searchEl.value || '').trim().toLowerCase();
        const cats = q
            ? allCatsCache.filter(c => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q))
            : allCatsCache;

        tbody.innerHTML = cats.map(c => `<tr>
            <td class="fw-bold">${HamkhanUI.escapeHtml(c.name)}</td>
            <td class="ltr-inline">${HamkhanUI.escapeHtml(c.slug)}</td>
            <td>${HamkhanUI.toPersianDigits(c.articleCount || 0)} مقاله</td>
            <td><span class="hk-badge ${c.isActive ? 'badge-completed' : 'badge-danger'}">${c.isActive ? 'فعال' : 'غیرفعال'}</span></td>
            <td>
                <div class="d-flex gap-1 flex-wrap">
                    <button type="button" class="hk-btn hk-btn-secondary hk-btn-sm ac-edit" data-id="${c.categoryId}">ویرایش</button>
                    <button type="button" class="hk-btn hk-btn-outline hk-btn-sm ac-toggle" data-id="${c.categoryId}">${c.isActive ? 'غیرفعال' : 'فعال'}</button>
                    <button type="button" class="hk-btn hk-btn-danger hk-btn-sm ac-delete" data-id="${c.categoryId}" aria-label="حذف دسته‌بندی ${HamkhanUI.escapeHtml(c.name)}">حذف</button>
                </div>
            </td>
        </tr>`).join('') || '<tr><td colspan="5"><div class="hk-empty-state">دسته‌بندی یافت نشد.</div></td></tr>';

        tbody.querySelectorAll('.ac-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                const c = allCatsCache.find(x => x.categoryId === Number(btn.getAttribute('data-id')));
                if (!c) return;
                document.getElementById('acId').value = c.categoryId;
                document.getElementById('acName').value = c.name;
                document.getElementById('acSlug').value = c.slug;
                document.getElementById('acDesc').value = c.description || '';
                document.getElementById('acFormTitle').textContent = 'ویرایش دسته‌بندی علمی';
                cancelBtn.classList.remove('d-none');
            });
        });

        tbody.querySelectorAll('.ac-toggle').forEach(btn => {
            btn.addEventListener('click', async () => {
                const res = await ApiService.toggleCategoryActive(btn.getAttribute('data-id'));
                HamkhanUI.showToast(res.ok ? 'وضعیت دسته‌بندی تغییر کرد.' : res.error, res.ok ? 'success' : 'error');
                if (res.ok) await render();
            });
        });

        tbody.querySelectorAll('.ac-delete').forEach(btn => {
            btn.addEventListener('click', () => openDeleteModal(btn.getAttribute('data-id')));
        });
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const catId = Number(document.getElementById('acId').value) || null;
        const payload = {
            name: document.getElementById('acName').value,
            slug: document.getElementById('acSlug').value,
            description: document.getElementById('acDesc').value,
            isActive: true
        };
        const res = catId
            ? await ApiService.updateCategory(catId, payload)
            : await ApiService.createCategory(payload);

        HamkhanUI.showToast(res.ok ? 'دسته‌بندی با موفقیت ذخیره شد.' : res.error, res.ok ? 'success' : 'error');
        if (res.ok) { resetForm(); await render(); }
    });

    cancelBtn.addEventListener('click', resetForm);
    searchEl.addEventListener('input', () => render());
    await render();
}

// ================= PG-17: 5 Analytical Reports (RPT-01 to RPT-05) =================
async function initAdminReports() {
    let activeRpt = 'RPT-01';
    const timeEl = document.getElementById('rptTimeFilter');
    const catEl = document.getElementById('rptCatFilter');
    const statusEl = document.getElementById('rptStatusFilter');
    const exportBtn = document.getElementById('rptExportCsvBtn');
    const kpiRow = document.getElementById('rptKpiRow');
    const chartBox = document.getElementById('rptChartBox');
    const tableBox = document.getElementById('rptTableBox');
    const chartTitle = document.getElementById('rptChartTitle');
    const tableTitle = document.getElementById('rptTableTitle');

    const catsRes = await ApiService.getAdminCategories();
    if (catsRes.ok && Array.isArray(catsRes.data)) {
        catsRes.data.forEach(c => {
            catEl.insertAdjacentHTML('beforeend', `<option value="${c.categoryId}">${HamkhanUI.escapeHtml(c.name)}</option>`);
        });
    }

    function getCurrentReportParams() {
        return {
            time: timeEl.value,
            categoryId: catEl.value !== 'ALL' ? catEl.value : undefined,
            status: statusEl.value
        };
    }

    function renderEmpty(title) {
        kpiRow.innerHTML = `<div class="hk-kpi-card"><span class="hk-kpi-label">${title}</span><span class="hk-kpi-value">۰</span><span class="hk-kpi-meta">حالت بدون داده</span></div>`;
        chartBox.innerHTML = '<div class="hk-empty-state">هیچ رکوردی در بازه زمانی یا فیلتر انتخاب‌شده یافت نشد.</div>';
        tableBox.innerHTML = '<div class="hk-empty-state">جدول این گزارش برای فیلتر فعلی خالی است.</div>';
    }

    async function render() {
        document.querySelectorAll('#rptTabs [data-rpt]').forEach(btn => {
            const isAct = btn.getAttribute('data-rpt') === activeRpt;
            btn.className = `hk-btn ${isAct ? 'hk-btn-primary' : 'hk-btn-secondary'} hk-btn-sm`;
        });

        const res = await ApiService.getAdminReport(activeRpt, getCurrentReportParams());

        if (!res.ok || !res.data) {
            HamkhanUI.showToast(res.error, 'error');
            return;
        }

        const r = res.data;
        const m = r.metrics || {};

        if (activeRpt === 'RPT-01') {
            chartTitle.textContent = 'RPT-01: روند ثبت‌نام کاربران به تفکیک ماه';
            tableTitle.textContent = 'جدول شاخص ثبت‌نام و نرخ فعالیت پژوهشگران';
            if (r.isEmpty) return renderEmpty('ثبت‌نام کاربران');

            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">تعداد کاربران فیلترشده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.total)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">کاربران فعال</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.active)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">نرخ فعالیت حساب‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.activeRate)}٪</span></div>
            `;
            HamkhanCharts.renderBarChart(chartBox, r.chart || []);
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>کاربر</th><th>نقش</th><th>وضعیت</th><th>تاریخ ثبت‌نام</th></tr></thead><tbody>${(r.rows || []).map(u => `<tr><td>${HamkhanUI.escapeHtml(u.fullName)}</td><td>${u.role === 'Administrator' ? 'مدیر سامانه' : 'پژوهشگر'}</td><td>${u.isActive ? 'فعال' : 'غیرفعال'}</td><td>${HamkhanUI.formatDateFa(u.createdAt)}</td></tr>`).join('')}</tbody></table></div>`;
        } else if (activeRpt === 'RPT-02') {
            chartTitle.textContent = 'RPT-02: توزیع مقالات بر حسب دسته‌بندی علمی';
            tableTitle.textContent = 'جدول توزیع مقالات به تفکیک سال انتشار';
            if (r.isEmpty) return renderEmpty('توزیع مقالات');

            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">مجموع مقالات</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.total)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">دارای DOI معتبر</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.withDoi)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">فاقد DOI</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.withoutDoi)}</span></div>
            `;
            HamkhanCharts.renderBarChart(chartBox, r.chart || []);
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>سال انتشار</th><th>تعداد مقالات</th></tr></thead><tbody>${(r.rows || []).map(row => `<tr><td>${HamkhanUI.toPersianDigits(row.year)}</td><td class="fw-bold">${HamkhanUI.toPersianDigits(row.count)}</td></tr>`).join('')}</tbody></table></div>`;
        } else if (activeRpt === 'RPT-03') {
            chartTitle.textContent = 'RPT-03: قیف وضعیت مطالعه (Reading Funnel)';
            tableTitle.textContent = 'جدول تفکیک وضعیت‌های مطالعه و نرخ تکمیل';
            if (r.isEmpty) return renderEmpty('قیف مطالعه');

            const total = Number(m.total || 1);
            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">کل مداخل مطالعه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.total)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">تکمیل‌شده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.completed)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">نرخ تکمیل مطالعه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.completionRate)}٪</span></div>
            `;
            HamkhanCharts.renderDonutChart(chartBox, [
                { label: 'در صف مطالعه', value: Number(m.toRead || 0), color: '#38BDF8' },
                { label: 'در حال مطالعه', value: Number(m.inProgress || 0), color: '#F59E0B' },
                { label: 'تکمیل‌شده', value: Number(m.completed || 0), color: '#10B981' }
            ], 'کل مداخل');
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>مرحله قیف</th><th>تعداد</th><th>سهم درصدی</th></tr></thead><tbody>
                <tr><td>در صف مطالعه (TO_READ)</td><td>${HamkhanUI.toPersianDigits(m.toRead)}</td><td>${HamkhanUI.toPersianDigits(Math.round((Number(m.toRead || 0) / total) * 100))}٪</td></tr>
                <tr><td>در حال مطالعه (IN_PROGRESS)</td><td>${HamkhanUI.toPersianDigits(m.inProgress)}</td><td>${HamkhanUI.toPersianDigits(Math.round((Number(m.inProgress || 0) / total) * 100))}٪</td></tr>
                <tr><td>تکمیل‌شده (COMPLETED)</td><td>${HamkhanUI.toPersianDigits(m.completed)}</td><td>${HamkhanUI.toPersianDigits(m.completionRate)}٪</td></tr>
            </tbody></table></div>`;
        } else if (activeRpt === 'RPT-04') {
            chartTitle.textContent = 'RPT-04: الگوی فعال‌سازی ۵ مجوز اشتراک‌گذاری';
            tableTitle.textContent = 'جدول شاخص‌های اشتراک فعال و لغوشده';
            if (r.isEmpty) return renderEmpty('اشتراک‌گذاری‌ها');

            const total = Number(m.total || 1);
            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">کل اشتراک‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.total)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">اشتراک‌های فعال</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.active)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">اشتراک‌های لغوشده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.revoked)}</span></div>
            `;
            const permItems = r.chart || [];
            HamkhanCharts.renderBarChart(chartBox, permItems);
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>مجوز اشتراک</th><th>تعداد فعال</th><th>نرخ استفاده</th></tr></thead><tbody>${permItems.map(p => `<tr><td class="ltr-inline">${HamkhanUI.escapeHtml(p.label)}</td><td>${HamkhanUI.toPersianDigits(p.value)}</td><td>${HamkhanUI.toPersianDigits(Math.round((Number(p.value) / total) * 100))}٪</td></tr>`).join('')}</tbody></table></div>`;
        } else if (activeRpt === 'RPT-05') {
            chartTitle.textContent = 'RPT-05: میانگین سه معیار ارزیابی علمی مقالات';
            tableTitle.textContent = 'جدول مشارکت در بازخورد (نظرات کلی، بخش‌محور و ارزیابی‌ها)';
            if (r.isEmpty) return renderEmpty('مشارکت در بازخورد');

            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">کل نظرات ثبت‌شده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.totalComments)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">نظرات بخش‌محور (امتیازی)</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(m.sectionComments)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">میانگین روش‌شناسی</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(Number(m.avgMethodology || 0).toFixed(2))} / ۵</span></div>
            `;
            HamkhanCharts.renderBarChart(chartBox, [
                { label: 'ارتباط (Relevance)', value: Number(m.avgRelevance || 0) },
                { label: 'وضوح بیان (Clarity)', value: Number(m.avgClarity || 0) },
                { label: 'روش‌شناسی (Methodology)', value: Number(m.avgMethodology || 0) }
            ], ' / ۵');
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>شاخص بازخورد</th><th>مقدار</th></tr></thead><tbody>
                <tr><td>نظرات کلی روی مقالات</td><td class="fw-bold">${HamkhanUI.toPersianDigits(m.generalComments)}</td></tr>
                <tr><td>نظرات بخش‌محور (دارای عنوان بخش و صفحه)</td><td class="fw-bold">${HamkhanUI.toPersianDigits(m.sectionComments)}</td></tr>
                <tr><td>تعداد ارزیابی‌های سه‌معیاره تکمیل‌شده</td><td class="fw-bold">${HamkhanUI.toPersianDigits(m.totalReviews)}</td></tr>
            </tbody></table></div>`;
        }
    }

    exportBtn?.addEventListener('click', () => {
        const url = ApiService.getAdminReportExportUrl(activeRpt, getCurrentReportParams());
        window.location.href = url;
    });

    document.querySelectorAll('#rptTabs [data-rpt]').forEach(btn => {
        btn.addEventListener('click', () => { activeRpt = btn.getAttribute('data-rpt'); render(); });
    });
    [timeEl, catEl, statusEl].forEach(el => el.addEventListener('change', () => render()));
    await render();
}
