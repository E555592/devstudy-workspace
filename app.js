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

    const filtered = state.studyTasks.filter((task) => {
      if (studyFilter === "pending") return !task.done;
      if (studyFilter === "done") return task.done;
      return true;
    });

    if (studyFilterInfo) {
      studyFilterInfo.textContent = `عرض ${filtered.length} من أصل ${state.studyTasks.length} مهمة`;
    }
    if (studyEmptyState) studyEmptyState.hidden = filtered.length > 0;

    filtered.forEach((task) => {
      const li = document.createElement("li");
      li.className = `app-task-item${task.done ? " is-done" : ""}`;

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

      const tag = document.createElement("span");
      tag.className = `task-tag ${TAG_CLASSES[task.tag] || "tag--backend"}`;
      tag.dir = "ltr";
      tag.textContent = task.tag;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-delete";
      delBtn.setAttribute("aria-label", "حذف المهمة");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        state.studyTasks = state.studyTasks.filter((t) => t.id !== task.id);
        persistState();
        renderStudyTasks();
        showToast("تم حذف المهمة");
      });

      meta.append(mins, tag, delBtn);
      li.append(label, meta);
      appStudyList.appendChild(li);
    });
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

    const title = titleEl?.value.trim();
    if (!title) return;

    state.studyTasks.unshift({
      id: uid("st"),
      title,
      tag: tagEl?.value || "Backend",
      mins: Number(minsEl?.value) || 30,
      done: false,
    });

    if (titleEl) titleEl.value = "";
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

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-delete";
      delBtn.setAttribute("aria-label", "حذف البطاقة");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        state.projectCards = state.projectCards.filter((c) => c.id !== card.id);
        persistState();
        renderKanban();
        showToast("تم حذف مهمة المشروع");
      });

      actions.appendChild(delBtn);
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

  deleteActiveSnippetBtn?.addEventListener("click", () => {
    if (!activeSnippetId) {
      loadSnippetIntoEditor(null);
      return;
    }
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
  }

  function logFocusSession(minutes) {
    const topic = focusTopicInput?.value.trim() || "جلسة مذاكرة ومشروع برمجي";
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
    });
    persistState();
    renderFocusLogs();
  }

  function stopTimer(badgeText) {
    clearInterval(timerInterval);
    timerInterval = null;
    if (appTimerStartBtn) appTimerStartBtn.textContent = "ابدأ";
    if (focusViewStartBtn) focusViewStartBtn.textContent = "بدء الجلسة";
    if (appTimerBadge && badgeText) appTimerBadge.textContent = badgeText;
  }

  function toggleTimer() {
    if (timerInterval) {
      stopTimer("متوقف");
      return;
    }

    if (appTimerBadge) appTimerBadge.textContent = "نشط";
    if (appTimerStartBtn) appTimerStartBtn.textContent = "إيقاف";
    if (focusViewStartBtn) focusViewStartBtn.textContent = "إيقاف مؤقت";

    timerInterval = setInterval(() => {
      remainingSeconds -= 1;
      renderTimerClocks();
      if (remainingSeconds <= 0) {
        logFocusSession(selectedMinutes);
        remainingSeconds = selectedMinutes * 60;
        renderTimerClocks();
        stopTimer("مكتمل ✓");
        showToast(`رائع! تم تسجيل جلسة ${selectedMinutes} دقيقة.`);
      }
    }, 1000);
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

  clearFocusLogBtn?.addEventListener("click", () => {
    state.focusLogs = [];
    persistState();
    renderFocusLogs();
    showToast("تم مسح سجل الجلسات");
  });

  function renderFocusLogs() {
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

  document.getElementById("resetDataBtn")?.addEventListener("click", () => {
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

  renderAll();
})();
