/* LinguaDesk – żywy panel główny (dashboard-live.js)
   Podmienia liczby i karty "na sztywno" na prawdziwe dane z Twojej aplikacji.
   Ładuj PO script.js (i po study-tools.js, srs-review.js, jeśli ich używasz). */
(() => {
  const dash = document.getElementById("dashboard");
  if (!dash) return;

  const pad = (n) => String(n).padStart(2, "0");
  const dk = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const read = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch { return f; } };
  const plural = (n, one, few, many) => {
    if (n === 1) return one;
    const t = n % 10, h = n % 100;
    return t >= 2 && t <= 4 && !(h >= 12 && h <= 14) ? few : many;
  };
  const MONTHS = ["STY", "LUT", "MAR", "KWI", "MAJ", "CZE", "LIP", "SIE", "WRZ", "PAŹ", "LIS", "GRU"];
  const CATS = {
    study: ["Nauka", "blue-dot", ""],
    university: ["Zajęcia na UW", "purple-dot", ""],
    exam: ["Sprawdzian", "", "#ef5b5b"],
    personal: ["Własne", "", "#45b995"],
    important: ["Ważne", "orange-dot", ""]
  };

  const getSets = () => (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) ? ldStudySets : read("linguadesk-study-sets-v2", []);
  const getEvents = () => (typeof ldCalEvents !== "undefined" && Array.isArray(ldCalEvents)) ? ldCalEvents : read("linguadesk-calendar-events", []);

  const style = document.createElement("style");
  style.textContent = `
    #dashboard .event[data-ld-live]{cursor:pointer}
    #dashboard .ld-dash-empty{padding:18px 4px;color:var(--muted);font-size:14px;line-height:1.5}
    #dashboard .ld-dash-empty button{margin-left:4px}
    #dashboard .ld-dash-next{margin:12px 0 0;font-size:13px;color:var(--muted)}
    #dashboard .ld-dash-next b{color:var(--text);font-weight:600}`;
  document.head.appendChild(style);

  function setCard(card, value, caption) {
    if (!card) return;
    const v = card.querySelector("strong"), c = card.querySelector(".stat-caption");
    if (v) v.textContent = value;
    if (c && caption) c.textContent = caption;
  }

  function perDayActivity(sets) {
    const perDay = {};
    const add = (d, n) => { if (d && n > 0) perDay[d] = (perDay[d] || 0) + n; };
    const reviews = read("linguadesk-review-log", {});
    Object.keys(reviews).forEach((d) => add(d, Number(reviews[d]) || 0));
    const topics = read("linguadesk-learning-activity", {});
    Object.keys(topics).forEach((d) => add(d, (topics[d] || []).length));
    sets.forEach((s) => (s.quizHistory || []).forEach((q) => { const dt = new Date(q.date); if (!isNaN(dt)) add(dk(dt), 1); }));
    (read("ld_wr_stats", { history: [] }).history || []).forEach((h) => add(h.d, 1));
    return perDay;
  }

  function streakOf(perDay) {
    const active = (d) => (perDay[dk(d)] || 0) > 0;
    const cur = new Date();
    const today = active(cur);
    if (!today) cur.setDate(cur.getDate() - 1);
    let streak = 0;
    while (active(cur)) { streak++; cur.setDate(cur.getDate() - 1); }
    return { streak, today };
  }

  function renderStats() {
    const cards = dash.querySelectorAll(".stats-grid .stat-card");
    const sets = getSets();
    const now = Date.now();
    let totalCards = 0, due = 0, quizzes = 0;
    sets.forEach((s) => {
      quizzes += (s.quizHistory || []).length;
      (s.cards || []).forEach((c) => {
        totalCards++;
        if (!c.srsNextReview || new Date(c.srsNextReview).getTime() <= now) due++;
      });
    });
    const { streak, today } = streakOf(perDayActivity(sets));

    setCard(cards[0], pad(sets.length),
      totalCards ? `${totalCards} ${plural(totalCards, "fiszka", "fiszki", "fiszek")} łącznie` : "Utwórz pierwszy zestaw");
    setCard(cards[1], pad(quizzes), quizzes ? "Wszystkie podejścia" : "Rozwiąż pierwszy quiz");
    setCard(cards[2], pad(due),
      due ? "Czas na utrwalenie" : (totalCards ? "Wszystko powtórzone" : "Dodaj fiszki w zestawach"));
    setCard(cards[3], `${streak} ${plural(streak, "dzień", "dni", "dni")}`,
      streak ? (today ? "Dzisiejsza nauka zaliczona" : "Poćwicz dziś, by utrzymać serię") : "Zacznij serię już dziś");
  }

  function topicName(level, idx) {
    const t = (typeof ldLearnTopics !== "undefined" && ldLearnTopics[level]) ? ldLearnTopics[level][idx] : null;
    return typeof t === "string" ? t : (t && (t.name || t.title || t.text)) || "";
  }

  function renderCourse() {
    if (typeof ldLearnLevels === "undefined" || typeof ldLearnGetLevelProgress !== "function") return;
    const card = dash.querySelector(".dashboard-grid .surface-card");
    if (!card) return;
    let level = ldLearnLevels[ldLearnLevels.length - 1], nextIdx = -1;
    for (const l of ldLearnLevels) {
      const done = (typeof ldLearnProgress !== "undefined" && ldLearnProgress[l]) || [];
      const idx = (ldLearnTopics[l] || []).findIndex((_, i) => !done.includes(i));
      if (idx !== -1) { level = l; nextIdx = idx; break; }
    }
    const pct = Number(ldLearnGetLevelProgress(level)) || 0;
    const info = card.querySelector(".course-info span");
    if (info) info.textContent = `Aktualny poziom: ${level}`;
    const lab = card.querySelector(".progress-label");
    if (lab) {
      const sp = lab.querySelector("span"), st = lab.querySelector("strong");
      if (sp) sp.textContent = `Postęp poziomu ${level}`;
      if (st) st.textContent = `${pct}%`;
    }
    const fill = card.querySelector(".progress-value");
    if (fill) fill.style.width = `${pct}%`;

    let next = card.querySelector(".ld-dash-next");
    if (!next) {
      next = document.createElement("p");
      next.className = "ld-dash-next";
      const btn = card.querySelector(".primary-button");
      card.insertBefore(next, btn);
    }
    next.textContent = "";
    if (nextIdx !== -1) {
      next.append("Następne zagadnienie: ");
      const b = document.createElement("b");
      b.textContent = topicName(level, nextIdx);
      next.appendChild(b);
    } else {
      next.textContent = "Wszystkie zagadnienia opanowane. Gratulacje!";
    }
  }

  function goCalendar() {
    const link = document.querySelector('.nav-link[data-page="calendar"]');
    if (link) link.click();
  }

  function renderEvents() {
    const cards = dash.querySelectorAll(".dashboard-grid .surface-card");
    const card = cards[1];
    if (!card) return;
    card.querySelectorAll(".event, .ld-dash-empty").forEach((e) => e.remove());

    const now = new Date();
    const upcoming = getEvents()
      .map((e) => ({ e, s: new Date(`${e.date}T${e.start || "00:00"}:00`), t: new Date(`${e.date}T${e.end || e.start || "23:59"}:00`) }))
      .filter((x) => !isNaN(x.s) && x.t >= now)
      .sort((a, b) => a.s - b.s)
      .slice(0, 3);

    if (!upcoming.length) {
      const empty = document.createElement("div");
      empty.className = "ld-dash-empty";
      empty.append("Nie masz nadchodzących wydarzeń.");
      const b = document.createElement("button");
      b.type = "button"; b.className = "text-button"; b.textContent = "Dodaj w kalendarzu →";
      b.addEventListener("click", goCalendar);
      empty.appendChild(b);
      card.appendChild(empty);
      return;
    }

    const todayKey = dk(now);
    const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
    upcoming.forEach(({ e, s }) => {
      const cat = CATS[e.category] || CATS.study;
      const when = e.date === todayKey ? "Dziś" : e.date === dk(tomorrow) ? "Jutro" : cat[0];
      const row = document.createElement("div");
      row.className = "event";
      row.dataset.ldLive = "1";
      row.tabIndex = 0;
      row.setAttribute("role", "button");

      const date = document.createElement("div");
      date.className = "event-date";
      const day = document.createElement("strong"); day.textContent = pad(s.getDate());
      const mon = document.createElement("span"); mon.textContent = MONTHS[s.getMonth()];
      date.append(day, mon);

      const infoWrap = document.createElement("div");
      infoWrap.className = "event-info";
      const name = document.createElement("strong"); name.textContent = e.name || "Wydarzenie";
      const sub = document.createElement("span");
      sub.textContent = `${when} · ${e.start || ""}${e.end ? "–" + e.end : ""}`;
      infoWrap.append(name, sub);

      const dot = document.createElement("span");
      dot.className = "event-dot" + (cat[1] ? " " + cat[1] : "");
      if (cat[2]) dot.style.background = cat[2];

      row.append(date, infoWrap, dot);
      row.addEventListener("click", goCalendar);
      row.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); goCalendar(); } });
      card.appendChild(row);
    });
  }

  function render() {
    try { renderStats(); renderCourse(); renderEvents(); } catch (err) { console.warn("dashboard-live:", err); }
  }

  render();
  setTimeout(render, 300);
  new MutationObserver(() => { if (dash.classList.contains("active")) render(); })
    .observe(dash, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("focus", render);
  window.addEventListener("storage", render);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
})();
