(() => {
  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const mobileNav = document.getElementById("mobileNav");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  // Theme initialization & toggle
  const savedTheme = localStorage.getItem("devstudy-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  }

  themeToggle?.addEventListener("click", () => {
    const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", nextTheme);
    localStorage.setItem("devstudy-theme", nextTheme);
  });

  // Mobile menu toggle
  mobileMenuToggle?.addEventListener("click", () => {
    const isExpanded = mobileMenuToggle.getAttribute("aria-expanded") === "true";
    mobileMenuToggle.setAttribute("aria-expanded", String(!isExpanded));
    mobileNav.hidden = isExpanded;
  });

  mobileNav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenuToggle?.setAttribute("aria-expanded", "false");
      mobileNav.hidden = true;
    });
  });

  // Interactive Workspace Tabs
  const tabButtons = document.querySelectorAll(".workspace-tab");
  const panels = document.querySelectorAll(".ws-panel");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      panels.forEach((panel) => {
        const match = panel.dataset.panel === target;
        panel.classList.toggle("is-active", match);
        panel.hidden = !match;
      });
    });
  });

  // Study Checklist Progress
  const studyTaskList = document.getElementById("studyTaskList");
  const progressBar = document.getElementById("progressBar");
  const progressPercent = document.getElementById("progressPercent");
  const progressSummary = document.getElementById("progressSummary");

  function updateStudyProgress() {
    if (!studyTaskList) return;
    const checkboxes = studyTaskList.querySelectorAll('input[type="checkbox"]');
    const total = checkboxes.length;
    const completed = Array.from(checkboxes).filter((cb) => cb.checked).length;
    const pct = total ? Math.round((completed / total) * 100) : 0;

    checkboxes.forEach((cb) => {
      cb.closest(".task-item")?.classList.toggle("is-done", cb.checked);
    });

    if (progressBar) progressBar.style.width = `${pct}%`;
    if (progressPercent) progressPercent.textContent = `${pct}%`;
    if (progressSummary) {
      progressSummary.textContent = `تم إنجاز ${completed} من ${total} مهام دراسية`;
    }
  }

  studyTaskList?.addEventListener("change", updateStudyProgress);
  updateStudyProgress();

  // Mini Pomodoro Focus Timer
  const FOCUS_SECONDS = 25 * 60;
  let remainingSeconds = FOCUS_SECONDS;
  let timerInterval = null;

  const timerDisplay = document.getElementById("timerDisplay");
  const timerStatus = document.getElementById("timerStatus");
  const timerStartBtn = document.getElementById("timerStartBtn");
  const timerResetBtn = document.getElementById("timerResetBtn");

  function renderTimer() {
    if (!timerDisplay) return;
    const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
    const secs = String(remainingSeconds % 60).padStart(2, "0");
    timerDisplay.textContent = `${mins}:${secs}`;
  }

  function stopTimer(statusLabel) {
    clearInterval(timerInterval);
    timerInterval = null;
    if (timerStartBtn) timerStartBtn.textContent = "ابدأ الجلسة";
    if (timerStatus && statusLabel) timerStatus.textContent = statusLabel;
  }

  timerStartBtn?.addEventListener("click", () => {
    if (timerInterval) {
      stopTimer("متوقف مؤقتاً");
      return;
    }

    if (timerStatus) timerStatus.textContent = "تركيز نشط";
    timerStartBtn.textContent = "إيقاف مؤقت";

    timerInterval = setInterval(() => {
      remainingSeconds -= 1;
      renderTimer();
      if (remainingSeconds <= 0) {
        remainingSeconds = FOCUS_SECONDS;
        renderTimer();
        stopTimer("مكتمل ✓");
        showToast("أحسنت! انتهت جلسة التركيز بنجاح.");
      }
    }, 1000);
  });

  timerResetBtn?.addEventListener("click", () => {
    remainingSeconds = FOCUS_SECONDS;
    renderTimer();
    stopTimer("جاهز");
  });

  // Copy Snippet Button
  const copySnippetBtn = document.getElementById("copySnippetBtn");
  const snippetCode = document.getElementById("snippetCode");

  copySnippetBtn?.addEventListener("click", async () => {
    if (!snippetCode) return;
    try {
      await navigator.clipboard.writeText(snippetCode.textContent || "");
      showToast("تم نسخ الكود إلى الحافظة");
    } catch {
      showToast("تعذر النسخ التلقائي — يمكنك النسخ يدوياً");
    }
  });

  // Billing Cycle Toggle
  const billingBtns = document.querySelectorAll(".billing-btn");
  const priceValues = document.querySelectorAll("[data-price-monthly]");

  billingBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cycle = btn.dataset.billing;
      billingBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      priceValues.forEach((el) => {
        el.textContent =
          cycle === "yearly" ? el.dataset.priceYearly : el.dataset.priceMonthly;
      });
    });
  });

  // FAQ Accordion
  const faqQuestions = document.querySelectorAll(".faq-question");
  faqQuestions.forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const answer = btn.nextElementSibling;
      btn.setAttribute("aria-expanded", String(!expanded));
      if (answer) answer.hidden = expanded;
    });
  });

  // Feedback form (Web3Forms)
  const feedbackForm = document.getElementById("feedbackForm");
  const feedbackStatus = document.getElementById("feedbackStatus");
  const feedbackSubmit = document.getElementById("feedbackSubmit");

  feedbackForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.getElementById("feedbackMessage")?.value.trim();
    const email = document.getElementById("feedbackEmail")?.value.trim();
    if (document.getElementById("feedbackBot")?.checked) return;
    if (!message) {
      if (feedbackStatus) feedbackStatus.textContent = "اكتب رسالتك أولاً.";
      return;
    }

    if (feedbackSubmit) feedbackSubmit.disabled = true;
    if (feedbackStatus) feedbackStatus.textContent = "جارٍ الإرسال...";
    try {
      const payload = {
        access_key: "f36aae5f-2f97-414a-881b-918d193114b2",
        subject: "ملاحظات من DevStudy Workspace",
        from_name: "DevStudy Workspace",
        message,
      };
      if (email) payload.email = email;
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.message || "send failed");
      feedbackForm.reset();
      if (feedbackStatus) feedbackStatus.textContent = "وصلتنا رسالتك، شكراً لك.";
    } catch {
      if (feedbackStatus) feedbackStatus.textContent = "تعذر الإرسال الآن، حاول مرة أخرى بعد قليل.";
    } finally {
      if (feedbackSubmit) feedbackSubmit.disabled = false;
    }
  });

  // Modal Controls
  const authModal = document.getElementById("authModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const doneModalBtn = document.getElementById("doneModalBtn");
  const authForm = document.getElementById("authForm");
  const modalSuccess = document.getElementById("modalSuccess");
  const modalEyebrow = document.getElementById("modalEyebrow");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalSubmitBtn = document.getElementById("modalSubmitBtn");
  const trackField = document.getElementById("trackField");
  const successMessage = document.getElementById("successMessage");

  function openModal(mode) {
    if (!authModal) return;
    const isLogin = mode === "login";
    if (modalEyebrow) modalEyebrow.textContent = isLogin ? "مرحباً بعودتك" : "حساب جديد";
    if (modalTitle) {
      modalTitle.textContent = isLogin ? "تسجيل الدخول إلى مساحتك" : "أنشئ مساحة DevStudy مجاناً";
    }
    if (modalDesc) {
      modalDesc.textContent = isLogin
        ? "أدخل بريدك الإلكتروني لإرسال رابط الدخول السريع."
        : "أدخل بريدك الإلكتروني واختر مسارك الأول للبدء فوراً.";
    }
    if (modalSubmitBtn) {
      modalSubmitBtn.textContent = isLogin ? "إرسال رابط الدخول" : "تأكيد وإنشاء المساحة";
    }
    if (trackField) trackField.hidden = isLogin;

    if (authForm) authForm.hidden = false;
    if (modalSuccess) modalSuccess.hidden = true;
    authModal.hidden = false;
    document.getElementById("userEmail")?.focus();
  }

  function closeModal() {
    if (!authModal) return;
    authModal.hidden = true;
  }

  document.querySelectorAll("[data-open-modal]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      mobileNav && (mobileNav.hidden = true);
      mobileMenuToggle?.setAttribute("aria-expanded", "false");
      openModal(trigger.dataset.openModal);
    });
  });

  closeModalBtn?.addEventListener("click", closeModal);
  doneModalBtn?.addEventListener("click", closeModal);
  authModal?.addEventListener("click", (event) => {
    if (event.target === authModal) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && authModal && !authModal.hidden) {
      closeModal();
    }
  });

  const WEB3FORMS_ACCESS_KEY = "f36aae5f-2f97-414a-881b-918d193114b2";

  async function sendSignupToOwner(email, track) {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: "تسجيل جديد في DevStudy",
        from_name: "DevStudy Workspace",
        email,
        track,
      }),
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.message || "send failed");
  }

  authForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const emailInput = document.getElementById("userEmail");
    const trackSelect = document.getElementById("userTrack");
    const email = emailInput?.value.trim();
    if (!email) return;

    const selectedTrack =
      trackSelect && !trackField?.hidden
        ? trackSelect.options[trackSelect.selectedIndex]?.text
        : "";

    localStorage.setItem(
      "devstudy-profile",
      JSON.stringify({ email, track: selectedTrack || "المسار العام" })
    );

    if (successMessage) {
      successMessage.textContent = selectedTrack
        ? `تم حفظ إعدادات (${email}) وتجهيز مسار "${selectedTrack}" محلياً.`
        : `تم حفظ ملفك (${email}) محلياً — يمكنك الدخول لمساحتك الآن.`;
    }

    const isSignup = Boolean(selectedTrack);
    if (isSignup) {
      try {
        await sendSignupToOwner(email, selectedTrack);
      } catch {
        showToast("تم الحفظ محلياً، لكن تعذر إرسال التسجيل الآن.");
      }
    }

    authForm.hidden = true;
    if (modalSuccess) modalSuccess.hidden = false;
  });
})();
