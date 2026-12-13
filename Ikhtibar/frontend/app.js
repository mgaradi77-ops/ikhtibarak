
"use strict";

/* =====================================
   إعدادات منصة اختبارك
===================================== */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const API_BASE = window.IKHTIBAR_API_URL || "";

const state = {
    page: "home",
    subjects: [],
    currentSubject: null,
    student: {
        college: "كلية الشريعة والقانون",
        level: "المستوى الرابع",
        number: "@طالب"
    }
};

/* أدوات مساعدة */
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);
}

function showMessage(message) {
    const toast = $("#toast");
    if (!toast) return alert(message);
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showMessage.timer);
    showMessage.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function savePreference(key, value) {
    try { localStorage.setItem(key, value); }
    catch (error) { console.warn("تعذر حفظ الإعداد:", error); }
}

function readPreference(key, fallback) {
    try { return localStorage.getItem(key) || fallback; }
    catch (error) { return fallback; }
}

/* المسار الدراسي - بدون فصول دراسية */
function loadStudentPreferences() {
    state.student.college = readPreference("ikhtibar_college", state.student.college);
    state.student.level = readPreference("ikhtibar_level", state.student.level);
    state.student.number = readPreference("ikhtibar_student_number", state.student.number);

    if ($("#collegeName")) $("#collegeName").textContent = state.student.college;
    if ($("#levelName")) $("#levelName").textContent = state.student.level;
    if ($("#studentNumber")) $("#studentNumber").textContent = state.student.number;
}

/* التنقل */
function navigateTo(page, updateHistory = true) {
    const validPages = ["home", "subject", "review", "results", "instructions", "more"];
    if (!validPages.includes(page)) return;

    state.page = page;
    $$(".page-section").forEach(section => {
        section.classList.toggle("active", section.dataset.section === page);
    });

    const navPage = page === "subject" ? "home" : page;
    $$(".nav-item").forEach(button => {
        const active = button.dataset.page === navPage;
        button.classList.toggle("active", active);
        if (active) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
    });

    if (updateHistory) {
        try { history.pushState({ page }, "", `#${page}`); }
        catch (error) { console.warn("تعذر تحديث سجل الصفحات:", error); }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
}

$$(".nav-item").forEach(button => {
    button.addEventListener("click", () => navigateTo(button.dataset.page));
});

window.addEventListener("popstate", event => {
    const page = event.state?.page || location.hash.replace("#", "") || "home";
    navigateTo(page, false);
});

/* النوافذ المنبثقة */
function openModal(title, content) {
    const root = $("#modalRoot");
    if (!root) return alert(title);
    root.innerHTML = `
        <div class="modal-overlay" id="modalOverlay">
            <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
                <div class="modal-header">
                    <h3 id="modalTitle">${escapeHTML(title)}</h3>
                    <button class="modal-close" id="closeModal" aria-label="إغلاق">×</button>
                </div>
                <div class="modal-body">${content}</div>
            </div>
        </div>`;
    $("#closeModal")?.addEventListener("click", closeModal);
    $("#modalOverlay")?.addEventListener("click", event => {
        if (event.target.id === "modalOverlay") closeModal();
    });
}

function closeModal() {
    const root = $("#modalRoot");
    if (root) root.innerHTML = "";
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
});

/* إعدادات المسار */
function openPathSettings() {
    const levels = ["المستوى الأول", "المستوى الثاني", "المستوى الثالث", "المستوى الرابع", "المستوى الخامس"];
    const options = levels.map(level =>
        `<option value="${level}" ${state.student.level === level ? "selected" : ""}>${level}</option>`
    ).join("");

    openModal("تغيير المسار الدراسي", `
        <p>حدد بيانات مسارك الدراسي. سيتم حفظ اختيارك على هذا الجهاز.</p>
        <label for="pathCollege">الكلية</label>
        <select id="pathCollege">
            <option value="كلية الشريعة والقانون" selected>كلية الشريعة والقانون</option>
        </select>
        <label for="pathLevel">المستوى الدراسي</label>
        <select id="pathLevel">${options}</select>
        <button class="modal-primary" id="savePath">حفظ المسار</button>
    `);

    $("#savePath")?.addEventListener("click", () => {
        state.student.college = $("#pathCollege").value;
        state.student.level = $("#pathLevel").value;
        savePreference("ikhtibar_college", state.student.college);
        savePreference("ikhtibar_level", state.student.level);
        if ($("#collegeName")) $("#collegeName").textContent = state.student.college;
        if ($("#levelName")) $("#levelName").textContent = state.student.level;
        closeModal();
        showMessage("تم حفظ المسار الدراسي على هذا الجهاز.");
        loadSubjects();
    });
}

$("#editPath")?.addEventListener("click", openPathSettings);
$("#morePath")?.addEventListener("click", openPathSettings);

/* حساب الطالب */
function openAccount() {
    openModal("حساب الطالب", `
        <div class="instruction-card"><span>♙</span><div><strong>معرف الطالب</strong><p>${escapeHTML(state.student.number)}</p></div></div>
        <div class="instruction-card"><span>▤</span><div><strong>الكلية</strong><p>${escapeHTML(state.student.college)}</p></div></div>
        <div class="instruction-card"><span>◈</span><div><strong>المستوى</strong><p>${escapeHTML(state.student.level)}</p></div></div>
        <p>تسجيل الدخول وإدارة الحسابات الفعلية يحتاجان إلى استكمال نظام المصادقة في الخادم.</p>
        <button class="modal-primary" id="accountChangePath">تعديل المسار الدراسي</button>
    `);
    $("#accountChangePath")?.addEventListener("click", () => {
        closeModal();
        openPathSettings();
    });
}

$("#accountBtn")?.addEventListener("click", openAccount);
$("#moreAccount")?.addEventListener("click", openAccount);

/* المشاركة */
async function sharePlatform() {
    const shareData = {
        title: "منصة اختبارك",
        text: "منصة المراجعة والاختبارات - كلية الشريعة والقانون"
    };
    if (location.protocol.startsWith("http")) shareData.url = location.href;

    try {
        if (navigator.share) {
            await navigator.share(shareData);
            return;
        }
        if (navigator.clipboard && shareData.url) {
            await navigator.clipboard.writeText(shareData.url);
            showMessage("تم نسخ رابط المنصة.");
            return;
        }
        showMessage("المشاركة غير متاحة في هذا المتصفح.");
    } catch (error) {
        if (error.name !== "AbortError") showMessage("تعذرت المشاركة حالياً.");
    }
}

$("#shareBtn")?.addEventListener("click", sharePlatform);
$("#moreShare")?.addEventListener("click", sharePlatform);
$("#moreBtn")?.addEventListener("click", () => navigateTo("more"));
$("#moreInstructions")?.addEventListener("click", () => navigateTo("instructions"));

/* إنشاء بطاقة مادة - الضغط على البطاقة يفتح تفاصيلها */
function createSubjectCard(subject, index) {
    const name = escapeHTML(subject.name || subject.title || "مقرر بدون اسم");
    const description = escapeHTML(subject.description || "مقرر دراسي");
    const icon = escapeHTML(subject.icon || "▤");
    return `
        <button class="subject-card subject-open"
                type="button"
                data-subject-index="${index}"
                aria-label="فتح مادة ${name}">
            <span class="subject-card-arrow">←</span>
            <span class="subject-heading">
                <span class="book-icon">${icon}</span>
                <span class="subject-info">
                    <strong>${name}</strong>
                    <small>${description}</small>
                </span>
            </span>
            <span class="subject-card-footer">
                <span>فتح المقرر</span><span class="subject-arrow">←</span>
            </span>
        </button>`;
}

/* تحميل المقررات */
async function loadSubjects() {
    const container = $("#subjects");
    if (!container) return;

    container.setAttribute("aria-busy", "true");
    container.innerHTML = '<div class="empty-state">جارٍ تحميل المقررات...</div>';

    try {
        const response = await fetch(`${API_BASE}/api/subjects`, {
            headers: { "Accept": "application/json" }
        });
        if (!response.ok) throw new Error("تعذر تحميل المقررات من الخادم.");

        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("استجابة الخادم غير صحيحة.");

        state.subjects = data;
        renderSubjects();
        renderReviewSubjects();
    } catch (error) {
        console.warn("Subjects API:", error.message);
        state.subjects = [];
        renderSubjects();
        renderReviewSubjects();
        showMessage("تعذر تحميل المقررات. تحقق من اتصال الخادم.");
    } finally {
        container.removeAttribute("aria-busy");
    }
}

function renderSubjects() {
    const container = $("#subjects");
    if (!container) return;

    if (!state.subjects.length) {
        container.innerHTML = '<div class="empty-state">لا توجد مقررات نشطة متاحة حالياً.</div>';
        return;
    }
    container.innerHTML = state.subjects.map(createSubjectCard).join("");
}

function renderReviewSubjects() {
    const container = $("#reviewSubjects");
    if (!container) return;

    if (!state.subjects.length) {
        container.innerHTML = '<div class="empty-state">لا توجد مقررات متاحة حالياً.</div>';
        return;
    }

    container.innerHTML = state.subjects.map((subject, index) => `
        <button class="settings-row review-subject" type="button" data-subject-index="${index}">
            <span>▤</span>
            <div><strong>${escapeHTML(subject.name || subject.title || "مقرر")}</strong><small>فتح صفحة المادة</small></div>
            <b>‹</b>
        </button>
    `).join("");
}

/* تفاصيل المادة */
function openSubject(subject) {
    if (!subject) return;
    state.currentSubject = subject;

    const name = subject.name || subject.title || "المقرر الدراسي";
    $("#detailSubjectName").textContent = name;
    $("#detailSubjectDescription").textContent = subject.description || "المقررات والاختبارات الخاصة بهذه المادة";

    const questionCount = subject.question_count ?? subject.questions_count ?? subject.total_questions;
    $("#detailQuestionCount").textContent =
        Number.isFinite(Number(questionCount)) ? Number(questionCount).toLocaleString("ar") : "—";

    const progress = Math.max(0, Math.min(100, Number(subject.progress || 0)));
    $("#detailProgressText").textContent = `${progress}% مكتمل`;
    $("#detailProgressBar").style.width = `${progress}%`;

    renderSubjectExams(subject);
    navigateTo("subject");
}

function renderSubjectExams(subject) {
    const container = $("#detailExamList");
    if (!container) return;

    const exams = Array.isArray(subject.exams) ? subject.exams : [];
    if (!exams.length) {
        container.innerHTML = `
            <div class="empty-state">
                لا توجد اختبارات منشورة لهذه المادة حالياً.
                <br>ستظهر الاختبارات هنا عند ربطها بمستودع الاختبارات.
            </div>`;
        return;
    }

    container.innerHTML = exams.map((exam, index) => `
        <article class="exam-card">
            <div class="exam-card-top">
                <span class="exam-status">${escapeHTML(exam.status || "متاح")}</span>
                <span class="exam-year">${escapeHTML(exam.year || "")}</span>
            </div>
            <h3>${escapeHTML(exam.title || `اختبار ${index + 1}`)}</h3>
            <p>${escapeHTML(exam.description || "اختبار خاص بالمقرر")}</p>
            <div class="exam-meta">${escapeHTML(exam.questions_count ?? "—")} سؤال</div>
            <button class="exam-start" type="button" data-exam-index="${index}">عرض الاختبار</button>
        </article>
    `).join("");
}

document.addEventListener("click", event => {
    const card = event.target.closest("[data-subject-index]");
    if (!card) return;
    const index = Number(card.dataset.subjectIndex);
    if (Number.isInteger(index)) openSubject(state.subjects[index]);
});

$("#backToSubjects")?.addEventListener("click", () => navigateTo("home"));

/* خيارات صفحة المادة */
function openSubjectAction(action) {
    const subject = state.currentSubject;
    if (!subject) {
        showMessage("اختر مادة أولاً.");
        return;
    }

    const labels = {
        previous: ["النماذج الامتحانية السابقة", "ستظهر هنا النماذج السابقة المنشورة لهذه المادة."],
        practice: ["الأسئلة التجريبية", "ستظهر هنا الاختبارات التدريبية وأسئلتها."],
        results: ["نتائج المادة", "ستظهر هنا نتائج محاولاتك في هذه المادة."],
        requests: ["طلبات المراجعة", "ستظهر هنا طلبات المراجعة المرتبطة بهذه المادة."],
        questions: ["صندوق الأسئلة", "يمكن تخصيص هذا القسم لاستقبال أسئلة الطلاب حول المادة."]
    };

    const [title, description] = labels[action] || ["خدمات المادة", "لا توجد بيانات متاحة حالياً."];
    openModal(title, `
        <div class="instruction-card">
            <span>▤</span>
            <div><strong>${escapeHTML(subject.name || subject.title || "المادة")}</strong><p>${description}</p></div>
        </div>
        <div class="empty-state">لا توجد بيانات مرتبطة بهذا القسم حتى الآن.</div>
    `);
}

document.addEventListener("click", event => {
    const button = event.target.closest("[data-detail-action]");
    if (button) openSubjectAction(button.dataset.detailAction);
});

document.addEventListener("click", event => {
    const button = event.target.closest("[data-exam-index]");
    if (!button || !state.currentSubject) return;
    const exam = state.currentSubject.exams?.[Number(button.dataset.examIndex)];
    if (!exam) return;
    openModal(exam.title || "تفاصيل الاختبار", `
        <p>${escapeHTML(exam.description || "تفاصيل الاختبار")}</p>
        <p>عدد الأسئلة: ${escapeHTML(exam.questions_count ?? "غير محدد")}</p>
        <div class="empty-state">واجهة حل الاختبار تحتاج إلى ربط بيانات الأسئلة ونظام التصحيح.</div>
    `);
});

/* النتائج */
function loadResults() {
    if ($("#attemptsTotal")) $("#attemptsTotal").textContent = "0";
    if ($("#averageScore")) $("#averageScore").textContent = "—";
    if ($("#resultsList")) {
        $("#resultsList").innerHTML = '<div class="empty-state">لا توجد نتائج مسجلة حتى الآن.</div>';
    }
}

/* تهيئة المنصة */
function initializePlatform() {
    loadStudentPreferences();
    loadResults();
    loadSubjects();

    const initialPage = location.hash.replace("#", "");
    if (["home", "review", "results", "instructions", "more"].includes(initialPage)) {
        navigateTo(initialPage, false);
    } else {
        navigateTo("home", false);
    }
    console.log("Ikhtibar interface initialized.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializePlatform, { once: true });
} else {
    initializePlatform();
}
