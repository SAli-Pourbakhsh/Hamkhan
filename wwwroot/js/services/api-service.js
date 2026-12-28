/**
 * HAMKHAN Real Backend API Client (Phase 3)
 * Real ASP.NET Core REST API client for Phase 3.
 */
(function () {
    async function request(url, options = {}) {
        const fetchOpts = {
            credentials: 'same-origin',
            headers: {},
            ...options
        };

        if (fetchOpts.body && !(fetchOpts.body instanceof FormData)) {
            fetchOpts.headers['Content-Type'] = 'application/json';
            if (typeof fetchOpts.body !== 'string') {
                fetchOpts.body = JSON.stringify(fetchOpts.body);
            }
        }

        try {
            const resp = await fetch(url, fetchOpts);
            const contentType = resp.headers.get('content-type') || '';
            let json = null;
            if (contentType.includes('application/json')) {
                try {
                    json = await resp.json();
                } catch (e) {
                    json = null;
                }
            }

            if (resp.ok && json && json.success !== false) {
                return {
                    ok: true,
                    status: resp.status,
                    code: json.code || 'OK',
                    message: json.message || '',
                    data: json.data,
                    fieldErrors: null,
                    traceId: json.traceId || ''
                };
            }

            const errCode = (json && json.code) || (resp.status === 401 ? 'UNAUTHORIZED' : resp.status === 403 ? 'FORBIDDEN' : 'INTERNAL_SERVER_ERROR');
            const errMsg = window.HamkhanMessages
                ? HamkhanMessages.translateError(errCode, json?.message)
                : (json?.message || 'خطا در ارتباط با سرور');

            return {
                ok: false,
                status: resp.status,
                code: errCode,
                error: errMsg,
                rawMessage: json?.message || '',
                data: json?.data ?? null,
                fieldErrors: json?.fieldErrors || null,
                traceId: json?.traceId || ''
            };
        } catch (err) {
            return {
                ok: false,
                status: 0,
                code: 'NETWORK_ERROR',
                error: window.HamkhanMessages ? HamkhanMessages.translateError('NETWORK_ERROR') : 'خطا در ارتباط با سرور.',
                rawMessage: err?.message || '',
                data: null,
                fieldErrors: null,
                traceId: ''
            };
        }
    }

    function toQuery(params) {
        const usp = new URLSearchParams();
        Object.entries(params || {}).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
                usp.append(k, String(v));
            }
        });
        const qs = usp.toString();
        return qs ? `?${qs}` : '';
    }

    async function uploadFile(url, file) {
        const fd = new FormData();
        fd.append('file', file);
        return request(url, { method: 'POST', body: fd });
    }

    const ApiService = {
        request,
        uploadFile,

        // Auth & Session
        getMe: () => request('/api/auth/me'),
        login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
        demoLogin: (userId) => request('/api/auth/demo-login', { method: 'POST', body: { userId: Number(userId) } }),
        register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
        logout: () => request('/api/auth/logout', { method: 'POST' }),
        updateProfile: (payload) => request('/api/auth/profile', { method: 'PUT', body: payload }),
        changePassword: (payload) => request('/api/auth/change-password', { method: 'POST', body: payload }),
        getRecipients: () => request('/api/auth/recipients'),

        // Categories
        getCategories: (params) => request(`/api/categories${toQuery(params)}`),

        // Articles
        searchArticles: (params) => request(`/api/articles${toQuery(params)}`),
        getArticleYears: () => request('/api/articles/years'),
        getArticleById: (id) => request(`/api/articles/${Number(id)}`),
        checkDuplicate: (payload) => request('/api/articles/check-duplicate', { method: 'POST', body: payload }),
        createArticle: (payload) => request('/api/articles', { method: 'POST', body: payload }),
        updateArticle: (id, payload) => request(`/api/articles/${Number(id)}`, { method: 'PUT', body: payload }),

        // Reading List, Summary & Personal Notes
        getReadingList: (params) => request(`/api/reading-list${toQuery(params)}`),
        addToReadingList: (articleId, personalPriority = 'NORMAL') =>
            request('/api/reading-list', { method: 'POST', body: { articleId: Number(articleId), personalPriority } }),
        updateReadingStatus: (userArticleId, readingStatus) =>
            request(`/api/reading-list/${Number(userArticleId)}/status`, { method: 'PUT', body: { readingStatus } }),
        removeFromReadingList: (userArticleId) =>
            request(`/api/reading-list/${Number(userArticleId)}`, { method: 'DELETE' }),
        getWorkspace: (userArticleId) =>
            request(`/api/reading-list/${Number(userArticleId)}/workspace`),
        saveSummary: (userArticleId, payload) =>
            request(`/api/reading-list/${Number(userArticleId)}/summary`, { method: 'PUT', body: payload }),
        deleteSummary: (userArticleId) =>
            request(`/api/reading-list/${Number(userArticleId)}/summary`, { method: 'DELETE' }),
        addNote: (userArticleId, payload) =>
            request(`/api/reading-list/${Number(userArticleId)}/notes`, { method: 'POST', body: payload }),
        updateNote: (noteId, payload) =>
            request(`/api/reading-list/notes/${Number(noteId)}`, { method: 'PUT', body: payload }),
        deleteNote: (noteId) =>
            request(`/api/reading-list/notes/${Number(noteId)}`, { method: 'DELETE' }),

        // Shares
        getOwnedShares: () => request('/api/shares/owned'),
        getReceivedShares: (onlyActive = false) => request(`/api/shares/received${onlyActive ? '?onlyActive=true' : ''}`),
        getShareById: (shareId) => request(`/api/shares/${Number(shareId)}`),
        createShare: (payload) => request('/api/shares', { method: 'POST', body: payload }),
        revokeShare: (shareId) => request(`/api/shares/${Number(shareId)}/revoke`, { method: 'PUT' }),

        // Feedback (Comments & Review)
        getComments: (shareId) => request(`/api/feedback/shares/${Number(shareId)}/comments`),
        addComment: (shareId, payload) => request(`/api/feedback/shares/${Number(shareId)}/comments`, { method: 'POST', body: payload }),
        updateComment: (commentId, commentText) => request(`/api/feedback/comments/${Number(commentId)}`, { method: 'PUT', body: { commentText } }),
        deleteComment: (commentId) => request(`/api/feedback/comments/${Number(commentId)}`, { method: 'DELETE' }),
        getReview: (shareId) => request(`/api/feedback/shares/${Number(shareId)}/review`),
        submitReview: (shareId, payload) => request(`/api/feedback/shares/${Number(shareId)}/review`, { method: 'POST', body: payload }),

        // Attachments
        getArticleAttachments: (articleId, shareId) =>
            request(`/api/attachments/articles/${Number(articleId)}${shareId ? `?shareId=${Number(shareId)}` : ''}`),
        getSummaryAttachments: (summaryId) =>
            request(`/api/attachments/summaries/${Number(summaryId)}`),
        uploadArticlePdf: (articleId, file) =>
            uploadFile(`/api/attachments/articles/${Number(articleId)}`, file),
        uploadSummaryPdf: (summaryId, file) =>
            uploadFile(`/api/attachments/summaries/${Number(summaryId)}`, file),
        getAttachmentDownloadUrl: (attachmentId) => `/api/attachments/${Number(attachmentId)}/download`,

        // Notifications
        getNotifications: () => request('/api/notifications'),
        markNotificationRead: (id) => request(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' }),
        markAllNotificationsRead: () => request('/api/notifications/read-all', { method: 'PUT' }),

        // Admin
        getAdminOverview: () => request('/api/admin/overview'),
        getAdminUsers: (params) => request(`/api/admin/users${toQuery(params)}`),
        toggleUserActive: (userId) => request(`/api/admin/users/${Number(userId)}/toggle-active`, { method: 'PUT' }),
        getAdminCategories: (params) => request(`/api/admin/categories${toQuery(params)}`),
        createCategory: (payload) => request('/api/admin/categories', { method: 'POST', body: payload }),
        updateCategory: (id, payload) => request(`/api/admin/categories/${Number(id)}`, { method: 'PUT', body: payload }),
        toggleCategoryActive: (id) => request(`/api/admin/categories/${Number(id)}/toggle-active`, { method: 'PUT' }),
        deleteCategory: (id, replacementCategoryId) =>
            request(`/api/admin/categories/${Number(id)}`, {
                method: 'DELETE',
                body: { replacementCategoryId: replacementCategoryId ? Number(replacementCategoryId) : null }
            }),
        getAdminReport: (code, params) => request(`/api/admin/reports/${encodeURIComponent(code)}${toQuery(params)}`),
        getAdminReportExportUrl: (code, params) => `/api/admin/reports/${encodeURIComponent(code)}/export${toQuery(params)}`,
        getAdminAuditLogs: (limit = 10) => request(`/api/admin/audit-logs?limit=${Number(limit) || 10}`),

        // System
        resetDemoData: () => request('/api/system/reset', { method: 'POST' }),
        getExportUrl: () => '/api/system/export'
    };

    window.ApiService = ApiService;
})();
