/**
 * HAMKHAN Centralized Mock Data Service (Phase 2)
 * Loads canonical 11-entity JSON seed from /data/hamkhan.seed.json and persists demo mutations in localStorage.
 * Designed as an isolated repository facade so Phase 3+ ASP.NET Core MVC + EF Core can replace it without rewriting Views.
 */
(function () {
    const STORAGE_KEY = 'hamkhan_phase2_db_v2';
    let db = null;

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function nextId(collection, key) {
        if (!collection || collection.length === 0) return 1;
        return Math.max(...collection.map(item => Number(item[key]) || 0)) + 1;
    }

    function save() {
        if (db) localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }

    async function init() {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                if (parsed && parsed.schemaVersion === '1.0.0' && Array.isArray(parsed.articles)) {
                    db = parsed;
                    return db;
                }
            } catch { /* fall through to seed */ }
        }
        return await resetDemoData(false);
    }

    async function resetDemoData(notify = true) {
        const res = await fetch('/data/hamkhan.seed.json', { cache: 'no-store' });
        if (!res.ok) throw new Error('بارگذاری فایل داده نمونه hamkhan.seed.json ناموفق بود.');
        db = await res.json();
        save();
        if (notify && window.HamkhanUI) {
            HamkhanUI.showToast('داده‌های نمونه سامانه هم‌خوان به حالت اولیه بازنشانی شد.', 'success');
        }
        return db;
    }

    function getDb() {
        return db;
    }

    function exportJson() {
        return JSON.stringify(db, null, 2);
    }

    // ---- Users ----
    function getUsers() { return clone(db.users); }
    function getUserById(userId) { return db.users.find(u => u.userId === Number(userId)) || null; }
    function getUserByEmail(email) {
        const norm = String(email || '').trim().toLowerCase();
        return db.users.find(u => u.email.toLowerCase() === norm) || null;
    }

    function registerUser({ fullName, email, academicAffiliation }) {
        if (getUserByEmail(email)) {
            return { ok: false, error: 'این ایمیل قبلاً در سامانه ثبت شده است.' };
        }
        const user = {
            userId: nextId(db.users, 'userId'),
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
            role: 'Researcher', // Default role per BR-01
            academicAffiliation: academicAffiliation.trim(),
            isActive: true,
            createdAt: new Date().toISOString()
        };
        db.users.push(user);
        save();
        return { ok: true, data: clone(user) };
    }

    function updateUserProfile(userId, { fullName, academicAffiliation }) {
        const u = getUserById(userId);
        if (!u) return { ok: false, error: 'کاربر یافت نشد.' };
        u.fullName = fullName.trim();
        u.academicAffiliation = academicAffiliation.trim();
        save();
        return { ok: true, data: clone(u) };
    }

    function toggleUserActive(userId, actingAdminId) {
        const u = getUserById(userId);
        if (!u) return { ok: false, error: 'کاربر یافت نشد.' };
        if (u.userId === Number(actingAdminId)) {
            return { ok: false, error: 'مدیر سامانه نمی‌تواند حساب کاربری خودش را غیرفعال کند.' };
        }
        u.isActive = !u.isActive;
        save();
        return { ok: true, data: clone(u) };
    }

    // ---- Categories ----
    function getCategories() { return clone(db.categories); }
    function getArticleCategories(articleId) {
        const catIds = db.articleCategories
            .filter(ac => ac.articleId === Number(articleId))
            .map(ac => ac.categoryId);
        return db.categories.filter(c => catIds.includes(c.categoryId));
    }

    function saveCategory({ categoryId, name, slug, description, isActive }) {
        const normName = name.trim();
        const duplicate = db.categories.find(c => c.name === normName && c.categoryId !== Number(categoryId));
        if (duplicate) return { ok: false, error: 'دسته‌بندی با این نام قبلاً ثبت شده است.' };
        if (categoryId) {
            const cat = db.categories.find(c => c.categoryId === Number(categoryId));
            if (!cat) return { ok: false, error: 'دسته‌بندی یافت نشد.' };
            cat.name = normName;
            cat.slug = slug.trim().toLowerCase();
            cat.description = description ? description.trim() : null;
            cat.isActive = Boolean(isActive);
            save();
            return { ok: true, data: clone(cat) };
        } else {
            const cat = {
                categoryId: nextId(db.categories, 'categoryId'),
                name: normName,
                slug: slug.trim().toLowerCase(),
                description: description ? description.trim() : null,
                isActive: true
            };
            db.categories.push(cat);
            save();
            return { ok: true, data: clone(cat) };
        }
    }

    function toggleCategoryActive(categoryId) {
        const cat = db.categories.find(c => c.categoryId === Number(categoryId));
        if (!cat) return { ok: false, error: 'دسته‌بندی یافت نشد.' };
        cat.isActive = !cat.isActive;
        save();
        return { ok: true, data: clone(cat) };
    }

    function getCategoryArticleCount(categoryId) {
        const cid = Number(categoryId);
        return db.articleCategories.filter(ac => ac.categoryId === cid).length;
    }

    function deleteCategory(categoryId, replacementCategoryId = null) {
        const cid = Number(categoryId);
        const catIndex = db.categories.findIndex(c => c.categoryId === cid);
        if (catIndex === -1) return { ok: false, error: 'دسته‌بندی موردنظر یافت نشد.' };

        const cat = db.categories[catIndex];
        const linkedRows = db.articleCategories.filter(ac => ac.categoryId === cid);
        const otherCategories = db.categories.filter(c => c.categoryId !== cid);

        let movedCount = 0;
        let replacementName = null;

        if (linkedRows.length > 0) {
            if (otherCategories.length === 0) {
                return {
                    ok: false,
                    code: 'NO_REPLACEMENT_AVAILABLE',
                    error: 'هیچ دسته‌بندی جایگزینی وجود ندارد. لطفاً ابتدا یک دسته‌بندی جدید ایجاد کنید.'
                };
            }
            const repId = Number(replacementCategoryId);
            const repCat = otherCategories.find(c => c.categoryId === repId);
            if (!repCat) {
                return {
                    ok: false,
                    code: 'REPLACEMENT_REQUIRED',
                    linkedCount: linkedRows.length,
                    error: 'برای حذف این دسته‌بندی، انتخاب یک دسته‌بندی جایگزین جهت انتقال مقالات وابسته الزامی است.'
                };
            }
            replacementName = repCat.name;

            // Safely reassign linked articles to replacementCategoryId without creating duplicates
            const updatedRelations = [];
            const seenPairs = new Set();
            for (const ac of db.articleCategories) {
                const targetCatId = ac.categoryId === cid ? repId : ac.categoryId;
                if (ac.categoryId === cid) movedCount += 1;
                const pairKey = `${ac.articleId}:${targetCatId}`;
                if (!seenPairs.has(pairKey)) {
                    seenPairs.add(pairKey);
                    updatedRelations.push({ articleId: ac.articleId, categoryId: targetCatId, assignedAt: ac.assignedAt || new Date().toISOString() });
                }
            }
            db.articleCategories = updatedRelations;
        }

        // Permanently remove the category from db.categories
        db.categories.splice(catIndex, 1);
        save();
        return {
            ok: true,
            deletedCategoryId: cid,
            deletedName: cat.name,
            movedCount,
            replacementName
        };
    }

    // ---- Articles & UserArticles ----
    function getArticles() { return clone(db.articles); }
    function getArticleById(articleId) { return db.articles.find(a => a.articleId === Number(articleId)) || null; }

    function findArticleByDoi(doi, excludeArticleId = null) {
        if (!doi) return null;
        const norm = doi.trim().toLowerCase();
        return db.articles.find(a => a.doi && a.doi.toLowerCase() === norm && a.articleId !== Number(excludeArticleId)) || null;
    }

    function saveArticle(payload, userId) {
        const doiClean = payload.doi ? payload.doi.trim() : null;
        if (doiClean) {
            const existing = findArticleByDoi(doiClean, payload.articleId);
            if (existing) {
                return {
                    ok: false,
                    code: 'DUPLICATE_DOI',
                    existingArticle: clone(existing),
                    error: 'مقاله‌ای با این شناسه DOI قبلاً در سامانه ثبت شده است. می‌توانید مقاله موجود را به کتابخانه شخصی خود اضافه کنید.'
                };
            }
        }

        let article;
        if (payload.articleId) {
            article = getArticleById(payload.articleId);
            if (!article) return { ok: false, error: 'مقاله موردنظر یافت نشد.' };
            article.title = payload.title.trim();
            article.authors = payload.authors;
            article.publicationYear = Number(payload.publicationYear);
            article.doi = doiClean;
            article.venueOrJournal = payload.venueOrJournal ? payload.venueOrJournal.trim() : null;
            article.abstractText = payload.abstractText ? payload.abstractText.trim() : null;
            article.keywords = payload.keywords || [];
            article.externalAccessUrl = payload.externalAccessUrl ? payload.externalAccessUrl.trim() : null;
        } else {
            article = {
                articleId: nextId(db.articles, 'articleId'),
                title: payload.title.trim(),
                authors: payload.authors,
                publicationYear: Number(payload.publicationYear),
                doi: doiClean,
                venueOrJournal: payload.venueOrJournal ? payload.venueOrJournal.trim() : null,
                abstractText: payload.abstractText ? payload.abstractText.trim() : null,
                keywords: payload.keywords || [],
                externalAccessUrl: payload.externalAccessUrl ? payload.externalAccessUrl.trim() : null,
                createdByUserId: Number(userId)
            };
            db.articles.push(article);
        }

        // Update ArticleCategories
        db.articleCategories = db.articleCategories.filter(ac => ac.articleId !== article.articleId);
        const now = new Date().toISOString();
        (payload.categoryIds || []).forEach(cid => {
            db.articleCategories.push({ articleId: article.articleId, categoryId: Number(cid), assignedAt: now });
        });

        // Optional PDF Attachment metadata
        if (payload.pdfFile) {
            db.attachments.push({
                attachmentId: nextId(db.attachments, 'attachmentId'),
                articleId: article.articleId,
                summaryId: null,
                originalFileName: payload.pdfFile.name,
                storedFileName: `att_${article.articleId}_${Date.now()}.pdf`,
                contentType: 'application/pdf',
                fileSizeBytes: payload.pdfFile.size,
                uploadedAt: now,
                uploadedByUserId: Number(userId)
            });
        }

        // Ensure creator has a UserArticle entry
        if (!payload.articleId) {
            addToReadingList(userId, article.articleId, payload.personalPriority || 'NORMAL');
        }

        save();
        return { ok: true, data: clone(article) };
    }

    function getUserArticles(userId) {
        return db.userArticles
            .filter(ua => ua.userId === Number(userId))
            .map(ua => ({
                ...clone(ua),
                article: clone(getArticleById(ua.articleId)),
                categories: clone(getArticleCategories(ua.articleId)),
                summary: clone(db.summaries.find(s => s.userArticleId === ua.userArticleId) || null),
                notesCount: db.personalNotes.filter(n => n.userArticleId === ua.userArticleId).length
            }));
    }

    function getUserArticleById(userArticleId) {
        return db.userArticles.find(ua => ua.userArticleId === Number(userArticleId)) || null;
    }

    function addToReadingList(userId, articleId, personalPriority = 'NORMAL') {
        const exists = db.userArticles.find(ua => ua.userId === Number(userId) && ua.articleId === Number(articleId));
        if (exists) {
            return { ok: false, error: 'این مقاله هم‌اکنون در کتابخانه شخصی شما قرار دارد.' };
        }
        const entry = {
            userArticleId: nextId(db.userArticles, 'userArticleId'),
            userId: Number(userId),
            articleId: Number(articleId),
            readingStatus: 'TO_READ',
            addedAt: new Date().toISOString(),
            startedReadingAt: null,
            completedReadingAt: null,
            personalPriority
        };
        db.userArticles.push(entry);
        save();
        return { ok: true, data: clone(entry) };
    }

    function updateReadingStatus(userArticleId, newStatus) {
        const ua = getUserArticleById(userArticleId);
        if (!ua) return { ok: false, error: 'مدخل کتابخانه یافت نشد.' };
        if (!HamkhanValidation.canTransitionStatus(ua.readingStatus, newStatus)) {
            return {
                ok: false,
                error: 'انتقال مستقیم از «در صف مطالعه» به «تکمیل‌شده» مجاز نیست. لطفاً ابتدا وضعیت را به «در حال مطالعه» تغییر دهید.'
            };
        }
        const now = new Date().toISOString();
        ua.readingStatus = newStatus;
        if (newStatus === 'IN_PROGRESS' && !ua.startedReadingAt) ua.startedReadingAt = now;
        if (newStatus === 'COMPLETED') ua.completedReadingAt = now;
        if (newStatus === 'TO_READ') { ua.startedReadingAt = null; ua.completedReadingAt = null; }
        save();
        return { ok: true, data: clone(ua) };
    }

    function removeUserArticle(userArticleId) {
        // BR-18: Removing a UserArticle must NOT delete the canonical Article entity!
        const uaId = Number(userArticleId);
        const idx = db.userArticles.findIndex(ua => ua.userArticleId === uaId);
        if (idx === -1) return { ok: false, error: 'مدخل یافت نشد.' };
        const now = new Date().toISOString();

        // Collect summary IDs being removed so linked summary attachments are cleaned up
        const removedSummaryIds = new Set(
            db.summaries.filter(s => s.userArticleId === uaId).map(s => s.summaryId)
        );
        db.userArticles.splice(idx, 1);
        db.summaries = db.summaries.filter(s => s.userArticleId !== uaId);
        db.personalNotes = db.personalNotes.filter(n => n.userArticleId !== uaId);
        if (removedSummaryIds.size > 0) {
            db.attachments = db.attachments.filter(a => !removedSummaryIds.has(a.summaryId));
        }

        // Revoke active shares linked to the removed UserArticle while preserving history
        db.articleShares.forEach(sh => {
            if (sh.userArticleId === uaId && sh.isActive) {
                sh.isActive = false;
                sh.revokedAt = now;
            }
        });

        save();
        return { ok: true };
    }

    // ---- Summary & Strictly Private Notes (PG-09) ----
    function getSummaryByUserArticle(userArticleId) {
        return clone(db.summaries.find(s => s.userArticleId === Number(userArticleId)) || null);
    }

    function saveSummary(userArticleId, { summaryTitle, contentText, keyFindings, attachmentFile }, userId) {
        const now = new Date().toISOString();
        let sum = db.summaries.find(s => s.userArticleId === Number(userArticleId));
        if (sum) {
            sum.summaryTitle = summaryTitle.trim();
            sum.contentText = contentText.trim();
            sum.keyFindings = keyFindings || [];
            sum.updatedAt = now;
        } else {
            sum = {
                summaryId: nextId(db.summaries, 'summaryId'),
                userArticleId: Number(userArticleId),
                summaryTitle: summaryTitle.trim(),
                contentText: contentText.trim(),
                keyFindings: keyFindings || [],
                createdAt: now,
                updatedAt: now
            };
            db.summaries.push(sum);
        }
        if (attachmentFile) {
            db.attachments.push({
                attachmentId: nextId(db.attachments, 'attachmentId'),
                articleId: null,
                summaryId: sum.summaryId,
                originalFileName: attachmentFile.name,
                storedFileName: `att_s${sum.summaryId}_${Date.now()}.pdf`,
                contentType: 'application/pdf',
                fileSizeBytes: attachmentFile.size,
                uploadedAt: now,
                uploadedByUserId: Number(userId)
            });
        }
        save();
        return { ok: true, data: clone(sum) };
    }

    function deleteSummary(userArticleId) {
        const sum = db.summaries.find(s => s.userArticleId === Number(userArticleId));
        if (sum) {
            db.attachments = db.attachments.filter(a => a.summaryId !== sum.summaryId);
            db.summaries = db.summaries.filter(s => s.summaryId !== sum.summaryId);
            save();
        }
        return { ok: true };
    }

    function getPersonalNotes(userArticleId, requestingUserId) {
        // BR-09: Strictly private — ONLY the owner of userArticle can ever read personal notes
        const ua = getUserArticleById(userArticleId);
        if (!ua || ua.userId !== Number(requestingUserId)) return [];
        return clone(db.personalNotes.filter(n => n.userArticleId === Number(userArticleId)));
    }

    function savePersonalNote(userArticleId, { personalNoteId, noteText, pageReference }, requestingUserId) {
        const ua = getUserArticleById(userArticleId);
        if (!ua || ua.userId !== Number(requestingUserId)) {
            return { ok: false, error: 'دسترسی غیرمجاز به یادداشت خصوصی.' };
        }
        const now = new Date().toISOString();
        if (personalNoteId) {
            const note = db.personalNotes.find(n => n.personalNoteId === Number(personalNoteId) && n.userArticleId === Number(userArticleId));
            if (!note) return { ok: false, error: 'یادداشت یافت نشد.' };
            note.noteText = noteText.trim();
            note.pageReference = pageReference ? Number(pageReference) : null;
            note.updatedAt = now;
            save();
            return { ok: true, data: clone(note) };
        } else {
            const note = {
                personalNoteId: nextId(db.personalNotes, 'personalNoteId'),
                userArticleId: Number(userArticleId),
                noteText: noteText.trim(),
                pageReference: pageReference ? Number(pageReference) : null,
                createdAt: now,
                updatedAt: now
            };
            db.personalNotes.push(note);
            save();
            return { ok: true, data: clone(note) };
        }
    }

    function deletePersonalNote(personalNoteId, requestingUserId) {
        const note = db.personalNotes.find(n => n.personalNoteId === Number(personalNoteId));
        if (!note) return { ok: false, error: 'یادداشت یافت نشد.' };
        const ua = getUserArticleById(note.userArticleId);
        if (!ua || ua.userId !== Number(requestingUserId)) return { ok: false, error: 'مجوز حذف ندارید.' };
        db.personalNotes = db.personalNotes.filter(n => n.personalNoteId !== Number(personalNoteId));
        save();
        return { ok: true };
    }

    // ---- Shares (BR-10..BR-14) ----
    function getOwnedShares(ownerUserId) {
        const myUaIds = db.userArticles.filter(ua => ua.userId === Number(ownerUserId)).map(ua => ua.userArticleId);
        return db.articleShares
            .filter(sh => myUaIds.includes(sh.userArticleId))
            .map(sh => enrichShare(sh));
    }

    function getReceivedShares(recipientUserId) {
        return db.articleShares
            .filter(sh => sh.recipientUserId === Number(recipientUserId))
            .map(sh => enrichShare(sh));
    }

    function getShareById(articleShareId) {
        const sh = db.articleShares.find(s => s.articleShareId === Number(articleShareId));
        return sh ? enrichShare(sh) : null;
    }

    function enrichShare(sh) {
        if (!sh) return null;
        const ua = getUserArticleById(sh.userArticleId);
        const owner = ua ? getUserById(ua.userId) : null;
        const recipient = getUserById(sh.recipientUserId);
        const article = ua ? getArticleById(ua.articleId) : null;
        const summary = (sh.isActive && sh.canViewSummary && ua) ? getSummaryByUserArticle(ua.userArticleId) : null;
        const articleAttachments = (sh.isActive && sh.canViewArticleFile && article)
            ? db.attachments.filter(a => a.articleId === article.articleId)
            : [];
        const summaryAttachments = (summary)
            ? db.attachments.filter(a => a.summaryId === summary.summaryId)
            : [];
        return {
            ...clone(sh),
            owner: clone(owner),
            recipient: clone(recipient),
            article: clone(article),
            ownerReadingStatus: (sh.isActive && sh.canViewReadingProgress && ua) ? ua.readingStatus : null,
            summary,
            attachments: clone([...articleAttachments, ...summaryAttachments])
        };
    }

    function createShare({ userArticleId, recipientUserId, canViewMetadata = true, canViewArticleFile = false, canViewSummary = false, canComment = false, canViewReadingProgress = false }) {
        const ua = getUserArticleById(userArticleId);
        if (!ua) return { ok: false, error: 'مدخل مقاله یافت نشد.' };
        if (ua.userId === Number(recipientUserId)) {
            return { ok: false, error: 'امکان اشتراک‌گذاری مقاله با حساب خودتان وجود ندارد.' };
        }
        const dup = db.articleShares.find(s => s.userArticleId === Number(userArticleId) && s.recipientUserId === Number(recipientUserId) && s.isActive);
        if (dup) {
            return { ok: false, error: 'هم‌اکنون یک اشتراک فعال برای این مقاله با این گیرنده وجود دارد.' };
        }
        const share = {
            articleShareId: nextId(db.articleShares, 'articleShareId'),
            userArticleId: Number(userArticleId),
            recipientUserId: Number(recipientUserId),
            canViewMetadata: Boolean(canViewMetadata),
            canViewArticleFile: Boolean(canViewArticleFile),
            canViewSummary: Boolean(canViewSummary),
            canComment: Boolean(canComment),
            canViewReadingProgress: Boolean(canViewReadingProgress),
            isActive: true,
            sharedAt: new Date().toISOString(),
            revokedAt: null
        };
        db.articleShares.push(share);
        save();
        return { ok: true, data: enrichShare(share) };
    }

    function revokeShare(articleShareId, ownerUserId) {
        const sh = db.articleShares.find(s => s.articleShareId === Number(articleShareId));
        if (!sh) return { ok: false, error: 'اشتراک یافت نشد.' };
        const ua = getUserArticleById(sh.userArticleId);
        if (!ua || ua.userId !== Number(ownerUserId)) return { ok: false, error: 'فقط صاحب مدخل مجاز به لغو اشتراک است.' };
        // BR-13 & BR-14: Revoke immediately, preserve comment history!
        sh.isActive = false;
        sh.revokedAt = new Date().toISOString();
        save();
        return { ok: true, data: enrichShare(sh) };
    }

    // ---- Comments & 3-Criteria Reviews (PG-12) ----
    function getCommentsForShare(articleShareId) {
        return db.comments
            .filter(c => c.articleShareId === Number(articleShareId))
            .map(c => ({ ...clone(c), author: clone(getUserById(c.authorUserId)) }));
    }

    function addComment({ articleShareId, authorUserId, commentText, isSectionSpecific, targetSectionTitle, targetPageNumber }) {
        const sh = db.articleShares.find(s => s.articleShareId === Number(articleShareId));
        if (!sh) return { ok: false, error: 'اشتراک یافت نشد.' };
        if (!sh.isActive) return { ok: false, error: 'این اشتراک لغو شده است و امکان ثبت نظر جدید وجود ندارد.' };
        const ua = getUserArticleById(sh.userArticleId);
        const isOwner = ua && ua.userId === Number(authorUserId);
        const isRecipientWithPerm = sh.recipientUserId === Number(authorUserId) && sh.canComment;
        if (!isOwner && !isRecipientWithPerm) {
            return { ok: false, error: 'شما مجوز ثبت نظر روی این اشتراک را ندارید.' };
        }
        if (isSectionSpecific && (!targetSectionTitle || !targetSectionTitle.trim() || !targetPageNumber || Number(targetPageNumber) < 1)) {
            return { ok: false, error: 'برای نظر بخش‌محور، وارد کردن عنوان بخش و شماره صفحه معتبر الزامی است.' };
        }
        const comment = {
            commentId: nextId(db.comments, 'commentId'),
            articleShareId: Number(articleShareId),
            authorUserId: Number(authorUserId),
            commentText: commentText.trim(),
            isSectionSpecific: Boolean(isSectionSpecific),
            targetSectionTitle: isSectionSpecific ? targetSectionTitle.trim() : null,
            targetPageNumber: isSectionSpecific ? Number(targetPageNumber) : null,
            createdAt: new Date().toISOString(),
            editedAt: null
        };
        db.comments.push(comment);
        save();
        return { ok: true, data: { ...clone(comment), author: clone(getUserById(authorUserId)) } };
    }

    function updateComment(commentId, authorUserId, newText) {
        const c = db.comments.find(x => x.commentId === Number(commentId));
        if (!c) return { ok: false, error: 'نظر یافت نشد.' };
        if (c.authorUserId !== Number(authorUserId)) return { ok: false, error: 'فقط نویسنده نظر می‌تواند آن را ویرایش کند.' };
        const sh = db.articleShares.find(s => s.articleShareId === c.articleShareId);
        if (!sh || !sh.isActive) return { ok: false, error: 'پس از لغو اشتراک، نظرات فقط‌خواندنی هستند.' };
        c.commentText = newText.trim();
        c.editedAt = new Date().toISOString();
        save();
        return { ok: true, data: clone(c) };
    }

    function deleteComment(commentId, authorUserId) {
        const c = db.comments.find(x => x.commentId === Number(commentId));
        if (!c) return { ok: false, error: 'نظر یافت نشد.' };
        if (c.authorUserId !== Number(authorUserId)) return { ok: false, error: 'فقط نویسنده نظر می‌تواند آن را حذف کند.' };
        const sh = db.articleShares.find(s => s.articleShareId === c.articleShareId);
        if (!sh || !sh.isActive) return { ok: false, error: 'پس از لغو اشتراک، نظرات قبلی به صورت فقط‌خواندنی حفظ می‌شوند.' };
        db.comments = db.comments.filter(x => x.commentId !== Number(commentId));
        save();
        return { ok: true };
    }

    function getReviewForShare(articleShareId) {
        const r = db.reviews.find(x => x.articleShareId === Number(articleShareId));
        return r ? { ...clone(r), reviewer: clone(getUserById(r.reviewerUserId)) } : null;
    }

    function submitReview({ articleShareId, reviewerUserId, relevanceScore, clarityScore, methodologyScore, qualitativeNote }) {
        const sh = db.articleShares.find(s => s.articleShareId === Number(articleShareId));
        if (!sh || !sh.isActive) return { ok: false, error: 'اشتراک فعال نیست.' };
        if (sh.recipientUserId !== Number(reviewerUserId) || !sh.canComment) {
            return { ok: false, error: 'ارزیابی فقط برای گیرنده اشتراک دارای مجوز نظر مجاز است.' };
        }
        if (db.reviews.some(r => r.articleShareId === Number(articleShareId))) {
            return { ok: false, error: 'برای هر اشتراک تنها یک ارزیابی علمی می‌توان ثبت کرد.' };
        }
        const r1 = Number(relevanceScore), r2 = Number(clarityScore), r3 = Number(methodologyScore);
        if ([r1, r2, r3].some(v => v < 1 || v > 5 || !Number.isInteger(v))) {
            return { ok: false, error: 'امتیاز هر معیار باید عدد صحیح بین ۱ تا ۵ باشد.' };
        }
        const avg = Number(((r1 + r2 + r3) / 3).toFixed(2));
        const review = {
            reviewId: nextId(db.reviews, 'reviewId'),
            articleShareId: Number(articleShareId),
            reviewerUserId: Number(reviewerUserId),
            relevanceScore: r1,
            clarityScore: r2,
            methodologyScore: r3,
            overallAverage: avg,
            qualitativeNote: qualitativeNote ? qualitativeNote.trim() : null,
            submittedAt: new Date().toISOString()
        };
        db.reviews.push(review);
        save();
        return { ok: true, data: clone(review) };
    }

    function getAttachmentsForArticle(articleId) {
        return clone(db.attachments.filter(a => a.articleId === Number(articleId)));
    }

    function getAttachmentsForSummary(summaryId) {
        return clone(db.attachments.filter(a => a.summaryId === Number(summaryId)));
    }

    window.MockDataService = {
        init, resetDemoData, getDb, exportJson,
        getUsers, getUserById, getUserByEmail, registerUser, updateUserProfile, toggleUserActive,
        getCategories, getArticleCategories, saveCategory, toggleCategoryActive, getCategoryArticleCount, deleteCategory,
        getArticles, getArticleById, findArticleByDoi, saveArticle,
        getUserArticles, getUserArticleById, addToReadingList, updateReadingStatus, removeUserArticle,
        getSummaryByUserArticle, saveSummary, deleteSummary,
        getPersonalNotes, savePersonalNote, deletePersonalNote,
        getOwnedShares, getReceivedShares, getShareById, createShare, revokeShare,
        getCommentsForShare, addComment, updateComment, deleteComment,
        getReviewForShare, submitReview,
        getAttachmentsForArticle, getAttachmentsForSummary
    };
})();
