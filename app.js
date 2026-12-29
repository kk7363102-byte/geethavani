/* ============================================================================
   GEETHAVANI — Interactive Multi-Language Storybook Reader Logic
   Every storybook ends with: "Designed and Developed by Koushik Shetty"
   ============================================================================ */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "geethavani_theme",
    paper: "geethavani_paper",
    fontSize: "geethavani_font_size",
    bilingual: "geethavani_bilingual",
    favorites: "geethavani_favorites",
    progress: "geethavani_progress",
    bookmarks: "geethavani_bookmarks",
    lastRead: "geethavani_last_read",
    customStories: "geethavani_custom_stories"
  };

  const END_CREDIT_TEXT = "Designed and Developed by Koushik Shetty";

  /* ---------------- Safe Storage Helpers ---------------- */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore quota errors */
    }
  }

  /* ---------------- App State ---------------- */
  const state = {
    customStories: readJSON(STORAGE_KEYS.customStories, []),
    selectedLanguage: "all",
    selectedGenre: "all",
    searchQuery: "",
    onlyFavorites: false,
    favorites: readJSON(STORAGE_KEYS.favorites, []),
    progress: readJSON(STORAGE_KEYS.progress, {}), // { storyId: { pageIndex, completed } }
    bookmarks: readJSON(STORAGE_KEYS.bookmarks, {}), // { storyId: [pageIndex] }
    lastRead: readJSON(STORAGE_KEYS.lastRead, null),
    bilingual: readJSON(STORAGE_KEYS.bilingual, true),
    paper: localStorage.getItem(STORAGE_KEYS.paper) || "paper",
    fontSize: parseFloat(localStorage.getItem(STORAGE_KEYS.fontSize) || "1.24"),
    theme: localStorage.getItem(STORAGE_KEYS.theme) || "light",

    // Reader live state
    activeStory: null,
    activePageIndex: 0, // 0..pages.length-1 = chapters, pages.length = Dedicated END PAGE
    isSpeaking: false
  };

  /* ---------------- DOM References ---------------- */
  const el = {
    year: document.getElementById("currentYear"),
    appThemeBtn: document.getElementById("appThemeBtn"),
    searchInput: document.getElementById("searchInput"),
    favoritesToggleBtn: document.getElementById("favoritesToggleBtn"),
    favoritesCount: document.getElementById("favoritesCount"),
    addStoryBtn: document.getElementById("addStoryBtn"),
    installAppBtn: document.getElementById("installAppBtn"),
    heroInstallBtn: document.getElementById("heroInstallBtn"),
    heroStartReadingBtn: document.getElementById("heroStartReadingBtn"),
    statLanguages: document.getElementById("statLanguages"),
    statBooks: document.getElementById("statBooks"),
    continueBanner: document.getElementById("continueBanner"),
    continueCover: document.getElementById("continueCover"),
    continueTitle: document.getElementById("continueTitle"),
    continueMeta: document.getElementById("continueMeta"),
    continueProgressBar: document.getElementById("continueProgressBar"),
    continueReadBtn: document.getElementById("continueReadBtn"),
    genreSelect: document.getElementById("genreSelect"),
    languagePills: document.getElementById("languagePills"),
    resultsCountText: document.getElementById("resultsCountText"),
    clearFiltersBtn: document.getElementById("clearFiltersBtn"),
    booksGrid: document.getElementById("booksGrid"),
    emptyState: document.getElementById("emptyState"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),

    // Reader
    readerOverlay: document.getElementById("readerOverlay"),
    closeReaderBtn: document.getElementById("closeReaderBtn"),
    readerHeaderTitle: document.getElementById("readerHeaderTitle"),
    readerHeaderLang: document.getElementById("readerHeaderLang"),
    readerHeaderPage: document.getElementById("readerHeaderPage"),
    tocBtn: document.getElementById("tocBtn"),
    tocDrawer: document.getElementById("tocDrawer"),
    closeTocBtn: document.getElementById("closeTocBtn"),
    tocCover: document.getElementById("tocCover"),
    tocTitle: document.getElementById("tocTitle"),
    tocSub: document.getElementById("tocSub"),
    tocList: document.getElementById("tocList"),
    bilingualBtn: document.getElementById("bilingualBtn"),
    audioBtn: document.getElementById("audioBtn"),
    audioBtnLabel: document.getElementById("audioBtnLabel"),
    fontDecBtn: document.getElementById("fontDecBtn"),
    fontIncBtn: document.getElementById("fontIncBtn"),
    bookmarkPageBtn: document.getElementById("bookmarkPageBtn"),
    readerProgressFill: document.getElementById("readerProgressFill"),
    readerStage: document.getElementById("readerStage"),
    bookSheet: document.getElementById("bookSheet"),
    prevPageBtn: document.getElementById("prevPageBtn"),
    nextPageBtn: document.getElementById("nextPageBtn"),
    nextBtnLabel: document.getElementById("nextBtnLabel"),
    pageDots: document.getElementById("pageDots"),
    pageCounterLabel: document.getElementById("pageCounterLabel"),

    // Add Story Modal
    addStoryModal: document.getElementById("addStoryModal"),
    closeAddModalBtn: document.getElementById("closeAddModalBtn"),
    cancelAddModalBtn: document.getElementById("cancelAddModalBtn"),
    addStoryForm: document.getElementById("addStoryForm"),
    newStoryTitle: document.getElementById("newStoryTitle"),
    newStoryEnglishTitle: document.getElementById("newStoryEnglishTitle"),
    newStoryLang: document.getElementById("newStoryLang"),
    newStoryGenre: document.getElementById("newStoryGenre"),
    newStoryAuthor: document.getElementById("newStoryAuthor"),
    newStoryContent: document.getElementById("newStoryContent"),
    newStoryMoral: document.getElementById("newStoryMoral"),

    installModal: document.getElementById("installModal"),
    closeInstallModalBtn: document.getElementById("closeInstallModalBtn"),
    nativeInstallRow: document.getElementById("nativeInstallRow"),
    triggerNativeInstallBtn: document.getElementById("triggerNativeInstallBtn"),
    offlineStatusText: document.getElementById("offlineStatusText"),

    toast: document.getElementById("toast")
  };

  /* ---------------- Helpers ---------------- */
  function allStories() {
    return [...(window.GEETHAVANI_STORIES || []), ...state.customStories];
  }

  function escapeHTML(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2500);
  }

  function getProgressInfo(story) {
    const entry = state.progress[story.id];
    const total = story.pages.length;
    if (!entry) return { percent: 0, completed: false, pageIndex: 0 };
    if (entry.completed) return { percent: 100, completed: true, pageIndex: total };
    const pct = Math.min(99, Math.round(((entry.pageIndex + 1) / total) * 100));
    return { percent: pct, completed: false, pageIndex: entry.pageIndex };
  }

  function getFilteredStories() {
    const q = state.searchQuery.trim().toLowerCase();
    return allStories().filter((story) => {
      if (state.selectedLanguage !== "all" && story.languageCode !== state.selectedLanguage) {
        return false;
      }
      if (state.selectedGenre !== "all" && story.genre !== state.selectedGenre) {
        return false;
      }
      if (state.onlyFavorites && !state.favorites.includes(story.id)) {
        return false;
      }
      if (q) {
        const hay = [
          story.title,
          story.englishTitle,
          story.languageName,
          story.languageNative,
          story.genre,
          story.author,
          story.synopsis
        ].join(" ").toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }

  /* ---------------- Theme ---------------- */
  function applyAppTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  function applyPaperTheme(paper) {
    state.paper = paper;
    el.readerOverlay.setAttribute("data-paper", paper);
    localStorage.setItem(STORAGE_KEYS.paper, paper);
    document.querySelectorAll(".paper-dot").forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.paper === paper);
    });
  }

  function applyReaderFontSize(size) {
    const clamped = Math.max(0.95, Math.min(1.75, Math.round(size * 100) / 100));
    state.fontSize = clamped;
    el.readerOverlay.style.setProperty("--r-font-size", `${clamped}rem`);
    localStorage.setItem(STORAGE_KEYS.fontSize, String(clamped));
  }

  /* ---------------- Library Rendering ---------------- */
  function updateStatsAndHeader() {
    const stories = allStories();
    const uniqueLangs = new Set(stories.map((s) => s.languageCode));
    el.statLanguages.textContent = String(uniqueLangs.size);
    el.statBooks.textContent = String(stories.length);
    el.favoritesCount.textContent = String(state.favorites.length);
    el.favoritesToggleBtn.classList.toggle("active", state.onlyFavorites);
    el.favoritesToggleBtn.setAttribute("aria-pressed", String(state.onlyFavorites));
  }

  function renderGenres() {
    const genres = Array.from(new Set(allStories().map((s) => s.genre))).sort();
    const prev = state.selectedGenre;
    el.genreSelect.innerHTML = `<option value="all">All Genres</option>` +
      genres.map((g) => `<option value="${escapeHTML(g)}">${escapeHTML(g)}</option>`).join("");
    el.genreSelect.value = genres.includes(prev) ? prev : "all";
  }

  function renderLanguagePills() {
    const stories = allStories();
    const languages = window.GEETHAVANI_LANGUAGES || [];
    el.languagePills.innerHTML = languages.map((lang) => {
      const count = lang.code === "all"
        ? stories.length
        : stories.filter((s) => s.languageCode === lang.code).length;
      if (count === 0 && lang.code !== "all") return "";
      const active = state.selectedLanguage === lang.code ? "active" : "";
      const labelHtml = lang.code === "all"
        ? `<span class="pill-native">All Languages</span>`
        : `<span class="pill-native ${escapeHTML(lang.fontClass || "")}">${escapeHTML(lang.native)}</span>${lang.native !== lang.name ? ` <span>${escapeHTML(lang.name)}</span>` : ""}`;
      return `
        <button class="lang-pill ${active}" role="tab" aria-selected="${active ? "true" : "false"}" data-lang="${escapeHTML(lang.code)}">
          ${labelHtml}
          <span class="pill-count">${count}</span>
        </button>
      `;
    }).join("");

    el.languagePills.querySelectorAll(".lang-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedLanguage = btn.dataset.lang;
        renderLanguagePills();
        renderBooks();
      });
    });
  }

  function renderContinueBanner() {
    if (!state.lastRead) {
      el.continueBanner.classList.add("hidden");
      return;
    }
    const story = allStories().find((s) => s.id === state.lastRead);
    if (!story) {
      el.continueBanner.classList.add("hidden");
      return;
    }
    const info = getProgressInfo(story);
    el.continueBanner.classList.remove("hidden");
    if (story.coverImage) {
      el.continueCover.src = story.coverImage;
      el.continueCover.style.display = "block";
    } else {
      el.continueCover.src = "assets/logo.jpg";
    }
    el.continueTitle.textContent = story.englishTitle && story.englishTitle !== story.title
      ? `${story.title} — ${story.englishTitle}`
      : story.title;
    el.continueMeta.textContent = info.completed
      ? `${story.languageNative} · Completed ✓ · Read again anytime`
      : `${story.languageNative} · Chapter ${Math.min(info.pageIndex + 1, story.pages.length)} of ${story.pages.length} (${info.percent}%)`;
    el.continueProgressBar.style.width = `${info.percent}%`;
    el.continueReadBtn.textContent = info.completed ? "Read Again" : "Resume";
  }

  function renderBooks() {
    const filtered = getFilteredStories();
    const hasActiveFilter =
      state.selectedLanguage !== "all" ||
      state.selectedGenre !== "all" ||
      state.onlyFavorites ||
      state.searchQuery.trim() !== "";

    el.clearFiltersBtn.classList.toggle("hidden", !hasActiveFilter);
    el.resultsCountText.textContent =
      `Showing ${filtered.length} ${filtered.length === 1 ? "storybook" : "storybooks"}` +
      (state.onlyFavorites ? " in Favorites" : "");

    if (filtered.length === 0) {
      el.booksGrid.innerHTML = "";
      el.emptyState.classList.remove("hidden");
      return;
    }

    el.emptyState.classList.add("hidden");
    el.booksGrid.innerHTML = filtered.map((story) => {
      const isFav = state.favorites.includes(story.id);
      const info = getProgressInfo(story);
      const coverHtml = story.coverImage
        ? `<img src="${escapeHTML(story.coverImage)}" alt="${escapeHTML(story.englishTitle || story.title)}" class="book-cover-img" loading="lazy" />`
        : `<div class="custom-cover-art ${escapeHTML(story.fontClass || "")}">
             <img src="assets/logo.jpg" alt="GEETHAVANI" />
             <h4>${escapeHTML(story.title)}</h4>
           </div>`;

      const progressHtml = info.percent > 0
        ? `<div class="cover-progress-ribbon">
             <span>${info.completed ? "Completed ✓" : `${info.percent}% read`}</span>
             <div class="mini-track"><div class="mini-fill" style="width:${info.percent}%"></div></div>
           </div>`
        : "";

      const subtitleHtml = story.englishTitle && story.englishTitle !== story.title
        ? `<div class="book-english-title">${escapeHTML(story.englishTitle)}</div>`
        : `<div class="book-english-title">${escapeHTML(story.genre)} · ${escapeHTML(story.pages.length)} chapters</div>`;

      return `
        <article class="book-card" data-story-id="${escapeHTML(story.id)}" tabindex="0" role="button" aria-label="Open ${escapeHTML(story.englishTitle || story.title)}">
          <div class="book-cover-wrap">
            ${coverHtml}
            <div class="cover-top-badges">
              <span class="lang-badge ${escapeHTML(story.fontClass || "")}">${escapeHTML(story.languageNative)}</span>
              <button class="fav-card-btn ${isFav ? "is-fav" : ""}" data-fav-id="${escapeHTML(story.id)}" title="${isFav ? "Remove from Favorites" : "Save to Favorites"}" aria-label="Favorite">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 20.4s-7.2-4.6-9.4-8.8C.9 8.3 2.8 4.8 6.4 4.8c2 0 3.7 1.1 4.6 2.7h2c.9-1.6 2.6-2.7 4.6-2.7 3.6 0 5.5 3.5 3.8 6.8-2.2 4.2-9.4 8.8-9.4 8.8z"/>
                </svg>
              </button>
            </div>
            ${progressHtml}
          </div>

          <div class="book-body">
            <div class="book-meta-row">
              <span>${escapeHTML(story.genre)}</span>
              <span>${escapeHTML(story.readingTime || "5 min read")}</span>
            </div>
            <h3 class="book-title ${escapeHTML(story.fontClass || "")}">${escapeHTML(story.title)}</h3>
            ${subtitleHtml}
            <p class="book-synopsis ${escapeHTML(story.fontClass || "")}">${escapeHTML(story.synopsis)}</p>
            <div class="book-card-footer">
              <span class="book-author">${escapeHTML(story.author)}</span>
              <button class="read-cta" type="button">
                ${info.completed ? "Read Again" : info.percent > 0 ? "Continue" : "Read Book"}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    // Bind card interactions
    el.booksGrid.querySelectorAll(".book-card").forEach((card) => {
      const id = card.dataset.storyId;
      card.addEventListener("click", (e) => {
        if (e.target.closest(".fav-card-btn")) return;
        openStory(id);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openStory(id);
        }
      });
    });

    el.booksGrid.querySelectorAll(".fav-card-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(btn.dataset.favId);
      });
    });
  }

  function toggleFavorite(storyId) {
    const idx = state.favorites.indexOf(storyId);
    if (idx === -1) {
      state.favorites.push(storyId);
      showToast("Saved to your Favorites shelf");
    } else {
      state.favorites.splice(idx, 1);
      showToast("Removed from Favorites");
    }
    writeJSON(STORAGE_KEYS.favorites, state.favorites);
    updateStatsAndHeader();
    renderBooks();
  }

  /* ---------------- Audio Narration (Web Speech API) ---------------- */
  function stopSpeech() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    state.isSpeaking = false;
    el.audioBtn.classList.remove("playing", "active");
    el.audioBtnLabel.textContent = "Listen";
  }

  function toggleSpeech() {
    if (!("speechSynthesis" in window)) {
      showToast("Voice narration is not supported in this browser.");
      return;
    }
    if (state.isSpeaking) {
      stopSpeech();
      return;
    }
    const story = state.activeStory;
    if (!story) return;

    let textToRead = "";
    let langCode = story.speechLang || "en-US";
    if (state.activePageIndex >= story.pages.length) {
      textToRead = `${story.endWord}. ${story.moralEnglish || story.moral}. ${END_CREDIT_TEXT}.`;
      langCode = "en-US";
    } else {
      const page = story.pages[state.activePageIndex];
      textToRead = `${page.chapterTitle}. ${page.paragraphs.join(" ")}`;
    }

    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = langCode;
    utterance.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(langCode.split("-")[0].toLowerCase()));
    if (match) utterance.voice = match;

    utterance.onend = () => stopSpeech();
    utterance.onerror = () => stopSpeech();

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    state.isSpeaking = true;
    el.audioBtn.classList.add("playing", "active");
    el.audioBtnLabel.textContent = "Stop";
  }

  /* ---------------- Reader Engine ---------------- */
  function openStory(storyId, startIndex = null) {
    const story = allStories().find((s) => s.id === storyId);
    if (!story) return;

    stopSpeech();
    state.activeStory = story;
    const saved = state.progress[story.id];
    if (startIndex !== null) {
      state.activePageIndex = startIndex;
    } else if (saved && !saved.completed && saved.pageIndex < story.pages.length) {
      state.activePageIndex = saved.pageIndex;
    } else {
      state.activePageIndex = 0;
    }

    state.lastRead = story.id;
    writeJSON(STORAGE_KEYS.lastRead, story.id);

    // Populate TOC header
    el.tocCover.src = story.coverImage || "assets/logo.jpg";
    el.tocTitle.textContent = story.title;
    el.tocSub.textContent = `${story.languageNative} · ${story.englishTitle || story.genre}`;
    el.tocDrawer.classList.add("hidden");

    applyPaperTheme(state.paper);
    applyReaderFontSize(state.fontSize);

    el.readerOverlay.classList.remove("hidden");
    document.body.classList.add("reader-open");

    renderReaderPage();
    renderContinueBanner();
    renderBooks();
  }

  function closeReader() {
    stopSpeech();
    el.readerOverlay.classList.add("hidden");
    el.tocDrawer.classList.add("hidden");
    document.body.classList.remove("reader-open");
    state.activeStory = null;
    renderContinueBanner();
    renderBooks();
  }

  function saveCurrentProgress() {
    const story = state.activeStory;
    if (!story) return;
    const isEnd = state.activePageIndex >= story.pages.length;
    state.progress[story.id] = {
      pageIndex: Math.min(state.activePageIndex, story.pages.length),
      completed: isEnd || Boolean(state.progress[story.id]?.completed)
    };
    writeJSON(STORAGE_KEYS.progress, state.progress);
  }

  function renderTOC() {
    const story = state.activeStory;
    if (!story) return;
    const items = story.pages.map((p, idx) => `
      <button class="toc-item ${state.activePageIndex === idx ? "active" : ""}" data-jump="${idx}">
        <span class="toc-item-num">Chapter ${idx + 1}</span>
        <span class="toc-item-title ${escapeHTML(story.fontClass || "")}">${escapeHTML(p.chapterTitle)}</span>
      </button>
    `).join("");

    const endItem = `
      <button class="toc-item ${state.activePageIndex === story.pages.length ? "active" : ""}" data-jump="${story.pages.length}">
        <span class="toc-item-num">Final Page</span>
        <span class="toc-item-title">${escapeHTML(story.endWord || "The End")} &amp; Attribution</span>
      </button>
    `;

    el.tocList.innerHTML = items + endItem;
    el.tocList.querySelectorAll(".toc-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopSpeech();
        state.activePageIndex = parseInt(btn.dataset.jump, 10);
        el.tocDrawer.classList.add("hidden");
        renderReaderPage();
      });
    });
  }

  function renderReaderPage() {
    const story = state.activeStory;
    if (!story) return;

    const totalChapters = story.pages.length;
    const isEndPage = state.activePageIndex >= totalChapters;
    const hasTranslations = story.pages.some((p) => Array.isArray(p.translations) && p.translations.length > 0);

    // Update header
    el.readerHeaderTitle.textContent = story.title;
    el.readerHeaderLang.textContent = story.languageNative;
    el.readerHeaderPage.textContent = isEndPage
      ? `${story.endWord || "The End"}`
      : `Chapter ${state.activePageIndex + 1} of ${totalChapters}`;

    // Bilingual toggle visibility & state
    el.bilingualBtn.style.display = hasTranslations ? "inline-flex" : "none";
    el.bilingualBtn.classList.toggle("active", state.bilingual && hasTranslations);
    el.bilingualBtn.setAttribute("aria-pressed", String(state.bilingual));

    // Bookmark button state
    const bmList = state.bookmarks[story.id] || [];
    const isBm = bmList.includes(state.activePageIndex);
    el.bookmarkPageBtn.classList.toggle("bookmarked", isBm);
    el.bookmarkPageBtn.setAttribute("aria-pressed", String(isBm));

    // Progress hairline
    const pct = Math.round(((state.activePageIndex + 1) / (totalChapters + 1)) * 100);
    el.readerProgressFill.style.width = `${pct}%`;

    // Re-trigger gentle page animation
    el.bookSheet.style.animation = "none";
    void el.bookSheet.offsetWidth;
    el.bookSheet.style.animation = "";

    el.bookSheet.className = "book-sheet";
    if (story.fontClass === "font-latin") el.bookSheet.classList.add("is-latin");

    if (isEndPage) {
      el.bookSheet.classList.add("is-end-page");
      const all = allStories();
      const currentIdx = all.findIndex((s) => s.id === story.id);
      const nextStory = all[(currentIdx + 1) % all.length];

      const moralNative = story.moral
        ? `<p class="end-moral-text ${escapeHTML(story.fontClass || "")}">“${escapeHTML(story.moral)}”</p>`
        : "";
      const moralEn = story.moralEnglish && story.moralEnglish !== story.moral
        ? `<p class="end-moral-en">“${escapeHTML(story.moralEnglish)}”</p>`
        : "";

      el.bookSheet.innerHTML = `
        <div class="end-emblem-wrap">
          <img src="assets/logo.jpg" alt="GEETHAVANI Logo" />
        </div>

        <h2 class="end-localized-word ${escapeHTML(story.fontClass || "")}">${escapeHTML(story.endWord || "The End")}</h2>
        ${story.endWord && story.endWord !== "The End" ? `<div class="end-english-word">The End</div>` : ""}

        <div class="ornamental-rule"><span>✦</span></div>

        <h3 class="end-book-title ${escapeHTML(story.fontClass || "")}">${escapeHTML(story.title)}</h3>
        <div class="end-book-lang">${escapeHTML(story.languageNative)}${story.englishTitle && story.englishTitle !== story.title ? ` · ${escapeHTML(story.englishTitle)}` : ""}</div>

        ${(moralNative || moralEn) ? `
          <div class="end-moral-box">
            <span class="end-moral-label">Story Reflection</span>
            ${moralNative}
            ${moralEn}
          </div>
        ` : ""}

        <div class="koushik-credit-plaque" role="contentinfo" aria-label="Creator Attribution">
          <div class="koushik-credit-eyebrow">
            <span>✦</span>
            <span>GEETHAVANI</span>
            <span>✦</span>
          </div>
          <p class="koushik-credit-text">${END_CREDIT_TEXT}</p>
          <div class="koushik-credit-brand">Thank you for reading this storybook</div>
        </div>

        <div class="end-actions">
          <button class="end-btn-secondary" id="endReadAgainBtn">↺ Read Again</button>
          ${nextStory && nextStory.id !== story.id ? `<button class="hero-btn-gold" id="endNextStoryBtn">Next: ${escapeHTML(nextStory.languageNative)} Story →</button>` : ""}
          <button class="end-btn-secondary" id="endLibraryBtn">Back to Library</button>
        </div>
      `;

      document.getElementById("endReadAgainBtn")?.addEventListener("click", () => {
        stopSpeech();
        state.activePageIndex = 0;
        renderReaderPage();
      });
      document.getElementById("endNextStoryBtn")?.addEventListener("click", () => {
        openStory(nextStory.id, 0);
      });
      document.getElementById("endLibraryBtn")?.addEventListener("click", closeReader);
    } else {
      const page = story.pages[state.activePageIndex];
      const paragraphsHtml = page.paragraphs.map((para, i) => {
        const trans = page.translations && page.translations[i];
        const showTrans = state.bilingual && trans;
        return `
          <div class="story-paragraph-block">
            <p class="story-para ${escapeHTML(story.fontClass || "")}">${escapeHTML(para)}</p>
            ${showTrans ? `<p class="story-translation"><span class="trans-tag">English Translation</span>${escapeHTML(trans)}</p>` : ""}
          </div>
        `;
      }).join("");

      const englishChapterLine = page.englishChapterTitle && page.englishChapterTitle !== page.chapterTitle && state.bilingual
        ? `<p class="chapter-title-en">${escapeHTML(page.englishChapterTitle)}</p>`
        : "";

      el.bookSheet.innerHTML = `
        <header class="page-header-ornament">
          <div class="chapter-label">
            <span>Chapter ${state.activePageIndex + 1} of ${totalChapters}</span>
          </div>
          <h2 class="chapter-title ${escapeHTML(story.fontClass || "")}">${escapeHTML(page.chapterTitle)}</h2>
          ${englishChapterLine}
          <div class="ornamental-rule"><span>✦</span></div>
        </header>

        <div class="page-body">
          ${paragraphsHtml}
        </div>

        <footer class="page-footer-folio">
          <span>GEETHAVANI · ${escapeHTML(story.languageNative)}</span>
          <span>Page ${state.activePageIndex + 1} / ${totalChapters}</span>
        </footer>
      `;
    }

    // Bottom navigation state
    el.prevPageBtn.disabled = state.activePageIndex === 0;
    el.nextPageBtn.disabled = isEndPage;
    if (isEndPage) {
      el.nextBtnLabel.textContent = "Finished";
    } else if (state.activePageIndex === totalChapters - 1) {
      el.nextBtnLabel.textContent = "Finish Book";
    } else {
      el.nextBtnLabel.textContent = "Next Page";
    }

    el.pageCounterLabel.textContent = isEndPage
      ? `${story.endWord || "The End"} · Credits`
      : `Chapter ${state.activePageIndex + 1} of ${totalChapters}`;

    // Page indicator dots (+ final End Page dot)
    const dotsHtml = [];
    for (let i = 0; i < totalChapters; i++) {
      dotsHtml.push(
        `<button class="page-dot ${state.activePageIndex === i ? "active" : ""}" data-dot="${i}" title="Chapter ${i + 1}" aria-label="Chapter ${i + 1}"></button>`
      );
    }
    dotsHtml.push(
      `<button class="page-dot is-end-dot ${isEndPage ? "active" : ""}" data-dot="${totalChapters}" title="End Page" aria-label="End Page"></button>`
    );
    el.pageDots.innerHTML = dotsHtml.join("");
    el.pageDots.querySelectorAll(".page-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        stopSpeech();
        state.activePageIndex = parseInt(dot.dataset.dot, 10);
        renderReaderPage();
      });
    });

    el.readerStage.scrollTop = 0;
    saveCurrentProgress();
    renderTOC();
  }

  function goPrevPage() {
    if (!state.activeStory || state.activePageIndex <= 0) return;
    stopSpeech();
    state.activePageIndex--;
    renderReaderPage();
  }

  function goNextPage() {
    if (!state.activeStory || state.activePageIndex >= state.activeStory.pages.length) return;
    stopSpeech();
    state.activePageIndex++;
    renderReaderPage();
  }

  function toggleBookmark() {
    const story = state.activeStory;
    if (!story) return;
    const list = state.bookmarks[story.id] || [];
    const idx = list.indexOf(state.activePageIndex);
    if (idx === -1) {
      list.push(state.activePageIndex);
      showToast("Page bookmarked");
    } else {
      list.splice(idx, 1);
      showToast("Bookmark removed");
    }
    state.bookmarks[story.id] = list;
    writeJSON(STORAGE_KEYS.bookmarks, state.bookmarks);
    renderReaderPage();
  }

  /* ---------------- Add Custom Story ---------------- */
  function openAddModal() {
    el.addStoryModal.classList.remove("hidden");
    el.newStoryTitle.focus();
  }

  function closeAddModal() {
    el.addStoryModal.classList.add("hidden");
    el.addStoryForm.reset();
  }

  function handleAddStorySubmit(e) {
    e.preventDefault();
    const title = el.newStoryTitle.value.trim();
    const englishTitle = el.newStoryEnglishTitle.value.trim() || title;
    const langCode = el.newStoryLang.value;
    const genre = el.newStoryGenre.value.trim() || "Original";
    const author = el.newStoryAuthor.value.trim() || "Reader Contribution";
    const rawContent = el.newStoryContent.value.trim();
    const moral = el.newStoryMoral.value.trim() || "Every story carries a gentle light worth sharing.";

    if (!title || !rawContent) return;

    const langObj = (window.GEETHAVANI_LANGUAGES || []).find((l) => l.code === langCode) || {
      name: "English",
      native: "English",
      fontClass: "font-latin"
    };

    const pageChunks = rawContent
      .split(/\n\s*---\s*\n/)
      .map((chunk) => chunk.trim())
      .filter(Boolean);

    const pages = pageChunks.map((chunk, i) => ({
      chapterTitle: pageChunks.length === 1 ? title : `Part ${i + 1}`,
      englishChapterTitle: "",
      paragraphs: chunk.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      translations: []
    }));

    const endWords = {
      en: "The End",
      kn: "ಮುಕ್ತಾಯ",
      hi: "समाप्त",
      te: "సమాప్తం",
      ta: "முற்றும்",
      ml: "സമാപ്തം",
      tcy: "ಮುಗಿಂಡ್",
      es: "Fin",
      fr: "Fin"
    };

    const newStory = {
      id: `custom-${Date.now()}`,
      languageCode: langCode,
      speechLang: langCode === "tcy" ? "kn-IN" : langCode,
      languageName: langObj.name,
      languageNative: langObj.native,
      fontClass: langObj.fontClass || "font-latin",
      title,
      englishTitle,
      author,
      genre,
      readingTime: `${Math.max(2, pages.length)} min read`,
      ageGroup: "All Ages",
      coverImage: "",
      synopsis: pages[0].paragraphs[0] || "A custom storybook added to GEETHAVANI.",
      endWord: endWords[langCode] || "The End",
      endWordEnglish: "The End",
      moral,
      moralEnglish: moral,
      pages
    };

    state.customStories.unshift(newStory);
    writeJSON(STORAGE_KEYS.customStories, state.customStories);

    closeAddModal();
    updateStatsAndHeader();
    renderGenres();
    renderLanguagePills();
    renderBooks();
    showToast(`Added "${title}" to GEETHAVANI!`);
    openStory(newStory.id, 0);
  }

  /* ---------------- Event Binding ---------------- */
  function bindEvents() {
    el.appThemeBtn.addEventListener("click", () => {
      applyAppTheme(state.theme === "light" ? "dark" : "light");
    });

    el.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderBooks();
    });

    el.genreSelect.addEventListener("change", (e) => {
      state.selectedGenre = e.target.value;
      renderBooks();
    });

    el.favoritesToggleBtn.addEventListener("click", () => {
      state.onlyFavorites = !state.onlyFavorites;
      updateStatsAndHeader();
      renderBooks();
      document.getElementById("librarySection").scrollIntoView({ behavior: "smooth" });
    });

    function resetAllFilters() {
      state.selectedLanguage = "all";
      state.selectedGenre = "all";
      state.searchQuery = "";
      state.onlyFavorites = false;
      el.searchInput.value = "";
      el.genreSelect.value = "all";
      updateStatsAndHeader();
      renderLanguagePills();
      renderBooks();
    }

    el.clearFiltersBtn.addEventListener("click", resetAllFilters);
    el.emptyResetBtn.addEventListener("click", resetAllFilters);

    el.heroStartReadingBtn.addEventListener("click", () => {
      const target = state.lastRead || allStories()[0]?.id;
      if (target) openStory(target);
    });

    el.continueReadBtn.addEventListener("click", () => {
      if (state.lastRead) openStory(state.lastRead);
    });

    // Reader controls
    el.closeReaderBtn.addEventListener("click", closeReader);
    el.prevPageBtn.addEventListener("click", goPrevPage);
    el.nextPageBtn.addEventListener("click", goNextPage);
    el.tocBtn.addEventListener("click", () => el.tocDrawer.classList.toggle("hidden"));
    el.closeTocBtn.addEventListener("click", () => el.tocDrawer.classList.add("hidden"));

    el.bilingualBtn.addEventListener("click", () => {
      state.bilingual = !state.bilingual;
      writeJSON(STORAGE_KEYS.bilingual, state.bilingual);
      renderReaderPage();
    });

    el.audioBtn.addEventListener("click", toggleSpeech);
    el.fontDecBtn.addEventListener("click", () => applyReaderFontSize(state.fontSize - 0.1));
    el.fontIncBtn.addEventListener("click", () => applyReaderFontSize(state.fontSize + 0.1));
    el.bookmarkPageBtn.addEventListener("click", toggleBookmark);

    document.querySelectorAll(".paper-dot").forEach((dot) => {
      dot.addEventListener("click", () => applyPaperTheme(dot.dataset.paper));
    });

    // Add Story Modal
    el.addStoryBtn.addEventListener("click", openAddModal);
    el.closeAddModalBtn.addEventListener("click", closeAddModal);
    el.cancelAddModalBtn.addEventListener("click", closeAddModal);
    el.addStoryModal.addEventListener("click", (e) => {
      if (e.target === el.addStoryModal) closeAddModal();
    });
    el.addStoryForm.addEventListener("submit", handleAddStorySubmit);

    // Install App Modal & PWA Prompt
    function openInstallModal() {
      el.installModal.classList.remove("hidden");
    }
    function closeInstallModal() {
      el.installModal.classList.add("hidden");
    }
    el.installAppBtn?.addEventListener("click", openInstallModal);
    el.heroInstallBtn?.addEventListener("click", openInstallModal);
    el.closeInstallModalBtn?.addEventListener("click", closeInstallModal);
    el.installModal?.addEventListener("click", (e) => {
      if (e.target === el.installModal) closeInstallModal();
    });

    let deferredPrompt = null;
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      el.nativeInstallRow?.classList.remove("hidden");
    });

    el.triggerNativeInstallBtn?.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const result = await deferredPrompt.userChoice;
      if (result.outcome === "accepted") {
        showToast("GEETHAVANI app installed!");
        closeInstallModal();
      }
      deferredPrompt = null;
      el.nativeInstallRow?.classList.add("hidden");
    });

    window.addEventListener("appinstalled", () => {
      el.nativeInstallRow?.classList.add("hidden");
      if (el.offlineStatusText) el.offlineStatusText.textContent = "✓ GEETHAVANI is installed on this device";
      showToast("GEETHAVANI installed successfully!");
    });

    // Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
      if (!state.activeStory) {
        if (e.key === "Escape" && !el.addStoryModal.classList.contains("hidden")) {
          closeAddModal();
        }
        return;
      }
      if (e.key === "Escape") closeReader();
      else if (e.key === "ArrowRight") goNextPage();
      else if (e.key === "ArrowLeft") goPrevPage();
      else if (e.key.toLowerCase() === "b") {
        state.bilingual = !state.bilingual;
        writeJSON(STORAGE_KEYS.bilingual, state.bilingual);
        renderReaderPage();
      }
    });

    // Touch Swipe for page turn on mobile/tablet
    let touchStartX = 0;
    let touchStartY = 0;
    el.readerStage.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });
    el.readerStage.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      const dy = e.changedTouches[0].screenY - touchStartY;
      if (Math.abs(dx) > 65 && Math.abs(dy) < 60) {
        if (dx < 0) goNextPage();
        else goPrevPage();
      }
    }, { passive: true });
  }

  /* ---------------- PWA Service Worker ---------------- */
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      if (el.offlineStatusText) el.offlineStatusText.textContent = "Offline caching is not supported by this browser.";
      return;
    }
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
      if (el.offlineStatusText) el.offlineStatusText.textContent = "Run Launch-GEETHAVANI.vbs to enable offline app mode.";
      return;
    }
    navigator.serviceWorker.register("./sw.js").then(() => {
      if (el.offlineStatusText) {
        el.offlineStatusText.textContent = "✓ Offline Ready — All 18 storybooks & covers are cached for offline reading.";
      }
    }).catch(() => {
      if (el.offlineStatusText) {
        el.offlineStatusText.textContent = "Serve over localhost or HTTPS to enable offline mode.";
      }
    });
  }

  /* ---------------- Init ---------------- */
  function init() {
    el.year.textContent = String(new Date().getFullYear());
    applyAppTheme(state.theme);
    updateStatsAndHeader();
    renderGenres();
    renderLanguagePills();
    renderContinueBanner();
    renderBooks();
    bindEvents();
    registerServiceWorker();
  }

  init();
})();
