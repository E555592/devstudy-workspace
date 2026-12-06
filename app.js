(() => {
  const STORAGE_KEY = "devstudy-workspace-v1";
  const PROFILE_KEY = "devstudy-profile";
  const THEME_KEY = "devstudy-theme";

  const root = document.documentElement;
  const appSidebar = document.getElementById("appSidebar");
  const sidebarOpenBtn = document.getElementById("sidebarOpenBtn");
  const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");
  const appThemeToggle = document.getElementById("appThemeToggle");
  const appToast = document.getElementById("appToast");
  const saveIndicator = document.getElementById("saveIndicator");

  const VIEW_TITLES = {
    study: "خطة المذاكرة والمهام",
    projects: "لوحة المشاريع البرمجية",
    snippets: "مكتبة الأكواد والملاحظات",
    focus: "جلسات التركيز والسجل",
  };

  const TAG_CLASSES = {
    Algorithms: "tag--algo",
    Backend: "tag--backend",
    Frontend: "tag--project",
    Database: "tag--test",
    DevOps: "tag--backend",
  };

  function createDefaultData() {
    return {
      studyTasks: [
        {
          id: "st-1",
          title: "مراجعة تعقيد الخوارزميات Big-O وحل 3 مسائل Trees",
          tag: "Algorithms",
          mins: 45,
          done: true,
        },
        {
          id: "st-2",
          title: "تلخيص JWT Authentication & Refresh Tokens في Markdown",
          tag: "Backend",
          mins: 30,
          done: true,
        },
        {
          id: "st-3",
          title: "بناء Rate Limiting Middleware مع Redis",
          tag: "Backend",
          mins: 40,
          done: false,
          due: dateStrFromToday(2),
        },
        {
          id: "st-4",
          title: "كتابة Unit Tests لنقاط نهاية المستخدمين",
          tag: "Frontend",
          mins: 35,
          done: false,
        },
      ],
      projectCards: [
        {
          id: "pr-1",
          title: "إعداد Docker Compose للبيئة المحلية",
          repo: "TaskFlow API",
          status: "todo",
        },
        {
          id: "pr-2",
          title: "توثيق Endpoints عبر OpenAPI",
          repo: "TaskFlow API",
          status: "todo",
        },
        {
          id: "pr-3",
          title: "ربط تسجيل الدخول عبر OAuth 2.0",
          repo: "TaskFlow API",
          status: "doing",
        },
        {
          id: "pr-4",
          title: "تهيئة Schema قاعدة البيانات",
          repo: "TaskFlow API",
          status: "done",
        },
      ],
      snippets: [
        {
          id: "sn-1",
          title: "useDebounce Hook (React / TypeScript)",
          lang: "TypeScript",
          code: `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}`,
        },
        {
          id: "sn-2",
          title: "Express Async Error Handler Wrapper",
          lang: "JavaScript",
          code: `export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};`,
        },
        {
          id: "sn-3",
          title: "SQL — أعلى 5 مستخدمين نشاطاً آخر 7 أيام",
          lang: "SQL",
          code: `SELECT user_id, COUNT(*) AS sessions_count
FROM study_sessions
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY user_id
ORDER BY sessions_count DESC
LIMIT 5;`,
        },
      ],
      focusLogs: [
        {
          id: "fc-1",
          topic: "مراجعة Binary Search Trees",
          minutes: 25,
          at: "اليوم • 10:30 ص",
        },
      ],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultData();
      const parsed = JSON.parse(raw);
      return {
        studyTasks: Array.isArray(parsed.studyTasks) ? parsed.studyTasks : [],
        projectCards: Array.isArray(parsed.projectCards) ? parsed.projectCards : [],
        snippets: Array.isArray(parsed.snippets) ? parsed.snippets : [],
        focusLogs: Array.isArray(parsed.focusLogs) ? parsed.focusLogs : [],
      };
    } catch {
      return createDefaultData();
    }
  }

  let state = loadState();
  let currentView = "study";
  let studyFilter = "all";
  let activeSnippetId = state.snippets[0]?.id || null;
  let toastTimer = null;

  function showToast(msg) {
    if (!appToast) return;
    appToast.textContent = msg;
    appToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      appToast.hidden = true;
    }, 2400);
  }

  function persistState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (saveIndicator) {
      saveIndicator.textContent = "تم الحفظ محلياً ✓";
    }
    renderStats();
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // Due-date helpers (local dates, "YYYY-MM-DD")
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function dayDiff(dueStr) {
    if (!DATE_RE.test(dueStr || "")) return null;
    const [y, m, d] = dueStr.split("-").map(Number);
    const due = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((due - today) / 86400000);
  }

  function dateStrFromToday(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  function isOverdue(task) {
    const diff = dayDiff(task.due);
    return !task.done && diff !== null && diff < 0;
  }

  function dueLabel(task) {
    const diff = dayDiff(task.due);
    if (diff === null) return null;
    if (task.done) {
      const [y, m, d] = task.due.split("-").map(Number);
      return { text: new Date(y, m - 1, d).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }), cls: "" };
    }
    if (diff < 0) return { text: `متأخرة ${diff === -1 ? "يوم" : `${-diff} أيام`}`, cls: "is-overdue" };
    if (diff === 0) return { text: "اليوم", cls: "is-today" };
    if (diff === 1) return { text: "غداً", cls: "" };
    const [y, m, d] = task.due.split("-").map(Number);
    return { text: new Date(y, m - 1, d).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }), cls: "" };
  }

  // Confirm dialog (replaces native confirm)
  const confirmModal = document.getElementById("confirmModal");
  const confirmTitleEl = document.getElementById("confirmTitle");
  const confirmMsgEl = document.getElementById("confirmMsg");
  const confirmOkBtn = document.getElementById("confirmOkBtn");
  const confirmCancelBtn = document.getElementById("confirmCancelBtn");
  let confirmResolver = null;

  function settleConfirm(result) {
    if (!confirmResolver) return;
    const resolve = confirmResolver;
    confirmResolver = null;
    if (confirmModal) confirmModal.hidden = true;
    resolve(result);
  }

  function confirmAction(message, { title = "تأكيد الإجراء", okLabel = "تأكيد" } = {}) {
    if (!confirmModal) return Promise.resolve(window.confirm(message));
    if (confirmResolver) settleConfirm(false);
    confirmTitleEl.textContent = title;
    confirmMsgEl.textContent = message;
    confirmOkBtn.textContent = okLabel;
    confirmModal.hidden = false;
    confirmCancelBtn.focus();
    return new Promise((resolve) => {
      confirmResolver = resolve;
    });
  }

  confirmOkBtn?.addEventListener("click", () => settleConfirm(true));
  confirmCancelBtn?.addEventListener("click", () => settleConfirm(false));
  confirmModal?.addEventListener("click", (e) => {
    if (e.target === confirmModal) settleConfirm(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && confirmModal && !confirmModal.hidden) settleConfirm(false);
  });

  // Generic edit dialog: fields = [{ key, label, type, value, options, min, max, step, required }]
  const editModal = document.getElementById("editModal");
  const editTitleEl = document.getElementById("editTitle");
  const editForm = document.getElementById("editForm");
  let editResolver = null;

  function closeEditDialog(result) {
    if (!editResolver) return;
    const resolve = editResolver;
    editResolver = null;
    if (editModal) editModal.hidden = true;
    resolve(result);
  }

  function openEditDialog(title, fields) {
    if (!editModal || !editForm) return Promise.resolve(null);
    if (editResolver) closeEditDialog(null);
    editTitleEl.textContent = title;
    editForm.innerHTML = "";

    const inputs = {};
    fields.forEach((f, i) => {
      const wrap = document.createElement("div");
      wrap.className = "field";
      const id = `editField-${i}`;
      const label = document.createElement("label");
      label.htmlFor = id;
      label.textContent = f.label;

      let input;
      if (f.type === "select") {
        input = document.createElement("select");
        f.options.forEach((opt) => {
          const o = document.createElement("option");
          o.value = opt.value;
          o.textContent = opt.label;
          input.appendChild(o);
        });
        input.value = f.value;
      } else {
        input = document.createElement("input");
        input.type = f.type || "text";
        input.value = f.value ?? "";
        if (f.min != null) input.min = f.min;
        if (f.max != null) input.max = f.max;
        if (f.step != null) input.step = f.step;
        if (f.type === "number") input.dir = "ltr";
      }
      input.id = id;
      if (f.required) input.required = true;
      inputs[f.key] = input;
      wrap.append(label, input);
      editForm.appendChild(wrap);
    });

    const actions = document.createElement("div");
    actions.className = "edit-form__actions";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn btn--ghost";
    cancel.textContent = "إلغاء";
    cancel.addEventListener("click", () => closeEditDialog(null));
    const save = document.createElement("button");
    save.type = "submit";
    save.className = "btn btn--primary";
    save.textContent = "حفظ التعديل";
    actions.append(cancel, save);
    editForm.appendChild(actions);

    editForm.onsubmit = (e) => {
      e.preventDefault();
      const values = {};
      fields.forEach((f) => {
        values[f.key] = inputs[f.key].value;
      });
      closeEditDialog(values);
    };

    editModal.hidden = false;
    const first = editForm.querySelector("input, select");
    first?.focus();
    first?.select?.();
    return new Promise((resolve) => {
      editResolver = resolve;
    });
  }

  editModal?.addEventListener("click", (e) => {
    if (e.target === editModal) closeEditDialog(null);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && editModal && !editModal.hidden) closeEditDialog(null);
  });

  // Theme & Profile Greeting
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  }

  appThemeToggle?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  });

  try {
    const profileRaw = localStorage.getItem(PROFILE_KEY);
    if (profileRaw) {
      const profile = JSON.parse(profileRaw);
      const greetingEl = document.getElementById("appGreeting");
      if (greetingEl && profile.track) {
        greetingEl.textContent = `المسار الحالي: ${profile.track} • حفظ تلقائي محلياً`;
      }
    }
  } catch {
    // ignore malformed profile
  }

  // Sidebar mobile toggle
  sidebarOpenBtn?.addEventListener("click", () => appSidebar?.classList.add("is-open"));
  sidebarCloseBtn?.addEventListener("click", () => appSidebar?.classList.remove("is-open"));

  // View switching
  const navItems = document.querySelectorAll(".app-nav__item");
  const viewPanels = document.querySelectorAll("[data-view-panel]");
  const appPageTitle = document.getElementById("appPageTitle");

  function switchView(viewName) {
    currentView = viewName;
    navItems.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.view === viewName));
    viewPanels.forEach((panel) => {
      const match = panel.dataset.viewPanel === viewName;
      panel.classList.toggle("is-active", match);
      panel.hidden = !match;
    });
    if (appPageTitle) appPageTitle.textContent = VIEW_TITLES[viewName] || "مساحة العمل";
    appSidebar?.classList.remove("is-open");
  }

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // Stats rendering
  function renderStats() {
    const totalStudy = state.studyTasks.length;
    const doneStudy = state.studyTasks.filter((t) => t.done).length;
    const pct = totalStudy ? Math.round((doneStudy / totalStudy) * 100) : 0;

    const statStudyProgress = document.getElementById("statStudyProgress");
    const statStudyBar = document.getElementById("statStudyBar");
    const statActiveProjects = document.getElementById("statActiveProjects");
    const statSnippets = document.getElementById("statSnippets");
    const statFocusMinutes = document.getElementById("statFocusMinutes");
    const statSessionsCount = document.getElementById("statSessionsCount");

    if (statStudyProgress) statStudyProgress.textContent = `${pct}%`;
    if (statStudyBar) statStudyBar.style.width = `${pct}%`;

    const activeProjects = state.projectCards.filter((c) => c.status !== "done").length;
    if (statActiveProjects) statActiveProjects.textContent = String(activeProjects);
    if (statSnippets) statSnippets.textContent = String(state.snippets.length);

    const totalFocusMins = state.focusLogs.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
    if (statFocusMinutes) statFocusMinutes.textContent = `${totalFocusMins} د`;
    if (statSessionsCount) statSessionsCount.textContent = `${state.focusLogs.length} جلسات مكتملة`;

    const navStudyCount = document.getElementById("navStudyCount");
    const navProjectsCount = document.getElementById("navProjectsCount");
    const navSnippetsCount = document.getElementById("navSnippetsCount");
    const navFocusCount = document.getElementById("navFocusCount");

    if (navStudyCount) navStudyCount.textContent = String(totalStudy);
    if (navProjectsCount) navProjectsCount.textContent = String(state.projectCards.length);
    if (navSnippetsCount) navSnippetsCount.textContent = String(state.snippets.length);
    if (navFocusCount) navFocusCount.textContent = String(state.focusLogs.length);
  }

  // VIEW 1: Study Tasks
  const appStudyList = document.getElementById("appStudyList");
  const studyEmptyState = document.getElementById("studyEmptyState");
  const studyFilterInfo = document.getElementById("studyFilterInfo");
  const addStudyForm = document.getElementById("addStudyForm");

  function renderStudyTasks() {
    if (!appStudyList) return;
    appStudyList.innerHTML = "";

    const filtered = state.studyTasks
      .filter((task) => {
        if (studyFilter === "pending") return !task.done;
        if (studyFilter === "done") return task.done;
        if (studyFilter === "overdue") return isOverdue(task);
        return true;
      })
      .sort((a, b) => {
        const rank = (t) => (t.done ? 2 : t.due ? 0 : 1);
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        if (ra === 0) return String(a.due).localeCompare(String(b.due));
        return 0;
      });

    const overdueCount = state.studyTasks.filter(isOverdue).length;
    const banner = document.getElementById("studyOverdueBanner");
    if (banner) {
      banner.hidden = overdueCount === 0;
      banner.textContent =
        overdueCount === 1 ? "لديك مهمة متأخرة عن موعد تسليمها." : `لديك ${overdueCount} مهام متأخرة عن موعد تسليمها.`;
    }

    if (studyFilterInfo) {
      studyFilterInfo.textContent = `عرض ${filtered.length} من أصل ${state.studyTasks.length} مهمة`;
    }
    if (studyEmptyState) studyEmptyState.hidden = filtered.length > 0;

    filtered.forEach((task) => {
      const li = document.createElement("li");
      li.className = `app-task-item${task.done ? " is-done" : ""}${isOverdue(task) ? " is-overdue" : ""}`;

      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(task.done);
      checkbox.addEventListener("change", () => {
        task.done = checkbox.checked;
        persistState();
        renderStudyTasks();
      });

      const titleSpan = document.createElement("span");
      titleSpan.className = "task-title";
      titleSpan.textContent = task.title;

      label.append(checkbox, titleSpan);

      const meta = document.createElement("div");
      meta.className = "app-task-meta";

      const mins = document.createElement("span");
      mins.className = "mins-badge";
      mins.dir = "ltr";
      mins.textContent = `${task.mins || 30}m`;

      const spentBadge = document.createElement("span");
      if (task.spent > 0) {
        spentBadge.className = "spent-badge";
        spentBadge.dir = "ltr";
        spentBadge.title = "الوقت المسجل على المهمة";
        spentBadge.textContent = `${task.spent}m ✓`;
      }

      const due = dueLabel(task);
      const dueBadge = document.createElement("span");
      if (due) {
        dueBadge.className = `due-badge ${due.cls}`.trim();
        dueBadge.textContent = due.text;
        dueBadge.title = "موعد التسليم";
      }

      const tag = document.createElement("span");
      tag.className = `task-tag ${TAG_CLASSES[task.tag] || "tag--backend"}`;
      tag.dir = "ltr";
      tag.textContent = task.tag;

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-edit";
      editBtn.setAttribute("aria-label", "تعديل المهمة");
      editBtn.title = "تعديل";
      editBtn.textContent = "✎";
      editBtn.addEventListener("click", async () => {
        const tagSelect = document.getElementById("studyInputTag");
        const values = await openEditDialog("تعديل المهمة", [
          { key: "title", label: "عنوان المهمة", value: task.title, required: true },
          {
            key: "tag",
            label: "التصنيف",
            type: "select",
            value: task.tag,
            options: Array.from(tagSelect?.options || []).map((o) => ({ value: o.value, label: o.textContent })),
          },
          { key: "mins", label: "المدة بالدقائق", type: "number", value: task.mins || 30, min: 5, max: 240, step: 5, required: true },
          { key: "due", label: "موعد التسليم (اختياري)", type: "date", value: task.due || "" },
        ]);
        if (!values) return;
        const title = values.title.trim();
        if (!title) return;
        task.title = title;
        task.tag = values.tag;
        task.mins = Math.min(240, Math.max(5, Number(values.mins) || 30));
        task.due = DATE_RE.test(values.due || "") ? values.due : "";
        persistState();
        renderStudyTasks();
        renderStats();
        showToast("تم تعديل المهمة");
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-delete";
      delBtn.setAttribute("aria-label", "حذف المهمة");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", async () => {
        const ok = await confirmAction("سيتم حذف هذه المهمة نهائياً. هل تريد المتابعة؟", {
          title: "حذف المهمة",
          okLabel: "حذف",
        });
        if (!ok) return;
        state.studyTasks = state.studyTasks.filter((t) => t.id !== task.id);
        persistState();
        renderStudyTasks();
        showToast("تم حذف المهمة");
      });

      meta.append(mins);
      if (task.spent > 0) meta.append(spentBadge);
      if (due) meta.append(dueBadge);
      meta.append(tag, editBtn, delBtn);
      li.append(label, meta);
      appStudyList.appendChild(li);
    });

    renderFocusTaskOptions();
  }

  document.querySelectorAll("#studyFilterPills .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      studyFilter = pill.dataset.filter || "all";
      document
        .querySelectorAll("#studyFilterPills .filter-pill")
        .forEach((p) => p.classList.toggle("is-active", p === pill));
      renderStudyTasks();
    });
  });

  addStudyForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const titleEl = document.getElementById("studyInputTitle");
    const tagEl = document.getElementById("studyInputTag");
    const minsEl = document.getElementById("studyInputMins");
    const dueEl = document.getElementById("studyInputDue");

    const title = titleEl?.value.trim();
    if (!title) return;

    state.studyTasks.unshift({
      id: uid("st"),
      title,
      tag: tagEl?.value || "Backend",
      mins: Number(minsEl?.value) || 30,
      done: false,
      due: DATE_RE.test(dueEl?.value || "") ? dueEl.value : "",
    });

    if (titleEl) titleEl.value = "";
    if (dueEl) dueEl.value = "";
    persistState();
    renderStudyTasks();
    showToast("تمت إضافة مهمة المذاكرة");
  });

  // VIEW 2: Kanban Board
  const colTodo = document.getElementById("colTodo");
  const colDoing = document.getElementById("colDoing");
  const colDone = document.getElementById("colDone");
  const addProjectForm = document.getElementById("addProjectForm");
  let draggedCardId = null;

  function moveCard(cardId, nextStatus) {
    const card = state.projectCards.find((c) => c.id === cardId);
    if (!card || card.status === nextStatus) return;
    card.status = nextStatus;
    persistState();
    renderKanban();
  }

  function renderKanban() {
    const columns = {
      todo: colTodo,
      doing: colDoing,
      done: colDone,
    };

    Object.values(columns).forEach((col) => {
      if (col) col.innerHTML = "";
    });

    const counts = { todo: 0, doing: 0, done: 0 };

    state.projectCards.forEach((card) => {
      const targetCol = columns[card.status] || colTodo;
      if (!targetCol) return;
      counts[card.status] = (counts[card.status] || 0) + 1;

      const cardEl = document.createElement("article");
      cardEl.className = "app-kanban-card";
      cardEl.draggable = true;
      cardEl.addEventListener("dragstart", () => {
        draggedCardId = card.id;
      });

      const titleEl = document.createElement("strong");
      titleEl.textContent = card.title;

      const footer = document.createElement("div");
      footer.className = "app-kanban-card__footer";

      const repoTag = document.createElement("span");
      repoTag.className = "repo-tag";
      repoTag.dir = "ltr";
      repoTag.textContent = card.repo || "Project";

      const actions = document.createElement("div");
      actions.className = "card-move-actions";

      const statusOptions = [
        { key: "todo", label: "انتظار" },
        { key: "doing", label: "تنفيذ" },
        { key: "done", label: "تم" },
      ];

      statusOptions.forEach((opt) => {
        if (opt.key === card.status) return;
        const moveBtn = document.createElement("button");
        moveBtn.type = "button";
        moveBtn.className = "mini-move-btn";
        moveBtn.textContent = opt.label;
        moveBtn.addEventListener("click", () => moveCard(card.id, opt.key));
        actions.appendChild(moveBtn);
      });

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-edit";
      editBtn.setAttribute("aria-label", "تعديل البطاقة");
      editBtn.title = "تعديل";
      editBtn.textContent = "✎";
      editBtn.addEventListener("click", async () => {
        const values = await openEditDialog("تعديل البطاقة", [
          { key: "title", label: "عنوان البطاقة", value: card.title, required: true },
          { key: "repo", label: "المستودع أو المشروع", value: card.repo || "" },
          {
            key: "status",
            label: "الحالة",
            type: "select",
            value: card.status,
            options: [
              { value: "todo", label: "في الانتظار" },
              { value: "doing", label: "قيد التنفيذ" },
              { value: "done", label: "تم" },
            ],
          },
        ]);
        if (!values) return;
        const title = values.title.trim();
        if (!title) return;
        card.title = title;
        card.repo = values.repo.trim();
        card.status = values.status;
        persistState();
        renderKanban();
        renderStats();
        showToast("تم تعديل البطاقة");
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-delete";
      delBtn.setAttribute("aria-label", "حذف البطاقة");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", async () => {
        const ok = await confirmAction("سيتم حذف بطاقة المشروع نهائياً. هل تريد المتابعة؟", {
          title: "حذف البطاقة",
          okLabel: "حذف",
        });
        if (!ok) return;
        state.projectCards = state.projectCards.filter((c) => c.id !== card.id);
        persistState();
        renderKanban();
        showToast("تم حذف مهمة المشروع");
      });

      actions.append(editBtn, delBtn);
      footer.append(repoTag, actions);
      cardEl.append(titleEl, footer);
      targetCol.appendChild(cardEl);
    });

    const countTodo = document.getElementById("countTodo");
    const countDoing = document.getElementById("countDoing");
    const countDone = document.getElementById("countDone");
    if (countTodo) countTodo.textContent = String(counts.todo);
    if (countDoing) countDoing.textContent = String(counts.doing);
    if (countDone) countDone.textContent = String(counts.done);
  }

  document.querySelectorAll(".app-kanban-col").forEach((colEl) => {
    colEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      colEl.classList.add("is-drop-target");
    });
    colEl.addEventListener("dragleave", () => {
      colEl.classList.remove("is-drop-target");
    });
    colEl.addEventListener("drop", (e) => {
      e.preventDefault();
      colEl.classList.remove("is-drop-target");
      if (draggedCardId && colEl.dataset.status) {
        moveCard(draggedCardId, colEl.dataset.status);
        draggedCardId = null;
      }
    });
  });

  addProjectForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const titleEl = document.getElementById("projectInputTitle");
    const repoEl = document.getElementById("projectInputRepo");
    const statusEl = document.getElementById("projectInputStatus");

    const title = titleEl?.value.trim();
    if (!title) return;

    state.projectCards.unshift({
      id: uid("pr"),
      title,
      repo: repoEl?.value.trim() || "Project",
      status: statusEl?.value || "todo",
    });

    if (titleEl) titleEl.value = "";
    persistState();
    renderKanban();
    showToast("تمت إضافة المهمة إلى اللوحة");
  });

  // VIEW 3: Snippets & Notes
  const snippetsListEl = document.getElementById("snippetsList");
  const snippetSearchInput = document.getElementById("snippetSearchInput");
  const snippetTitleInput = document.getElementById("snippetTitleInput");
  const snippetLangInput = document.getElementById("snippetLangInput");
  const snippetCodeInput = document.getElementById("snippetCodeInput");
  const snippetForm = document.getElementById("snippetForm");
  const newSnippetBtn = document.getElementById("newSnippetBtn");
  const copyActiveSnippetBtn = document.getElementById("copyActiveSnippetBtn");
  const deleteActiveSnippetBtn = document.getElementById("deleteActiveSnippetBtn");

  function loadSnippetIntoEditor(snippet) {
    if (!snippet) {
      activeSnippetId = null;
      if (snippetTitleInput) snippetTitleInput.value = "";
      if (snippetLangInput) snippetLangInput.value = "TypeScript";
      if (snippetCodeInput) snippetCodeInput.value = "";
      return;
    }
    activeSnippetId = snippet.id;
    if (snippetTitleInput) snippetTitleInput.value = snippet.title;
    if (snippetLangInput) snippetLangInput.value = snippet.lang || "TypeScript";
    if (snippetCodeInput) snippetCodeInput.value = snippet.code || "";
  }

  function renderSnippets() {
    if (!snippetsListEl) return;
    const q = (snippetSearchInput?.value || "").trim().toLowerCase();
    snippetsListEl.innerHTML = "";

    const filtered = state.snippets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.lang.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
    );

    if (activeSnippetId && !state.snippets.some((s) => s.id === activeSnippetId)) {
      activeSnippetId = state.snippets[0]?.id || null;
    }

    filtered.forEach((snippet) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `snippet-list-item${snippet.id === activeSnippetId ? " is-active" : ""}`;

      const strong = document.createElement("strong");
      strong.textContent = snippet.title;

      const span = document.createElement("span");
      span.dir = "ltr";
      span.textContent = snippet.lang;

      btn.append(strong, span);
      btn.addEventListener("click", () => {
        loadSnippetIntoEditor(snippet);
        renderSnippets();
      });
      snippetsListEl.appendChild(btn);
    });

    const active = state.snippets.find((s) => s.id === activeSnippetId);
    if (active && snippetTitleInput && !snippetTitleInput.value && !snippetCodeInput?.value) {
      loadSnippetIntoEditor(active);
    }
  }

  snippetSearchInput?.addEventListener("input", renderSnippets);

  newSnippetBtn?.addEventListener("click", () => {
    loadSnippetIntoEditor(null);
    renderSnippets();
    snippetTitleInput?.focus();
  });

  snippetForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = snippetTitleInput?.value.trim();
    const lang = snippetLangInput?.value || "TypeScript";
    const code = snippetCodeInput?.value || "";
    if (!title || !code.trim()) return;

    if (activeSnippetId) {
      const existing = state.snippets.find((s) => s.id === activeSnippetId);
      if (existing) {
        existing.title = title;
        existing.lang = lang;
        existing.code = code;
      }
    } else {
      const created = { id: uid("sn"), title, lang, code };
      state.snippets.unshift(created);
      activeSnippetId = created.id;
    }

    persistState();
    renderSnippets();
    showToast("تم حفظ المقتطف في مكتبتك");
  });

  copyActiveSnippetBtn?.addEventListener("click", async () => {
    const code = snippetCodeInput?.value || "";
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      showToast("تم نسخ الكود إلى الحافظة");
    } catch {
      showToast("تعذر النسخ التلقائي");
    }
  });

  deleteActiveSnippetBtn?.addEventListener("click", async () => {
    if (!activeSnippetId) {
      loadSnippetIntoEditor(null);
      return;
    }
    const ok = await confirmAction("سيتم حذف هذا المقتطف نهائياً. هل تريد المتابعة؟", {
      title: "حذف المقتطف",
      okLabel: "حذف",
    });
    if (!ok) return;
    state.snippets = state.snippets.filter((s) => s.id !== activeSnippetId);
    activeSnippetId = state.snippets[0]?.id || null;
    loadSnippetIntoEditor(state.snippets[0] || null);
    persistState();
    renderSnippets();
    showToast("تم حذف المقتطف");
  });

  // VIEW 4: Focus Timer & Session Log
  let selectedMinutes = 25;
  let remainingSeconds = selectedMinutes * 60;
  let timerInterval = null;
  let timerEndAt = null;
  let audioCtx = null;
  const BASE_TITLE = document.title;

  const appTimerDisplay = document.getElementById("appTimerDisplay");
  const focusViewClock = document.getElementById("focusViewClock");
  const appTimerBadge = document.getElementById("appTimerBadge");
  const appTimerStartBtn = document.getElementById("appTimerStartBtn");
  const appTimerResetBtn = document.getElementById("appTimerResetBtn");
  const focusViewStartBtn = document.getElementById("focusViewStartBtn");
  const focusLogNowBtn = document.getElementById("focusLogNowBtn");
  const focusTopicInput = document.getElementById("focusTopicInput");
  const focusLogList = document.getElementById("focusLogList");
  const focusEmptyState = document.getElementById("focusEmptyState");
  const clearFocusLogBtn = document.getElementById("clearFocusLogBtn");

  function formatTime(totalSecs) {
    const m = String(Math.floor(totalSecs / 60)).padStart(2, "0");
    const s = String(totalSecs % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function renderTimerClocks() {
    const formatted = formatTime(remainingSeconds);
    if (appTimerDisplay) appTimerDisplay.textContent = formatted;
    if (focusViewClock) focusViewClock.textContent = formatted;
    if (timerInterval) document.title = `${formatted} • ${BASE_TITLE}`;
    if (focusLogNowBtn) focusLogNowBtn.textContent = `تسجيل جلسة مكتملة الآن (+${selectedMinutes}د)`;
  }

  function playChime() {
    try {
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") audioCtx.resume();
      [0, 0.28, 0.56].forEach((offset, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = i === 2 ? 1046 : 784;
        const t = audioCtx.currentTime + offset;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.25, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    } catch {
      /* sound is optional */
    }
  }

  function notifySessionDone(minutes) {
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("انتهت جلسة التركيز", {
          body: `أحسنت! أكملت ${minutes} دقيقة تركيز.`,
          icon: "icon-192.png",
        });
      }
    } catch {
      /* notifications are optional */
    }
  }

  const focusTaskSelect = document.getElementById("focusTaskSelect");

  function renderFocusTaskOptions() {
    if (!focusTaskSelect) return;
    const previous = focusTaskSelect.value;
    focusTaskSelect.innerHTML = "";
    const free = document.createElement("option");
    free.value = "";
    free.textContent = "موضوع حر (بدون مهمة)";
    focusTaskSelect.appendChild(free);
    state.studyTasks
      .filter((t) => !t.done)
      .forEach((t) => {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = t.title;
        focusTaskSelect.appendChild(opt);
      });
    focusTaskSelect.value = Array.from(focusTaskSelect.options).some((o) => o.value === previous) ? previous : "";
  }

  focusTaskSelect?.addEventListener("change", () => {
    const task = state.studyTasks.find((t) => t.id === focusTaskSelect.value);
    if (task && focusTopicInput) focusTopicInput.value = task.title;
  });

  function logFocusSession(minutes) {
    const linkedTask = state.studyTasks.find((t) => t.id === focusTaskSelect?.value);
    const topic = linkedTask?.title || focusTopicInput?.value.trim() || "جلسة مذاكرة ومشروع برمجي";
    const now = new Date();
    const timeLabel = now.toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
    });

    state.focusLogs.unshift({
      id: uid("fc"),
      topic,
      minutes,
      at: `اليوم • ${timeLabel}`,
      ts: now.getTime(),
      ...(linkedTask ? { taskId: linkedTask.id } : {}),
    });
    if (linkedTask) linkedTask.spent = (Number(linkedTask.spent) || 0) + minutes;
    persistState();
    renderFocusLogs();
    if (linkedTask) renderStudyTasks();
  }

  function stopTimer(badgeText) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerEndAt = null;
    document.title = BASE_TITLE;
    if (appTimerStartBtn) appTimerStartBtn.textContent = "ابدأ";
    if (focusViewStartBtn) focusViewStartBtn.textContent = "بدء الجلسة";
    if (appTimerBadge && badgeText) appTimerBadge.textContent = badgeText;
  }

  function toggleTimer() {
    if (timerInterval) {
      remainingSeconds = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
      stopTimer("متوقف");
      renderTimerClocks();
      return;
    }

    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
      }
    } catch {
      /* optional features */
    }

    if (appTimerBadge) appTimerBadge.textContent = "نشط";
    if (appTimerStartBtn) appTimerStartBtn.textContent = "إيقاف";
    if (focusViewStartBtn) focusViewStartBtn.textContent = "إيقاف مؤقت";

    timerEndAt = Date.now() + remainingSeconds * 1000;
    timerInterval = setInterval(() => {
      remainingSeconds = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
      renderTimerClocks();
      if (remainingSeconds <= 0) {
        logFocusSession(selectedMinutes);
        playChime();
        notifySessionDone(selectedMinutes);
        remainingSeconds = selectedMinutes * 60;
        stopTimer("مكتمل ✓");
        renderTimerClocks();
        showToast(`رائع! تم تسجيل جلسة ${selectedMinutes} دقيقة.`);
      }
    }, 250);
  }

  document.querySelectorAll("[data-timer-mins]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedMinutes = Number(btn.dataset.timerMins) || 25;
      remainingSeconds = selectedMinutes * 60;
      stopTimer("جاهز");
      renderTimerClocks();
      document
        .querySelectorAll("[data-timer-mins]")
        .forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  appTimerStartBtn?.addEventListener("click", toggleTimer);
  focusViewStartBtn?.addEventListener("click", toggleTimer);

  appTimerResetBtn?.addEventListener("click", () => {
    remainingSeconds = selectedMinutes * 60;
    stopTimer("جاهز");
    renderTimerClocks();
  });

  focusLogNowBtn?.addEventListener("click", () => {
    logFocusSession(selectedMinutes);
    showToast(`تم تسجيل جلسة (${selectedMinutes} دقيقة) في السجل`);
  });

  clearFocusLogBtn?.addEventListener("click", async () => {
    if (!state.focusLogs.length) return;
    const ok = await confirmAction("سيتم مسح كل سجل جلسات التركيز نهائياً. هل تريد المتابعة؟", {
      title: "مسح السجل",
      okLabel: "مسح",
    });
    if (!ok) return;
    state.focusLogs = [];
    persistState();
    renderFocusLogs();
    showToast("تم مسح سجل الجلسات");
  });

  function renderWeekChart() {
    const chart = document.getElementById("weekChart");
    const totalEl = document.getElementById("weekTotal");
    if (!chart) return;
    chart.innerHTML = "";

    const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({ date: d, key: dayKey(d), mins: 0, today: i === 0 });
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    state.focusLogs.forEach((log) => {
      if (typeof log.ts !== "number") return;
      const bucket = byKey.get(dayKey(new Date(log.ts)));
      if (bucket) bucket.mins += Number(log.minutes) || 0;
    });

    const total = days.reduce((sum, d) => sum + d.mins, 0);
    const max = Math.max(...days.map((d) => d.mins), 1);
    if (totalEl) totalEl.textContent = total ? `الإجمالي: ${total} دقيقة` : "ستظهر الإحصائيات بعد أول جلسة";

    days.forEach((d) => {
      const col = document.createElement("div");
      col.className = `week-col${d.today ? " is-today" : ""}`;
      const val = document.createElement("span");
      val.className = "week-val";
      val.textContent = d.mins ? String(d.mins) : "";
      const bar = document.createElement("div");
      bar.className = `week-bar${d.mins ? "" : " is-empty"}`;
      bar.style.height = d.mins ? `${Math.max(6, Math.round((d.mins / max) * 120))}px` : "4px";
      const label = document.createElement("span");
      label.className = "week-day";
      label.textContent = d.today ? "اليوم" : d.date.toLocaleDateString("ar-EG", { weekday: "short" });
      col.append(val, bar, label);
      chart.appendChild(col);
    });
  }

  function renderFocusLogs() {
    renderWeekChart();
    if (!focusLogList) return;
    focusLogList.innerHTML = "";
    if (focusEmptyState) focusEmptyState.hidden = state.focusLogs.length > 0;

    state.focusLogs.forEach((item) => {
      const li = document.createElement("li");
      li.className = "focus-log-item";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = item.topic;
      const meta = document.createElement("span");
      meta.textContent = item.at;
      info.append(title, meta);

      const badge = document.createElement("span");
      badge.className = "ws-badge ws-badge--emerald";
      badge.dir = "ltr";
      badge.textContent = `${item.minutes} min`;

      li.append(info, badge);
      focusLogList.appendChild(li);
    });
  }

  // Export & Reset Backup
  document.getElementById("exportDataBtn")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devstudy-workspace-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("تم تنزيل نسخة احتياطية من بياناتك");
  });

  const importDataBtn = document.getElementById("importDataBtn");
  const importDataInput = document.getElementById("importDataInput");
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

  function asText(value, fallback = "") {
    return typeof value === "string" ? value : fallback;
  }

  function cleanList(list, mapItem) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && typeof item === "object" && !Array.isArray(item))
      .map(mapItem);
  }

  function sanitizeImportedState(parsed) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const keys = ["studyTasks", "projectCards", "snippets", "focusLogs"];
    if (!keys.some((k) => Array.isArray(parsed[k]))) return null;

    return {
      studyTasks: cleanList(parsed.studyTasks, (t) => ({
        id: asText(t.id) || uid("st"),
        title: asText(t.title, "مهمة بدون عنوان"),
        tag: asText(t.tag, "Algorithms"),
        mins: Number.isFinite(Number(t.mins)) ? Number(t.mins) : 30,
        done: Boolean(t.done),
        due: DATE_RE.test(asText(t.due)) ? t.due : "",
        spent: Number.isFinite(Number(t.spent)) && Number(t.spent) > 0 ? Number(t.spent) : 0,
      })),
      projectCards: cleanList(parsed.projectCards, (c) => ({
        id: asText(c.id) || uid("pr"),
        title: asText(c.title, "بطاقة بدون عنوان"),
        repo: asText(c.repo),
        status: ["todo", "doing", "done"].includes(c.status) ? c.status : "todo",
      })),
      snippets: cleanList(parsed.snippets, (n) => ({
        ...n,
        id: asText(n.id) || uid("sn"),
        title: asText(n.title, "مقتطف بدون عنوان"),
        lang: asText(n.lang),
        code: asText(n.code),
      })),
      focusLogs: cleanList(parsed.focusLogs, (f) => ({
        id: asText(f.id) || uid("fc"),
        topic: asText(f.topic, "جلسة تركيز"),
        minutes: Number.isFinite(Number(f.minutes)) ? Number(f.minutes) : 25,
        at: asText(f.at),
        ...(asText(f.taskId) ? { taskId: f.taskId } : {}),
        ...(Number.isFinite(Number(f.ts)) && f.ts !== null && f.ts !== "" ? { ts: Number(f.ts) } : {}),
      })),
    };
  }

  importDataBtn?.addEventListener("click", () => importDataInput?.click());

  importDataInput?.addEventListener("change", async () => {
    const file = importDataInput.files?.[0];
    importDataInput.value = "";
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      showToast("الملف كبير جداً (الحد الأقصى 2 ميجابايت)");
      return;
    }

    let next = null;
    try {
      next = sanitizeImportedState(JSON.parse(await file.text()));
    } catch {
      next = null;
    }
    if (!next) {
      showToast("ملف غير صالح: اختر نسخة احتياطية صدّرتها من التطبيق");
      return;
    }

    const ok = await confirmAction(
      `سيتم استبدال بياناتك الحالية بمحتوى الملف (${next.studyTasks.length} مهام، ${next.projectCards.length} بطاقات، ${next.snippets.length} مقتطفات). هل تريد المتابعة؟`,
      { title: "استيراد نسخة احتياطية", okLabel: "استيراد" }
    );
    if (!ok) return;

    state = next;
    activeSnippetId = state.snippets[0]?.id || null;
    persistState();
    renderAll();
    showToast("تم استيراد النسخة الاحتياطية");
  });

  document.getElementById("resetDataBtn")?.addEventListener("click", async () => {
    const ok = await confirmAction(
      "سيتم استبدال كل بياناتك الحالية بالبيانات الافتراضية. يفضّل تصدير نسخة احتياطية أولاً.",
      { title: "استعادة البيانات الافتراضية", okLabel: "استعادة" }
    );
    if (!ok) return;
    state = createDefaultData();
    activeSnippetId = state.snippets[0]?.id || null;
    persistState();
    renderAll();
    showToast("تمت استعادة البيانات الافتراضية");
  });

  // Command Palette (Ctrl+K)
  const cmdModal = document.getElementById("cmdModal");
  const cmdOpenBtn = document.getElementById("cmdOpenBtn");
  const cmdCloseBtn = document.getElementById("cmdCloseBtn");
  const cmdSearchInput = document.getElementById("cmdSearchInput");
  const cmdResults = document.getElementById("cmdResults");

  function renderCmdResults(query = "") {
    if (!cmdResults) return;
    const q = query.trim().toLowerCase();
    const items = [];

    state.studyTasks.forEach((t) => {
      if (!q || t.title.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q)) {
        items.push({ title: t.title, type: "مذاكرة", view: "study" });
      }
    });

    state.projectCards.forEach((c) => {
      if (!q || c.title.toLowerCase().includes(q) || c.repo.toLowerCase().includes(q)) {
        items.push({ title: c.title, type: "مشروع", view: "projects" });
      }
    });

    state.snippets.forEach((s) => {
      if (!q || s.title.toLowerCase().includes(q) || s.lang.toLowerCase().includes(q)) {
        items.push({ title: s.title, type: s.lang, view: "snippets", snippet: s });
      }
    });

    cmdResults.innerHTML = "";
    items.slice(0, 8).forEach((item) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-result-btn";

      const title = document.createElement("span");
      title.textContent = item.title;
      const type = document.createElement("span");
      type.className = "cmd-result-type";
      type.textContent = item.type;

      btn.append(title, type);
      btn.addEventListener("click", () => {
        switchView(item.view);
        if (item.snippet) {
          loadSnippetIntoEditor(item.snippet);
          renderSnippets();
        }
        closeCmdModal();
      });

      li.appendChild(btn);
      cmdResults.appendChild(li);
    });
  }

  function openCmdModal() {
    if (!cmdModal) return;
    cmdModal.hidden = false;
    if (cmdSearchInput) cmdSearchInput.value = "";
    renderCmdResults("");
    cmdSearchInput?.focus();
  }

  function closeCmdModal() {
    if (!cmdModal) return;
    cmdModal.hidden = true;
  }

  cmdOpenBtn?.addEventListener("click", openCmdModal);
  cmdCloseBtn?.addEventListener("click", closeCmdModal);
  cmdSearchInput?.addEventListener("input", () => renderCmdResults(cmdSearchInput.value));
  cmdModal?.addEventListener("click", (e) => {
    if (e.target === cmdModal) closeCmdModal();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCmdModal();
    } else if (e.key === "Escape" && cmdModal && !cmdModal.hidden) {
      closeCmdModal();
    }
  });

  function renderAll() {
    renderStats();
    renderStudyTasks();
    renderKanban();
    renderSnippets();
    if (state.snippets[0]) loadSnippetIntoEditor(state.snippets[0]);
    renderFocusLogs();
    renderTimerClocks();
  }

  // Help dialog + first-visit welcome
  const helpModal = document.getElementById("helpModal");
  const helpBtn = document.getElementById("helpBtn");
  const helpCloseBtn = document.getElementById("helpCloseBtn");

  function openHelp() {
    if (helpModal) {
      helpModal.hidden = false;
      helpCloseBtn?.focus();
    }
  }

  function closeHelp() {
    if (!helpModal || helpModal.hidden) return;
    helpModal.hidden = true;
    try {
      localStorage.setItem("devstudy-welcomed", "1");
    } catch {
      /* storage unavailable */
    }
  }

  helpBtn?.addEventListener("click", openHelp);
  helpCloseBtn?.addEventListener("click", closeHelp);
  helpModal?.addEventListener("click", (e) => {
    if (e.target === helpModal) closeHelp();
  });

  try {
    if (!localStorage.getItem("devstudy-welcomed")) setTimeout(openHelp, 600);
  } catch {
    /* storage unavailable */
  }

  // Keyboard shortcuts (ignored while typing or when a dialog is open)
  const VIEW_ORDER = ["study", "projects", "snippets", "focus"];
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") {
      closeHelp();
      return;
    }
    const el = document.activeElement;
    const typing = el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
    if (typing) return;
    const dialogOpen = [cmdModal, confirmModal, editModal].some((m) => m && !m.hidden);
    if (dialogOpen) return;

    if (e.key === "?") {
      e.preventDefault();
      helpModal?.hidden ? openHelp() : closeHelp();
    } else if (helpModal && !helpModal.hidden) {
      return;
    } else if (["1", "2", "3", "4"].includes(e.key)) {
      switchView(VIEW_ORDER[Number(e.key) - 1]);
    } else if (e.key.toLowerCase() === "t") {
      document.getElementById("appThemeToggle")?.click();
    }
  });

  // Offline support (PWA)
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  renderAll();
})();
