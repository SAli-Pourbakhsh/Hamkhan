/**
 * Page Controllers for Group 4: Admin Panel (PG-14 to PG-17)
 */
document.addEventListener('hamkhan:ready', (e) => {
    const { user, pageId } = e.detail;
    if (!user || user.role !== 'Administrator') return;

    if (pageId === 'PG-14') initAdminOverview();
    if (pageId === 'PG-15') initAdminUsers(user);
    if (pageId === 'PG-16') initAdminCategories();
    if (pageId === 'PG-17') initAdminReports();
});

// ================= PG-14: Admin Overview =================
function initAdminOverview() {
    const db = MockDataService.getDb();
    const totalUsers = db.users.length;
    const activeUsers = db.users.filter(u => u.isActive).length;
    const inactiveUsers = totalUsers - activeUsers;
    const totalArticles = db.articles.length;
    const totalCats = db.categories.length;
    const totalShares = db.articleShares.length;
    const activeShares = db.articleShares.filter(s => s.isActive).length;

    document.getElementById('admKpiGrid').innerHTML = `
        <div class="hk-kpi-card"><span class="hk-kpi-label">کل کاربران سامانه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(totalUsers)}</span><span class="hk-kpi-meta">${HamkhanUI.toPersianDigits(activeUsers)} فعال • ${HamkhanUI.toPersianDigits(inactiveUsers)} غیرفعال</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">مقالات ثبت‌شده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(totalArticles)}</span><span class="hk-kpi-meta">در ${HamkhanUI.toPersianDigits(totalCats)} دسته‌بندی علمی</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">اشتراک‌گذاری‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(totalShares)}</span><span class="hk-kpi-meta">${HamkhanUI.toPersianDigits(activeShares)} اشتراک فعال</span></div>
        <div class="hk-kpi-card"><span class="hk-kpi-label">نظرات و ارزیابی‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(db.comments.length + db.reviews.length)}</span><span class="hk-kpi-meta">${HamkhanUI.toPersianDigits(db.comments.length)} نظر • ${HamkhanUI.toPersianDigits(db.reviews.length)} ارزیابی</span></div>
    `;

    const catItems = db.categories.map(c => ({
        label: c.name,
        value: db.articleCategories.filter(ac => ac.categoryId === c.categoryId).length
    }));
    HamkhanCharts.renderBarChart(document.getElementById('admCatChart'), catItems);

    const toRead = db.userArticles.filter(u => u.readingStatus === 'TO_READ').length;
    const inProg = db.userArticles.filter(u => u.readingStatus === 'IN_PROGRESS').length;
    const completed = db.userArticles.filter(u => u.readingStatus === 'COMPLETED').length;
    HamkhanCharts.renderDonutChart(document.getElementById('admStatusDonut'), [
        { label: 'در صف مطالعه', value: toRead, color: '#38BDF8' },
        { label: 'در حال مطالعه', value: inProg, color: '#F59E0B' },
        { label: 'تکمیل‌شده', value: completed, color: '#10B981' }
    ], 'مداخل مطالعه');

    const avgRev = db.reviews.length
        ? (db.reviews.reduce((s, r) => s + r.overallAverage, 0) / db.reviews.length).toFixed(2)
        : '۰.۰۰';
    document.getElementById('admSummaryTable').innerHTML = `
        <div class="hk-table-wrap"><table class="hk-table">
            <thead><tr><th>شاخص کلان سامانه</th><th>مقدار تجمیعی</th><th>توضیح حریم خصوصی</th></tr></thead>
            <tbody>
                <tr><td>تعداد کل مداخل مطالعه (UserArticles)</td><td class="fw-bold">${HamkhanUI.toPersianDigits(db.userArticles.length)}</td><td>شاخص عددی بدون دسترسی به یادداشت‌های شخصی</td></tr>
                <tr><td>میانگین امتیاز ارزیابی‌های ساختاریافته</td><td class="fw-bold">${HamkhanUI.toPersianDigits(avgRev)} از ۵</td><td>محاسبه‌شده از ${HamkhanUI.toPersianDigits(db.reviews.length)} ارزیابی سه‌معیاره</td></tr>
                <tr><td>تعداد فایل‌های پیوست ثبت‌شده</td><td class="fw-bold">${HamkhanUI.toPersianDigits(db.attachments.length)}</td><td>مجموع فایل‌های مقاله و ضمائم خلاصه</td></tr>
            </tbody>
        </table></div>`;
}

// ================= PG-15: User Management =================
function initAdminUsers(adminUser) {
    const searchEl = document.getElementById('auSearch');
    const roleEl = document.getElementById('auRoleFilter');
    const stEl = document.getElementById('auStatusFilter');
    const tbody = document.getElementById('auTableBody');
    const pagEl = document.getElementById('auPagination');
    let page = 1;
    const PAGE_SIZE = 5;

    function render() {
        const q = (searchEl.value || '').trim().toLowerCase();
        let list = MockDataService.getUsers();
        if (q) list = list.filter(u => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.academicAffiliation.toLowerCase().includes(q));
        if (roleEl.value !== 'ALL') list = list.filter(u => u.role === roleEl.value);
        if (stEl.value === 'ACTIVE') list = list.filter(u => u.isActive);
        if (stEl.value === 'INACTIVE') list = list.filter(u => !u.isActive);

        const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
        if (page > totalPages) page = 1;
        const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
            btn.addEventListener('click', () => {
                const res = MockDataService.toggleUserActive(btn.getAttribute('data-id'), adminUser.userId);
                HamkhanUI.showToast(res.ok ? 'وضعیت حساب کاربر به‌روزرسانی شد.' : res.error, res.ok ? 'success' : 'error');
                if (res.ok) render();
            });
        });

        pagEl.innerHTML = Array.from({ length: totalPages }, (_, i) => i + 1).map(p =>
            `<button type="button" class="hk-page-btn ${p === page ? 'active' : ''}" data-p="${p}">${HamkhanUI.toPersianDigits(p)}</button>`
        ).join('');
        pagEl.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { page = Number(b.getAttribute('data-p')); render(); }));
    }

    [searchEl, roleEl, stEl].forEach(el => el.addEventListener('input', () => { page = 1; render(); }));
    render();
}

// ================= PG-16: Categories Management =================
function initAdminCategories() {
    const tbody = document.getElementById('acTableBody');
    const searchEl = document.getElementById('acSearch');
    const form = document.getElementById('acForm');
    const cancelBtn = document.getElementById('acCancelBtn');

    // Safe Permanent Delete Modal elements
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

    function closeDeleteModal() {
        pendingDeleteId = null;
        delModal?.classList.remove('show');
    }

    function openDeleteModal(catId) {
        const allCats = MockDataService.getCategories();
        const cat = allCats.find(x => x.categoryId === Number(catId));
        if (!cat) return;

        pendingDeleteId = cat.categoryId;
        const artCount = MockDataService.getCategoryArticleCount(cat.categoryId);
        const replacements = allCats.filter(x => x.categoryId !== cat.categoryId);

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

    delConfirmBtn?.addEventListener('click', () => {
        if (!pendingDeleteId) return;
        const repVal = repSelect && !repWrap.classList.contains('d-none') ? Number(repSelect.value) : null;
        const res = MockDataService.deleteCategory(pendingDeleteId, repVal);
        if (!res.ok) {
            HamkhanUI.showToast(res.error, 'error');
            return;
        }
        if (Number(document.getElementById('acId').value) === pendingDeleteId) {
            resetForm();
        }
        closeDeleteModal();
        render();
        if (res.movedCount > 0) {
            HamkhanUI.showToast(
                `دسته‌بندی «${res.deletedName}» حذف شد و ${HamkhanUI.toPersianDigits(res.movedCount)} مقاله به «${res.replacementName}» منتقل گردید.`,
                'success'
            );
        } else {
            HamkhanUI.showToast(`دسته‌بندی «${res.deletedName}» به‌صورت دائمی حذف شد.`, 'success');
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

    function render() {
        const db = MockDataService.getDb();
        const q = (searchEl.value || '').trim().toLowerCase();
        let cats = MockDataService.getCategories();
        if (q) cats = cats.filter(c => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q));

        tbody.innerHTML = cats.map(c => {
            const artCount = db.articleCategories.filter(ac => ac.categoryId === c.categoryId).length;
            return `<tr>
                <td class="fw-bold">${HamkhanUI.escapeHtml(c.name)}</td>
                <td class="ltr-inline">${HamkhanUI.escapeHtml(c.slug)}</td>
                <td>${HamkhanUI.toPersianDigits(artCount)} مقاله</td>
                <td><span class="hk-badge ${c.isActive ? 'badge-completed' : 'badge-danger'}">${c.isActive ? 'فعال' : 'غیرفعال'}</span></td>
                <td>
                    <div class="d-flex gap-1 flex-wrap">
                        <button type="button" class="hk-btn hk-btn-secondary hk-btn-sm ac-edit" data-id="${c.categoryId}">ویرایش</button>
                        <button type="button" class="hk-btn hk-btn-outline hk-btn-sm ac-toggle" data-id="${c.categoryId}">${c.isActive ? 'غیرفعال' : 'فعال'}</button>
                        <button type="button" class="hk-btn hk-btn-danger hk-btn-sm ac-delete" data-id="${c.categoryId}" aria-label="حذف دسته‌بندی ${HamkhanUI.escapeHtml(c.name)}">حذف</button>
                    </div>
                </td>
            </tr>`;
        }).join('') || '<tr><td colspan="5"><div class="hk-empty-state">دسته‌بندی یافت نشد.</div></td></tr>';

        tbody.querySelectorAll('.ac-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                const c = MockDataService.getCategories().find(x => x.categoryId === Number(btn.getAttribute('data-id')));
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
            btn.addEventListener('click', () => {
                MockDataService.toggleCategoryActive(btn.getAttribute('data-id'));
                HamkhanUI.showToast('وضعیت دسته‌بندی تغییر کرد.', 'success');
                render();
            });
        });

        tbody.querySelectorAll('.ac-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                openDeleteModal(btn.getAttribute('data-id'));
            });
        });
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = MockDataService.saveCategory({
            categoryId: document.getElementById('acId').value || null,
            name: document.getElementById('acName').value,
            slug: document.getElementById('acSlug').value,
            description: document.getElementById('acDesc').value,
            isActive: true
        });
        HamkhanUI.showToast(res.ok ? 'دسته‌بندی با موفقیت ذخیره شد.' : res.error, res.ok ? 'success' : 'error');
        if (res.ok) { resetForm(); render(); }
    });

    cancelBtn.addEventListener('click', resetForm);
    searchEl.addEventListener('input', render);
    render();
}

// ================= PG-17: 5 Analytical Reports (RPT-01 to RPT-05) =================
function initAdminReports() {
    let activeRpt = 'RPT-01';
    const timeEl = document.getElementById('rptTimeFilter');
    const catEl = document.getElementById('rptCatFilter');
    const statusEl = document.getElementById('rptStatusFilter');
    const kpiRow = document.getElementById('rptKpiRow');
    const chartBox = document.getElementById('rptChartBox');
    const tableBox = document.getElementById('rptTableBox');
    const chartTitle = document.getElementById('rptChartTitle');
    const tableTitle = document.getElementById('rptTableTitle');

    MockDataService.getCategories().forEach(c => {
        catEl.insertAdjacentHTML('beforeend', `<option value="${c.categoryId}">${HamkhanUI.escapeHtml(c.name)}</option>`);
    });

    function matchMonth(iso) {
        if (timeEl.value === 'ALL') return true;
        if (timeEl.value === 'EMPTY') return false;
        return String(iso || '').startsWith(timeEl.value);
    }

    function renderEmpty(title) {
        kpiRow.innerHTML = `<div class="hk-kpi-card"><span class="hk-kpi-label">${title}</span><span class="hk-kpi-value">۰</span><span class="hk-kpi-meta">حالت بدون داده</span></div>`;
        chartBox.innerHTML = '<div class="hk-empty-state">هیچ رکوردی در بازه زمانی یا فیلتر انتخاب‌شده یافت نشد.</div>';
        tableBox.innerHTML = '<div class="hk-empty-state">جدول این گزارش برای فیلتر فعلی خالی است.</div>';
    }

    function render() {
        const db = MockDataService.getDb();
        const catId = catEl.value;
        const stFilter = statusEl.value;

        document.querySelectorAll('#rptTabs [data-rpt]').forEach(btn => {
            const isAct = btn.getAttribute('data-rpt') === activeRpt;
            btn.className = `hk-btn ${isAct ? 'hk-btn-primary' : 'hk-btn-secondary'} hk-btn-sm`;
        });

        if (activeRpt === 'RPT-01') {
            chartTitle.textContent = 'RPT-01: روند ثبت‌نام کاربران به تفکیک ماه';
            tableTitle.textContent = 'جدول شاخص ثبت‌نام و نرخ فعالیت پژوهشگران';
            let users = db.users.filter(u => matchMonth(u.createdAt));
            if (stFilter === 'ACTIVE') users = users.filter(u => u.isActive);
            if (stFilter === 'INACTIVE') users = users.filter(u => !u.isActive);
            if (!users.length) return renderEmpty('ثبت‌نام کاربران');

            const actRate = Math.round((users.filter(u => u.isActive).length / users.length) * 100);
            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">تعداد کاربران فیلترشده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(users.length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">کاربران فعال</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(users.filter(u => u.isActive).length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">نرخ فعالیت حساب‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(actRate)}٪</span></div>
            `;
            const byMonth = {};
            users.forEach(u => { const m = u.createdAt.slice(0, 7); byMonth[m] = (byMonth[m] || 0) + 1; });
            HamkhanCharts.renderBarChart(chartBox, Object.entries(byMonth).map(([label, value]) => ({ label, value })));
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>کاربر</th><th>نقش</th><th>وضعیت</th><th>تاریخ ثبت‌نام</th></tr></thead><tbody>${users.map(u => `<tr><td>${HamkhanUI.escapeHtml(u.fullName)}</td><td>${u.role}</td><td>${u.isActive ? 'فعال' : 'غیرفعال'}</td><td>${HamkhanUI.formatDateFa(u.createdAt)}</td></tr>`).join('')}</tbody></table></div>`;
        } else if (activeRpt === 'RPT-02') {
            chartTitle.textContent = 'RPT-02: توزیع مقالات بر حسب دسته‌بندی علمی';
            tableTitle.textContent = 'جدول توزیع مقالات به تفکیک سال انتشار';
            if (timeEl.value === 'EMPTY') return renderEmpty('توزیع مقالات');
            let arts = db.articles;
            if (catId !== 'ALL') {
                const aIds = db.articleCategories.filter(ac => ac.categoryId === Number(catId)).map(ac => ac.articleId);
                arts = arts.filter(a => aIds.includes(a.articleId));
            }
            if (!arts.length) return renderEmpty('توزیع مقالات');
            const withDoi = arts.filter(a => a.doi).length;
            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">مجموع مقالات</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(arts.length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">دارای DOI معتبر</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(withDoi)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">فاقد DOI</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(arts.length - withDoi)}</span></div>
            `;
            const catCounts = db.categories.map(c => ({
                label: c.name,
                value: db.articleCategories.filter(ac => ac.categoryId === c.categoryId && arts.some(a => a.articleId === ac.articleId)).length
            })).filter(x => x.value > 0);
            HamkhanCharts.renderBarChart(chartBox, catCounts);
            const byYear = {};
            arts.forEach(a => { byYear[a.publicationYear] = (byYear[a.publicationYear] || 0) + 1; });
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>سال انتشار</th><th>تعداد مقالات</th></tr></thead><tbody>${Object.entries(byYear).sort((a, b) => b[0] - a[0]).map(([y, cnt]) => `<tr><td>${HamkhanUI.toPersianDigits(y)}</td><td class="fw-bold">${HamkhanUI.toPersianDigits(cnt)}</td></tr>`).join('')}</tbody></table></div>`;
        } else if (activeRpt === 'RPT-03') {
            chartTitle.textContent = 'RPT-03: قیف وضعیت مطالعه (Reading Funnel)';
            tableTitle.textContent = 'جدول تفکیک وضعیت‌های مطالعه و نرخ تکمیل';
            let uas = db.userArticles.filter(u => matchMonth(u.addedAt));
            if (catId !== 'ALL') {
                const aIds = db.articleCategories.filter(ac => ac.categoryId === Number(catId)).map(ac => ac.articleId);
                uas = uas.filter(u => aIds.includes(u.articleId));
            }
            if (!uas.length) return renderEmpty('قیف مطالعه');
            const c1 = uas.filter(u => u.readingStatus === 'TO_READ').length;
            const c2 = uas.filter(u => u.readingStatus === 'IN_PROGRESS').length;
            const c3 = uas.filter(u => u.readingStatus === 'COMPLETED').length;
            const rate = Math.round((c3 / uas.length) * 100);
            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">کل مداخل مطالعه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(uas.length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">تکمیل‌شده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(c3)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">نرخ تکمیل مطالعه</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(rate)}٪</span></div>
            `;
            HamkhanCharts.renderDonutChart(chartBox, [
                { label: 'در صف مطالعه', value: c1, color: '#38BDF8' },
                { label: 'در حال مطالعه', value: c2, color: '#F59E0B' },
                { label: 'تکمیل‌شده', value: c3, color: '#10B981' }
            ], 'کل مداخل');
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>مرحله قیف</th><th>تعداد</th><th>سهم درصدی</th></tr></thead><tbody>
                <tr><td>در صف مطالعه (TO_READ)</td><td>${HamkhanUI.toPersianDigits(c1)}</td><td>${HamkhanUI.toPersianDigits(Math.round((c1 / uas.length) * 100))}٪</td></tr>
                <tr><td>در حال مطالعه (IN_PROGRESS)</td><td>${HamkhanUI.toPersianDigits(c2)}</td><td>${HamkhanUI.toPersianDigits(Math.round((c2 / uas.length) * 100))}٪</td></tr>
                <tr><td>تکمیل‌شده (COMPLETED)</td><td>${HamkhanUI.toPersianDigits(c3)}</td><td>${HamkhanUI.toPersianDigits(rate)}٪</td></tr>
            </tbody></table></div>`;
        } else if (activeRpt === 'RPT-04') {
            chartTitle.textContent = 'RPT-04: الگوی فعال‌سازی ۵ مجوز اشتراک‌گذاری';
            tableTitle.textContent = 'جدول شاخص‌های اشتراک فعال و لغوشده';
            let shs = db.articleShares.filter(s => matchMonth(s.sharedAt));
            if (stFilter === 'ACTIVE') shs = shs.filter(s => s.isActive);
            if (stFilter === 'INACTIVE') shs = shs.filter(s => !s.isActive);
            if (!shs.length) return renderEmpty('اشتراک‌گذاری‌ها');
            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">کل اشتراک‌ها</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(shs.length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">اشتراک‌های فعال</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(shs.filter(s => s.isActive).length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">اشتراک‌های لغوشده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(shs.filter(s => !s.isActive).length)}</span></div>
            `;
            const permItems = [
                { label: 'CanViewMetadata', value: shs.filter(s => s.canViewMetadata).length },
                { label: 'CanViewArticleFile', value: shs.filter(s => s.canViewArticleFile).length },
                { label: 'CanViewSummary', value: shs.filter(s => s.canViewSummary).length },
                { label: 'CanComment', value: shs.filter(s => s.canComment).length },
                { label: 'CanViewReadingProgress', value: shs.filter(s => s.canViewReadingProgress).length }
            ];
            HamkhanCharts.renderBarChart(chartBox, permItems);
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>مجوز اشتراک</th><th>تعداد فعال</th><th>نرخ استفاده</th></tr></thead><tbody>${permItems.map(p => `<tr><td class="ltr-inline">${p.label}</td><td>${HamkhanUI.toPersianDigits(p.value)}</td><td>${HamkhanUI.toPersianDigits(Math.round((p.value / shs.length) * 100))}٪</td></tr>`).join('')}</tbody></table></div>`;
        } else if (activeRpt === 'RPT-05') {
            chartTitle.textContent = 'RPT-05: میانگین سه معیار ارزیابی علمی مقالات';
            tableTitle.textContent = 'جدول مشارکت در بازخورد (نظرات کلی، بخش‌محور و ارزیابی‌ها)';
            const comms = db.comments.filter(c => matchMonth(c.createdAt));
            const revs = db.reviews.filter(r => matchMonth(r.submittedAt));
            if (!comms.length && !revs.length) return renderEmpty('مشارکت در بازخورد');
            const avgRel = revs.length ? Number((revs.reduce((s, r) => s + r.relevanceScore, 0) / revs.length).toFixed(2)) : 0;
            const avgCla = revs.length ? Number((revs.reduce((s, r) => s + r.clarityScore, 0) / revs.length).toFixed(2)) : 0;
            const avgMet = revs.length ? Number((revs.reduce((s, r) => s + r.methodologyScore, 0) / revs.length).toFixed(2)) : 0;
            kpiRow.innerHTML = `
                <div class="hk-kpi-card"><span class="hk-kpi-label">کل نظرات ثبت‌شده</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(comms.length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">نظرات بخش‌محور (امتیازی)</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(comms.filter(c => c.isSectionSpecific).length)}</span></div>
                <div class="hk-kpi-card"><span class="hk-kpi-label">میانگین روش‌شناسی</span><span class="hk-kpi-value">${HamkhanUI.toPersianDigits(avgMet.toFixed(2))} / ۵</span></div>
            `;
            HamkhanCharts.renderBarChart(chartBox, [
                { label: 'ارتباط (Relevance)', value: avgRel },
                { label: 'وضوح بیان (Clarity)', value: avgCla },
                { label: 'روش‌شناسی (Methodology)', value: avgMet }
            ], ' / ۵');
            tableBox.innerHTML = `<div class="hk-table-wrap"><table class="hk-table"><thead><tr><th>شاخص بازخورد</th><th>مقدار</th></tr></thead><tbody>
                <tr><td>نظرات کلی روی مقالات</td><td class="fw-bold">${HamkhanUI.toPersianDigits(comms.filter(c => !c.isSectionSpecific).length)}</td></tr>
                <tr><td>نظرات بخش‌محور (دارای عنوان بخش و صفحه)</td><td class="fw-bold">${HamkhanUI.toPersianDigits(comms.filter(c => c.isSectionSpecific).length)}</td></tr>
                <tr><td>تعداد ارزیابی‌های سه‌معیاره تکمیل‌شده</td><td class="fw-bold">${HamkhanUI.toPersianDigits(revs.length)}</td></tr>
            </tbody></table></div>`;
        }
    }

    document.querySelectorAll('#rptTabs [data-rpt]').forEach(btn => {
        btn.addEventListener('click', () => { activeRpt = btn.getAttribute('data-rpt'); render(); });
    });
    [timeEl, catEl, statusEl].forEach(el => el.addEventListener('change', render));
    render();
}
