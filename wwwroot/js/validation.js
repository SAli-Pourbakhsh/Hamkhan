/**
 * HAMKHAN Client-Side Validation & Business Rule Guards
 * (Note: In Phase 3+, all security and business rules are enforced authoritatively on the ASP.NET Core server.)
 */
(function () {
    const ALLOWED_TRANSITIONS = {
        TO_READ: ['IN_PROGRESS'],
        IN_PROGRESS: ['COMPLETED', 'TO_READ'],
        COMPLETED: ['IN_PROGRESS']
    };

    const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB per Phase 1 BR-20

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
    }

    function passwordStrength(pwd) {
        const s = String(pwd || '');
        let score = 0;
        if (s.length >= 8) score++;
        if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score++;
        if (/\d/.test(s)) score++;
        if (/[^A-Za-z0-9]/.test(s)) score++;
        const labels = ['بسیار ضعیف', 'ضعیف', 'متوسط', 'قوی', 'بسیار قوی'];
        return { score, label: labels[score] || 'ضعیف', valid: s.length >= 8 };
    }

    function canTransitionStatus(fromStatus, toStatus) {
        if (fromStatus === toStatus) return true;
        return (ALLOWED_TRANSITIONS[fromStatus] || []).includes(toStatus);
    }

    function validatePdfFile(file) {
        if (!file) return { valid: true };
        const isPdfName = file.name.toLowerCase().endsWith('.pdf');
        const isPdfMime = file.type === 'application/pdf' || file.type === '';
        if (!isPdfName || !isPdfMime) {
            return { valid: false, message: 'تنها فایل‌های با فرمت PDF مجاز هستند (اعتبارسنجی نمایشی سمت کاربر).' };
        }
        if (file.size > MAX_PDF_BYTES) {
            return { valid: false, message: 'حجم فایل نباید بیشتر از ۲۰ مگابایت باشد.' };
        }
        return { valid: true };
    }

    function normalizeText(str) {
        return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
    }

    function findSimilarNoDoiArticles(articles, title, firstAuthor, year, excludeArticleId = null) {
        const normTitle = normalizeText(title);
        const normAuthor = normalizeText(firstAuthor);
        return articles.filter(a => {
            if (excludeArticleId && a.articleId === excludeArticleId) return false;
            const sameYear = Number(a.publicationYear) === Number(year);
            const titleOverlap = normTitle.length >= 6 && (
                normalizeText(a.title).includes(normTitle) || normTitle.includes(normalizeText(a.title))
            );
            const authorMatch = normAuthor && a.authors && a.authors.length > 0 &&
                normalizeText(a.authors[0]).includes(normAuthor);
            return titleOverlap && (sameYear || authorMatch);
        });
    }

    window.HamkhanValidation = {
        ALLOWED_TRANSITIONS,
        MAX_PDF_BYTES,
        isValidEmail,
        passwordStrength,
        canTransitionStatus,
        validatePdfFile,
        findSimilarNoDoiArticles
    };
})();
