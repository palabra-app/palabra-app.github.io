
const navLinks = document.querySelectorAll(".nav-link[data-page]");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("page-title");

const titles = {
    dashboard: "Panel główny",
    learning: "Moja nauka",
    dailyWord: "Słówko dnia",
    sets: "Moje zestawy",
    exercises: "Ćwiczenia",
    calendar: "Kalendarz",
    notes: "Notatki i materiały",
    statistics: "Statystyki",
    settings: "Ustawienia"
};

// Przełączanie zakładek
function showPage(pageId) {
    const selectedPage = document.getElementById(pageId);

    if (!selectedPage) return;

    pages.forEach(page => page.classList.remove("active"));

    navLinks.forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageId);
    });

    selectedPage.classList.add("active");
    pageTitle.textContent = titles[pageId] || "Palabra";

    history.replaceState(null, "", "#" + pageId);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        showPage(link.dataset.page);
    });
});

// Przyciski prowadzące do innych sekcji
document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.go);
    });
});

// Odtwarzanie zakładki po odświeżeniu strony
const initialPage = window.location.hash.replace("#", "");
showPage(titles[initialPage] ? initialPage : "dashboard");

// Aktualna data
const todayElement = document.getElementById("today");

if (todayElement) {
    todayElement.textContent = new Date().toLocaleDateString("pl-PL", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// Wybór poziomu językowego
document.querySelectorAll("[data-level]").forEach(button => {
    button.addEventListener("click", () => {
        const level = button.dataset.level;
        const levelTitle = document.getElementById("level-title");

        levelTitle.textContent = `Poziom ${level} – działy`;

        const details = document.getElementById("level-details");

        details.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        document.querySelectorAll("[data-level]").forEach(item => {
            item.classList.remove("primary-button");
            item.classList.add("secondary-button");
        });

        button.classList.remove("secondary-button");
        button.classList.add("primary-button");
    });
});
// Otwieranie formularza nowego zestawu
const showSetForm = document.getElementById("show-set-form");
const setForm = document.getElementById("set-form");
const cancelSet = document.getElementById("cancel-set");
const newSetForm = document.getElementById("new-set-form");
const setsList = document.getElementById("sets-list");

showSetForm?.addEventListener("click", () => {
    setForm?.classList.toggle("hidden");

    if (setForm && !setForm.classList.contains("hidden")) {
        document.getElementById("set-name")?.focus();
    }
});

cancelSet.addEventListener("click", () => {
    setForm.classList.add("hidden");
    newSetForm.reset();
});

// Zapisywanie zestawów w przeglądarce
function getSavedSets() {
    try {
        return JSON.parse(localStorage.getItem("linguadesk-sets")) || [];
    } catch {
        return [];
    }
}

function saveSets(sets) {
    localStorage.setItem("linguadesk-sets", JSON.stringify(sets));
}

function renderSet(set) {
    const card = document.createElement("div");
    card.className = "set-card";

    const icon = document.createElement("div");
    icon.className = "set-card-icon blue";
    icon.textContent = "Aa";

    const subject = document.createElement("span");
    subject.className = "set-subject";
    subject.textContent = set.subject.toUpperCase();

    const heading = document.createElement("h3");
    heading.textContent = set.name;

    const description = document.createElement("p");
    description.textContent = "Nowy zestaw · 0 zagadnień";

    const progress = document.createElement("div");
    progress.className = "progress-track";

    const fill = document.createElement("div");
    fill.className = "progress-value blue-fill";
    fill.style.width = "0%";

    progress.appendChild(fill);

    const button = document.createElement("button");
    button.className = "secondary-button";
    button.textContent = "Otwórz zestaw →";

    card.append(icon, subject, heading, description, progress, button);

    setsList.prepend(card);
}

function loadSavedSets() {
    getSavedSets().forEach(renderSet);
}

newSetForm.addEventListener("submit", event => {
    event.preventDefault();

    const nameInput = document.getElementById("set-name");
    const subjectInput = document.getElementById("set-subject");

    const newSet = {
        name: nameInput.value.trim(),
        subject: subjectInput.value
    };

    if (!newSet.name) return;

    const savedSets = getSavedSets();
    savedSets.push(newSet);

    saveSets(savedSets);
    renderSet(newSet);

    newSetForm.reset();
    setForm.classList.add("hidden");
});

loadSavedSets();


// Kliknięcie logo Palabra – powrót do panelu głównego
const homeLogo = document.getElementById("home-logo");

homeLogo.addEventListener("click", event => {
    event.preventDefault();
    showPage("dashboard");
});

// ==================================
// PALABRA – KALENDARZ TYGODNIOWY
// ==================================

const ldCalStartHour = 6;
const ldCalEndHour = 23;
const ldCalHourHeight = 60;

const ldCalDays = document.getElementById("calendar-days");
const ldCalHours = document.getElementById("calendar-hours");
const ldCalTracks = document.getElementById("calendar-tracks");
const ldCalWeekTitle = document.getElementById("calendar-week-title");

const ldCalModal = document.getElementById("calendar-modal");
const ldCalForm = document.getElementById("calendar-event-form");

let ldCalCurrentDate = new Date();
let ldCalEditingId = null;

let ldCalEvents = [];

try {
    ldCalEvents = JSON.parse(
        localStorage.getItem("linguadesk-calendar-events")
    ) || [];
} catch (error) {
    ldCalEvents = [];
}

// Formatowanie daty do YYYY-MM-DD
function ldCalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Początek tygodnia – poniedziałek
function ldCalGetMonday(date) {
    const result = new Date(date);
    const day = result.getDay();

    result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
    result.setHours(0, 0, 0, 0);

    return result;
}

// Wyświetlanie kalendarza
let ldCalView = "week";



function ldCalRender() {
    if (!ldCalDays || !ldCalHours || !ldCalTracks) return;

    const container = document.querySelector(".calendar-container");

    if (!container) return;

    container.classList.remove(
        "calendar-week",
        "calendar-month",
        "calendar-year"
    );

    container.classList.add(`calendar-${ldCalView}`);

    document.querySelectorAll(".calendar-view-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.view === ldCalView
        );
    });

    if (ldCalView === "week") {
        ldCalRenderWeek();
    } else if (ldCalView === "month") {
        ldCalRenderMonth();
    } else {
        ldCalRenderYear();
    }

    const yearInput = document.getElementById("calendar-year-input");

    if (yearInput) {
        yearInput.value = ldCalCurrentDate.getFullYear();
    }
}


// TYGODNIOWY
function ldCalRenderWeek() {
    const monday = ldCalGetMonday(ldCalCurrentDate);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const formatter = new Intl.DateTimeFormat("pl-PL", {
        month: "long",
        year: "numeric"
    });

    ldCalWeekTitle.textContent =
        monday.getMonth() === sunday.getMonth()
            ? formatter.format(monday)
            : `${formatter.format(monday)} – ${formatter.format(sunday)}`;

    ldCalDays.innerHTML = "";
    ldCalHours.innerHTML = "";
    ldCalTracks.innerHTML = "";

    const names = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Niedz"];
    const today = ldCalDateString(new Date());

    for (let i = 0; i < 7; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);

        const heading = document.createElement("div");
        heading.className = "calendar-day-heading";

        if (ldCalDateString(date) === today) {
            heading.classList.add("is-today");
        }

        heading.innerHTML = `
            <div class="calendar-day-name">${names[i]}</div>
            <div class="calendar-day-number">${date.getDate()}</div>
        `;

        ldCalDays.appendChild(heading);
    }

    for (let hour = ldCalStartHour; hour < ldCalEndHour; hour++) {
        const element = document.createElement("div");
        element.className = "calendar-hour";
        element.textContent = String(hour).padStart(2, "0") + ":00";
        ldCalHours.appendChild(element);
    }

    for (let i = 0; i < 7; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);

        const dateString = ldCalDateString(date);
        const track = document.createElement("div");

        track.className = "calendar-day-track";
        track.dataset.date = dateString;

        ldCalEvents.filter(e => e.date === dateString).forEach(event => {
            const start = event.start.split(":").map(Number);
            const end = event.end.split(":").map(Number);

            const startMinutes = start[0] * 60 + start[1];
            const endMinutes = end[0] * 60 + end[1];

            const visibleStart = Math.max(startMinutes, ldCalStartHour * 60);
            const visibleEnd = Math.min(endMinutes, ldCalEndHour * 60);

            if (visibleEnd <= visibleStart) return;

            const card = document.createElement("div");
            card.className = `calendar-event ${event.category}`;
            card.dataset.eventId = event.id;

            card.style.top =
                `${visibleStart - ldCalStartHour * 60}px`;

            card.style.height =
                `${Math.max(visibleEnd - visibleStart, 24)}px`;

            card.innerHTML = `
                <strong>${ldCalEscape(event.name)}</strong>
                <span>${event.start} – ${event.end}</span>
            `;

            track.appendChild(card);
        });

        ldCalTracks.appendChild(track);
    }

    ldCalUpdateCurrentTime();
}

// MIESIĘCZNY
function ldCalRenderMonth() {
    const year = ldCalCurrentDate.getFullYear();
    const month = ldCalCurrentDate.getMonth();

    const monthName = new Intl.DateTimeFormat("pl-PL", {
        month: "long",
        year: "numeric"
    });

    ldCalWeekTitle.textContent = monthName.format(ldCalCurrentDate);

    ldCalHours.innerHTML = "";
    ldCalDays.innerHTML = "";
    ldCalTracks.innerHTML = "";

    const names = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Niedz"];

    names.forEach(name => {
        const heading = document.createElement("div");
        heading.className = "calendar-day-heading";
        heading.innerHTML = `<div class="calendar-day-name">${name}</div>`;
        ldCalDays.appendChild(heading);
    });

    const firstDay = new Date(year, month, 1);
    const offset = (firstDay.getDay() + 6) % 7;

    const start = new Date(year, month, 1 - offset);
    const today = ldCalDateString(new Date());

    for (let i = 0; i < 42; i++) {
        const date = new Date(start);
        date.setDate(start.getDate() + i);

        const dateString = ldCalDateString(date);

        const day = document.createElement("div");
        day.className = "calendar-month-day";
        day.dataset.date = dateString;

        if (date.getMonth() !== month) {
            day.classList.add("outside-month");
        }

        if (dateString === today) {
            day.classList.add("is-today");
        }

        const number = document.createElement("div");
        number.className = "calendar-month-day-number";
        number.textContent = date.getDate();

        day.appendChild(number);

        const events = ldCalEvents.filter(e => e.date === dateString);

        events.slice(0, 3).forEach(event => {
            const eventElement = document.createElement("div");
            eventElement.className =
                `calendar-month-event ${event.category}`;
            eventElement.dataset.eventId = event.id;

            eventElement.textContent =
                `${event.start} ${event.name}`;

            day.appendChild(eventElement);
        });

        if (events.length > 3) {
            const more = document.createElement("div");
            more.className = "calendar-month-event";
            more.textContent = `+${events.length - 3} więcej`;
            day.appendChild(more);
        }

        ldCalTracks.appendChild(day);
    }
}

// ROCZNY
function ldCalRenderYear() {
    const year = ldCalCurrentDate.getFullYear();

    ldCalWeekTitle.textContent = String(year);

    ldCalDays.innerHTML = "";
    ldCalHours.innerHTML = "";
    ldCalTracks.innerHTML = "";

    const monthNames = [
        "Styczeń", "Luty", "Marzec", "Kwiecień",
        "Maj", "Czerwiec", "Lipiec", "Sierpień",
        "Wrzesień", "Październik", "Listopad", "Grudzień"
    ];

    const weekdays = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];
    const today = ldCalDateString(new Date());

    for (let month = 0; month < 12; month++) {
        const card = document.createElement("div");
        card.className = "calendar-year-month";
        card.dataset.month = month;

        const title = document.createElement("div");
        title.className = "calendar-year-title";
        title.textContent = monthNames[month];

        card.appendChild(title);

        const daysGrid = document.createElement("div");
        daysGrid.className = "calendar-year-days";

        weekdays.forEach(name => {
            const weekday = document.createElement("div");
            weekday.className = "calendar-year-weekday";
            weekday.textContent = name;
            daysGrid.appendChild(weekday);
        });

        const first = new Date(year, month, 1);
        const offset = (first.getDay() + 6) % 7;
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < offset; i++) {
            const empty = document.createElement("div");
            daysGrid.appendChild(empty);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateString = ldCalDateString(date);

            const cell = document.createElement("div");
            cell.className = "calendar-year-date";
            cell.textContent = day;

            if (dateString === today) {
                cell.classList.add("is-today");
            }

            if (ldCalEvents.some(e => e.date === dateString)) {
                cell.classList.add("has-events");
            }

            daysGrid.appendChild(cell);
        }

        card.appendChild(daysGrid);
        ldCalTracks.appendChild(card);
    }
}

// Zabezpieczenie tekstu wpisywanego przez użytkownika
function ldCalEscape(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Aktualna godzina – czerwona linia
function ldCalUpdateCurrentTime() {
    document.querySelectorAll(".calendar-current-time")
        .forEach(line => line.remove());

    const now = new Date();
    const today = ldCalDateString(now);

    const track = [...ldCalTracks.children].find(
        element => element.dataset.date === today
    );

    if (!track) return;

    const minutes = now.getHours() * 60 + now.getMinutes();

    if (
        minutes < ldCalStartHour * 60 ||
        minutes >= ldCalEndHour * 60
    ) return;

    const top =
        (minutes - ldCalStartHour * 60) *
        (ldCalHourHeight / 60);

    const line = document.createElement("div");
    line.className = "calendar-current-time";
    line.style.top = `${top}px`;

    const label = document.createElement("span");
    label.className = "calendar-current-label";
    label.textContent = now.toLocaleTimeString("pl-PL", {
        hour: "2-digit",
        minute: "2-digit"
    });

    line.appendChild(label);
    track.appendChild(line);
}

// Zmiana tygodnia

// Przełączanie widoków
document.querySelectorAll(".calendar-view-btn").forEach(button => {
    button.addEventListener("click", () => {
        ldCalView = button.dataset.view;
        ldCalRender();
    });
});

// Poprzedni okres
document.getElementById("calendar-prev").addEventListener("click", () => {
    if (ldCalView === "week") {
        ldCalCurrentDate.setDate(ldCalCurrentDate.getDate() - 7);
    } else if (ldCalView === "month") {
        ldCalCurrentDate.setMonth(ldCalCurrentDate.getMonth() - 1);
    } else {
        ldCalCurrentDate.setFullYear(ldCalCurrentDate.getFullYear() - 1);
    }

    ldCalRender();
});

// Następny okres
document.getElementById("calendar-next").addEventListener("click", () => {
    if (ldCalView === "week") {
        ldCalCurrentDate.setDate(ldCalCurrentDate.getDate() + 7);
    } else if (ldCalView === "month") {
        ldCalCurrentDate.setMonth(ldCalCurrentDate.getMonth() + 1);
    } else {
        ldCalCurrentDate.setFullYear(ldCalCurrentDate.getFullYear() + 1);
    }

    ldCalRender();
});

// Powrót do aktualnej daty
document.getElementById("calendar-today").addEventListener("click", () => {
    ldCalCurrentDate = new Date();
    ldCalRender();
});

// Otwieranie formularza
function ldCalOpenModal(date, start = "10:00", event = null) {
    ldCalEditingId = event ? event.id : null;

    document.getElementById("calendar-modal-title").textContent =
        event ? "Edytuj wydarzenie" : "Nowe wydarzenie";

    document.getElementById("calendar-event-name").value =
        event ? event.name : "";

    document.getElementById("calendar-event-date").value =
        event ? event.date : date;

    document.getElementById("calendar-event-start").value =
        event ? event.start : start;

    document.getElementById("calendar-event-end").value =
        event ? event.end : "11:00";

    document.getElementById("calendar-event-category").value =
        event ? event.category : "study";

    document.getElementById("calendar-event-description").value =
        event ? event.description : "";

    document.getElementById("calendar-delete").hidden = !event;

    ldCalModal.hidden = false;
}

// Zamknięcie formularza
function ldCalCloseModal() {
    ldCalModal.hidden = true;
    ldCalForm.reset();
    ldCalEditingId = null;
}

document.getElementById("calendar-add").addEventListener("click", () => {
    const now = new Date();
    const roundedMinutes = Math.ceil(now.getMinutes() / 15) * 15;

    const startDate = new Date(now);
    startDate.setMinutes(roundedMinutes, 0, 0);

    const start = startDate.toLocaleTimeString("pl-PL", {
        hour: "2-digit",
        minute: "2-digit"
    });

    ldCalOpenModal(ldCalDateString(now), start);
});

document.getElementById("calendar-close").addEventListener("click", ldCalCloseModal);

ldCalModal.addEventListener("click", event => {
    if (event.target === ldCalModal) {
        ldCalCloseModal();
    }
});

// Kliknięcie dnia i godziny albo istniejącego wydarzenia
ldCalTracks.addEventListener("click", event => {
    const eventCard = event.target.closest(".calendar-event");

    if (eventCard) {
        const selectedEvent = ldCalEvents.find(
            item => item.id === eventCard.dataset.eventId
        );

        if (selectedEvent) {
            ldCalOpenModal(selectedEvent.date, selectedEvent.start, selectedEvent);
        }

        return;
    }

    const track = event.target.closest(".calendar-day-track");

    if (!track) return;

    const rect = track.getBoundingClientRect();
    const position = event.clientY - rect.top;

    const minutesFromStart =
        Math.max(0, Math.min(1019, position));

    const totalMinutes =
        ldCalStartHour * 60 +
        Math.floor(minutesFromStart / 15) * 15;

    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;

    const start =
        String(hour).padStart(2, "0") + ":" +
        String(minute).padStart(2, "0");

    ldCalOpenModal(track.dataset.date, start);
});

// Zapisywanie wydarzenia
ldCalForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("calendar-event-name").value.trim();
    const date = document.getElementById("calendar-event-date").value;
    const start = document.getElementById("calendar-event-start").value;
    const end = document.getElementById("calendar-event-end").value;
    const category = document.getElementById("calendar-event-category").value;
    const description = document.getElementById("calendar-event-description").value.trim();

    if (!name || !date || !start || !end) return;

    if (end <= start) {
        alert("Godzina zakończenia musi być późniejsza niż rozpoczęcia.");
        return;
    }

    const newEvent = {
        id: ldCalEditingId || String(Date.now()),
        name,
        date,
        start,
        end,
        category,
        description
    };

    if (ldCalEditingId) {
        ldCalEvents = ldCalEvents.map(item =>
            item.id === ldCalEditingId ? newEvent : item
        );
    } else {
        ldCalEvents.push(newEvent);
    }

    localStorage.setItem(
        "linguadesk-calendar-events",
        JSON.stringify(ldCalEvents)
    );

    ldCalCurrentDate = new Date(date + "T12:00:00");

    ldCalCloseModal();
    ldCalRender();
});

// Usuwanie wydarzenia
document.getElementById("calendar-delete").addEventListener("click", () => {
    if (!ldCalEditingId) return;

    if (!confirm("Czy na pewno chcesz usunąć to wydarzenie?")) return;

    ldCalEvents = ldCalEvents.filter(
        item => item.id !== ldCalEditingId
    );

    localStorage.setItem(
        "linguadesk-calendar-events",
        JSON.stringify(ldCalEvents)
    );

    ldCalCloseModal();
    ldCalRender();
});

// Pierwsze uruchomienie
ldCalRender();

// Aktualizacja czerwonej linii co minutę
setInterval(ldCalUpdateCurrentTime, 60000);

// Klikanie dni w widoku miesiąca i miesięcy w widoku roku
ldCalTracks.addEventListener("click", event => {

    // Kliknięcie wydarzenia w widoku miesiąca
    const eventCard = event.target.closest(".calendar-month-event[data-event-id]");

    if (eventCard) {
        const selectedEvent = ldCalEvents.find(
            item => item.id === eventCard.dataset.eventId
        );

        if (selectedEvent) {
            ldCalOpenModal(
                selectedEvent.date,
                selectedEvent.start,
                selectedEvent
            );
        }

        return;
    }

    // Kliknięcie miesiąca w widoku rocznym
    const yearMonth = event.target.closest(".calendar-year-month");

    if (ldCalView === "year" && yearMonth) {
        ldCalCurrentDate.setMonth(Number(yearMonth.dataset.month));
        ldCalView = "month";
        ldCalRender();
        return;
    }

    // Kliknięcie dnia w widoku miesięcznym
    const monthDay = event.target.closest(".calendar-month-day");

    if (ldCalView === "month" && monthDay) {
        ldCalOpenModal(monthDay.dataset.date);
    }
});

// ==================================
// SWOBODNY WYBÓR ROKU
// ==================================

const ldCalYearInput = document.getElementById("calendar-year-input");
const ldCalYearGo = document.getElementById("calendar-year-go");

function ldCalJumpToYear() {
    const selectedYear = Number(ldCalYearInput.value);

    if (
        !Number.isInteger(selectedYear) ||
        selectedYear < 1900 ||
        selectedYear > 2100
    ) {
        alert("Wybierz rok z zakresu 1900–2100.");
        return;
    }

    ldCalCurrentDate = new Date(
        selectedYear,
        ldCalCurrentDate.getMonth(),
        1
    );

    ldCalRender();
}

ldCalYearGo.addEventListener("click", ldCalJumpToYear);

ldCalYearInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        ldCalJumpToYear();
    }
});


// ==========================================
// MOJA NAUKA – SYSTEM PROGRESU A1–C2
// ==========================================

const ldLearnTopics = {
    A1: [
        "Alfabet i wymowa",
        "Rodzajniki określone i nieokreślone",
        "Rodzaj i liczba rzeczowników",
        "Liczebniki",
        "Zaimki osobowe",
        "Czasownik SER",
        "Czasownik ESTAR",
        "Czasownik TENER",
        "Czas teraźniejszy – Presente",
        "Przeczenia i pytania",
        "Przymiotniki i ich zgodność",
        "Przyimki miejsca",
        "Godziny i daty",
        "Rodzina i przedstawianie się",
        "Codzienna rutyna",
        "Jedzenie i zakupy"
    ],

    A2: [
        "Czas przeszły – Pretérito Perfecto",
        "Pretérito Indefinido",
        "Pretérito Imperfecto – podstawy",
        "Porównywanie – comparativos",
        "Stopień najwyższy",
        "Zaimki dopełnienia bliższego",
        "Zaimki dopełnienia dalszego",
        "Tryb rozkazujący – Imperativo",
        "Czas przyszły – Futuro próximo",
        "Perífrasis verbales",
        "Czasowniki zwrotne",
        "Przyimki i spójniki",
        "Podróże i transport",
        "Zdrowie i samopoczucie",
        "Opis osób i miejsc",
        "Wyrażanie opinii"
    ],

    B1: [
        "Pretérito Indefinido i Imperfecto",
        "Pretérito Pluscuamperfecto",
        "Futuro Simple",
        "Condicional Simple",
        "Presente de Subjuntivo – podstawy",
        "Subjuntivo po wyrażeniach opinii",
        "Zdania warunkowe",
        "Mowa zależna – podstawy",
        "Strona bierna",
        "Zaimki względne",
        "Spójniki i wyrażenia łączące",
        "Wyrażanie przypuszczeń",
        "Argumentowanie i dyskusja",
        "Praca i edukacja",
        "Media i społeczeństwo",
        "Relacjonowanie wydarzeń"
    ],

    B2: [
        "Pretérito Perfecto de Subjuntivo",
        "Imperfecto de Subjuntivo",
        "Pluscuamperfecto de Subjuntivo",
        "Condicional Compuesto",
        "Futuro Perfecto",
        "Zdania warunkowe – typy",
        "Mowa zależna – zaawansowana",
        "Strona bierna i konstrukcje bezosobowe",
        "Zgodność czasów",
        "Złożone konstrukcje zaimkowe",
        "Wyrażanie hipotez",
        "Rejestry językowe",
        "Idiomy i związki frazeologiczne",
        "Argumentacja i debata",
        "Teksty formalne",
        "Rozumienie tekstów specjalistycznych"
    ],

    C1: [
        "Zaawansowane użycie Subjuntivo",
        "Zgodność czasów – zaawansowana",
        "Złożone zdania warunkowe",
        "Konstrukcje emfatyczne",
        "Inwersja i szyk zdania",
        "Nominalizacja",
        "Kolokacje i frazeologia",
        "Idiomy i wyrażenia potoczne",
        "Ironia i aluzje",
        "Różnice rejestrowe",
        "Analiza tekstów publicystycznych",
        "Analiza tekstów literackich",
        "Pisanie akademickie",
        "Dyskusja na tematy abstrakcyjne"
    ],

    C2: [
        "Subtelności gramatyczne",
        "Zaawansowana frazeologia",
        "Regionalizmy i odmiany hiszpańskiego",
        "Archaizmy i język historyczny",
        "Język specjalistyczny",
        "Ironia, humor i dwuznaczność",
        "Analiza stylu i retoryki",
        "Tłumaczenie zaawansowanych tekstów",
        "Pisanie tekstów akademickich",
        "Rozumienie złożonych wypowiedzi",
        "Swobodne argumentowanie",
        "Precyzja i naturalność wypowiedzi"
    ]
};

const ldLearnStorageKey = "linguadesk-learning-progress";

let ldLearnProgress = {};

try {
    ldLearnProgress = JSON.parse(
        localStorage.getItem(ldLearnStorageKey)
    ) || {};
} catch (error) {
    ldLearnProgress = {};
}

const ldLearnLevels = ["A1", "A2", "B1", "B2", "C1", "C2"];

function ldLearnSave() {
    localStorage.setItem(
        ldLearnStorageKey,
        JSON.stringify(ldLearnProgress)
    );
}

function ldLearnGetLevelProgress(level) {
    const topics = ldLearnTopics[level] || [];
    const completed = ldLearnProgress[level] || [];

    if (topics.length === 0) return 0;

    return Math.round(
        (completed.length / topics.length) * 100
    );
}

function ldLearnGetOverallProgress() {
    let totalTopics = 0;
    let completedTopics = 0;

    ldLearnLevels.forEach(level => {
        totalTopics += ldLearnTopics[level].length;
        completedTopics += (
            ldLearnProgress[level] || []
        ).length;
    });

    return Math.round(
        (completedTopics / totalTopics) * 100
    );
}

function ldLearnRenderOverview() {
    const banner = document.querySelector(".language-banner");

    if (!banner) return;

    let overview = document.getElementById(
        "ld-learning-overview"
    );

    if (!overview) {
        overview = document.createElement("div");
        overview.id = "ld-learning-overview";
        banner.appendChild(overview);
    }

    const progress = ldLearnGetOverallProgress();

    overview.innerHTML = `
        <div class="ld-learning-overview-top">
            <span>Twój ogólny postęp</span>
            <strong>${progress}%</strong>
        </div>

        <div class="ld-learning-progress-track">
            <div class="ld-learning-progress-fill"
                 style="width: ${progress}%"></div>
        </div>

        <div class="ld-learning-level-progress">
            ${ldLearnLevels.map(level => `
                <div class="ld-learning-level-mini">
                    <span>${level}</span>
                    <strong>${ldLearnGetLevelProgress(level)}%</strong>
                </div>
            `).join("")}
        </div>
    `;
}

function ldLearnRenderLevel(level) {
    const title = document.getElementById("level-title");
    const list = document.querySelector("#level-details .topic-list");

    if (!title || !list || !ldLearnTopics[level]) return;

    const topics = ldLearnTopics[level];
    const completed = ldLearnProgress[level] || [];
    const progress = ldLearnGetLevelProgress(level);

    title.textContent = `Poziom ${level} – działy`;

    list.innerHTML = `
        <div class="ld-learning-level-summary">
            <div>
                <strong>Postęp poziomu ${level}</strong>
                <span>${completed.length} z ${topics.length} zagadnień opanowanych</span>
            </div>
            <strong>${progress}%</strong>
        </div>

        <div class="ld-learning-progress-track">
            <div class="ld-learning-progress-fill"
                 style="width: ${progress}%"></div>
        </div>

        <div class="ld-learning-topic-list">
            ${topics.map((topic, index) => {
                const isDone = completed.includes(index);

                return `
                    <label class="ld-learning-topic ${isDone ? "completed" : ""}">
                        <input
                            type="checkbox"
                            data-learn-level="${level}"
                            data-learn-topic="${index}"
                            ${isDone ? "checked" : ""}
                        >
                        <span>${topic}</span>
                    </label>
                `;
            }).join("")}
        </div>
    `;

    document.querySelectorAll("[data-level]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.level === level
        );
    });
}

// Wybieranie poziomu
document.addEventListener("click", event => {
    const button = event.target.closest("[data-level]");

    if (!button) return;

    const level = button.dataset.level;

    ldLearnRenderLevel(level);
});

// Zaznaczanie opanowanych zagadnień
document.addEventListener("change", event => {
    const checkbox = event.target.closest(
        "[data-learn-level][data-learn-topic]"
    );

    if (!checkbox) return;

    const level = checkbox.dataset.learnLevel;
    const topicIndex = Number(checkbox.dataset.learnTopic);

    if (!ldLearnProgress[level]) {
        ldLearnProgress[level] = [];
    }

    if (checkbox.checked) {
        if (!ldLearnProgress[level].includes(topicIndex)) {
            ldLearnProgress[level].push(topicIndex);
        }
    } else {
        ldLearnProgress[level] =
            ldLearnProgress[level].filter(
                index => index !== topicIndex
            );
    }

    ldLearnSave();
    ldLearnRenderLevel(level);
    ldLearnRenderOverview();
});

// Pierwsze uruchomienie
ldLearnRenderOverview();
ldLearnRenderLevel("A1");

// ==========================================
// PANEL GŁÓWNY – INTEGRACJA Z MOJĄ NAUKĄ
// ==========================================

function ldLearnRenderDashboard() {
    const dashboard = document.getElementById("dashboard");

    if (!dashboard) return;

    let card = document.getElementById("ld-dashboard-learning");

    if (!card) {
        card = document.createElement("div");
        card.id = "ld-dashboard-learning";
        dashboard.appendChild(card);
    }

    const overall = ldLearnGetOverallProgress();

    let totalTopics = 0;
    let completedTopics = 0;

    ldLearnLevels.forEach(level => {
        totalTopics += ldLearnTopics[level].length;
        completedTopics += (ldLearnProgress[level] || []).length;
    });

    // Znajdź pierwszy poziom, na którym są jeszcze
    // nieopanowane zagadnienia.
    let nextLevel = "C2";
    let nextTopic = "Wszystkie zagadnienia zostały opanowane!";

    for (const level of ldLearnLevels) {
        const completed = ldLearnProgress[level] || [];

        const nextIndex = ldLearnTopics[level].findIndex(
            (topic, index) => !completed.includes(index)
        );

        if (nextIndex !== -1) {
            nextLevel = level;
            nextTopic = ldLearnTopics[level][nextIndex];
            break;
        }
    }

    card.innerHTML = `
        <div class="ld-dashboard-learning-header">
            <div>
                <span class="ld-dashboard-eyebrow">TWOJA NAUKA</span>
                <h2>Postęp językowy</h2>
                <p>Monitoruj swoje postępy na wszystkich poziomach.</p>
            </div>

            <div class="ld-dashboard-total">
                <strong>${overall}%</strong>
                <span>ukończone</span>
            </div>
        </div>

        <div class="ld-dashboard-main-progress">
            <div class="ld-dashboard-progress-track">
                <div style="width: ${overall}%"></div>
            </div>

            <div class="ld-dashboard-count">
                <span>Opanowane zagadnienia</span>
                <strong>${completedTopics} / ${totalTopics}</strong>
            </div>
        </div>

        <div class="ld-dashboard-levels">
            ${ldLearnLevels.map(level => {
                const progress = ldLearnGetLevelProgress(level);
                const completed = (ldLearnProgress[level] || []).length;
                const total = ldLearnTopics[level].length;

                return `
                    <div class="ld-dashboard-level">
                        <div class="ld-dashboard-level-top">
                            <strong>${level}</strong>
                            <span>${completed}/${total}</span>
                        </div>

                        <div class="ld-dashboard-progress-track">
                            <div style="width: ${progress}%"></div>
                        </div>

                        <span class="ld-dashboard-level-percent">
                            ${progress}%
                        </span>
                    </div>
                `;
            }).join("")}
        </div>

        <div class="ld-dashboard-next">
            <div>
                <span class="ld-dashboard-eyebrow">NASTĘPNE ZAGADNIENIE</span>
                <strong>${nextLevel}</strong>
                <p>${nextTopic}</p>
            </div>

            <button type="button" data-ld-continue>
                Kontynuuj naukę →
            </button>
        </div>
    `;
}


// Przycisk kontynuowania nauki
document.addEventListener("click", event => {
    const button = event.target.closest("[data-ld-continue]");

    if (!button) return;

    let targetLevel = "C2";

    for (const level of ldLearnLevels) {
        const completed = ldLearnProgress[level] || [];

        const hasUnfinishedTopic = ldLearnTopics[level].some(
            (topic, index) => !completed.includes(index)
        );

        if (hasUnfinishedTopic) {
            targetLevel = level;
            break;
        }
    }

    // Przejdź do sekcji Moja nauka
    if (typeof showPage === "function") {
        showPage("learning");
    }

    // Wyświetl odpowiedni poziom
    ldLearnRenderLevel(targetLevel);

    // Przewiń do listy zagadnień
    setTimeout(() => {
        const details = document.getElementById("level-details");

        if (details) {
            details.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }, 100);
});


// Aktualizuj panel główny po zmianie postępu
document.addEventListener("change", event => {
    if (
        event.target.matches(
            "[data-learn-level][data-learn-topic]"
        )
    ) {
        ldLearnRenderDashboard();
    }
});


// Wyświetl podsumowanie po uruchomieniu strony
ldLearnRenderDashboard();

// ==========================================
// PALABRA – DZIENNA AKTYWNOŚĆ I SERIA NAUKI
// ==========================================

const ldActivityStorageKey = "linguadesk-learning-activity";
const ldGoalStorageKey = "linguadesk-daily-goal";

let ldLearnActivity = {};

try {
    ldLearnActivity = JSON.parse(
        localStorage.getItem(ldActivityStorageKey)
    ) || {};
} catch (error) {
    ldLearnActivity = {};
}

let ldDailyGoal = Number(
    localStorage.getItem(ldGoalStorageKey)
) || 3;

function ldActivityToday() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function ldActivitySave() {
    localStorage.setItem(
        ldActivityStorageKey,
        JSON.stringify(ldLearnActivity)
    );

    localStorage.setItem(
        ldGoalStorageKey,
        String(ldDailyGoal)
    );
}

function ldActivityGetTodayCount() {
    return (ldLearnActivity[ldActivityToday()] || []).length;
}

function ldActivityGetStreak() {
    let streak = 0;
    const date = new Date();

    // Jeśli dzisiaj nie było jeszcze nauki,
    // sprawdzamy, czy aktywność była wczoraj.
    if (!ldLearnActivity[ldActivityToday()]) {
        date.setDate(date.getDate() - 1);
    }

    while (true) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const dateString = `${year}-${month}-${day}`;

        if (
            !ldLearnActivity[dateString] ||
            ldLearnActivity[dateString].length === 0
        ) {
            break;
        }

        streak++;
        date.setDate(date.getDate() - 1);
    }

    return streak;
}


function ldActivityRegisterTopic(level, topicIndex) {
    const today = ldActivityToday();
    const topicId = `${level}-${topicIndex}`;

    if (!ldLearnActivity[today]) {
        ldLearnActivity[today] = [];
    }

    if (!ldLearnActivity[today].includes(topicId)) {
        ldLearnActivity[today].push(topicId);

        const historyKey = "linguadesk-recent-activity";

        let history = [];

        try {
            history = JSON.parse(
                localStorage.getItem(historyKey)
            ) || [];
        } catch (error) {
            history = [];
        }

        const topic = ldLearnTopics[level]?.[topicIndex];

        const topicName = typeof topic === "string"
            ? topic
            : topic?.name || topic?.title || topic?.text || `Zagadnienie ${topicIndex + 1}`;

        history.unshift({
            level,
            topicIndex,
            topicName,
            date: today
        });

        history = history.slice(0, 30);

        localStorage.setItem(
            historyKey,
            JSON.stringify(history)
        );
    }

    ldActivitySave();
    ldActivityRender();
}


function ldActivityRender() {
    const todayCount = ldActivityGetTodayCount();
    const streak = ldActivityGetStreak();
    const percentage = Math.min(
        100,
        Math.round((todayCount / ldDailyGoal) * 100)
    );

    const remaining = Math.max(0, ldDailyGoal - todayCount);

    const activityHTML = `
        <div class="ld-activity-card">
            <div class="ld-activity-header">
                <div>
                    <span class="ld-learning-eyebrow">REGULARNOŚĆ</span>
                    <h3>Twoja codzienna nauka</h3>
                </div>

                <div class="ld-activity-streak">
                    <span>🔥</span>
                    <strong>${streak}</strong>
                    <small>${streak === 1 ? "dzień" : "dni"} z rzędu</small>
                </div>
            </div>

            <div class="ld-activity-goal">
                <div>
                    <strong>Cel dzienny</strong>
                    <span>${todayCount} z ${ldDailyGoal} zagadnień</span>
                </div>

                <select id="ld-daily-goal">
                    <option value="1" ${ldDailyGoal === 1 ? "selected" : ""}>1 dziennie</option>
                    <option value="2" ${ldDailyGoal === 2 ? "selected" : ""}>2 dziennie</option>
                    <option value="3" ${ldDailyGoal === 3 ? "selected" : ""}>3 dziennie</option>
                    <option value="5" ${ldDailyGoal === 5 ? "selected" : ""}>5 dziennie</option>
                    <option value="10" ${ldDailyGoal === 10 ? "selected" : ""}>10 dziennie</option>
                </select>
            </div>

            <div class="ld-activity-progress">
                <div class="ld-activity-progress-track">
                    <div style="width: ${percentage}%"></div>
                </div>

                <div class="ld-activity-progress-labels">
                    <span>${percentage}% celu</span>
                    <strong>
                        ${remaining === 0
                            ? "Cel osiągnięty!"
                            : `Pozostało ${remaining}`}
                    </strong>
                </div>
            </div>

            <div class="ld-activity-footer">
                ${
                    remaining === 0
                        ? "Świetna robota! Wykonałeś dzisiejszy cel."
                        : "Każde opanowane zagadnienie przybliża Cię do celu."
                }
            </div>
        </div>
    `;

    // Sekcja Moja nauka
    const banner = document.querySelector(".language-banner");

    if (banner) {
        let learningActivity = document.getElementById(
            "ld-learning-activity"
        );

        if (!learningActivity) {
            learningActivity = document.createElement("div");
            learningActivity.id = "ld-learning-activity";
            banner.appendChild(learningActivity);
        }

        learningActivity.innerHTML = activityHTML;
    }

    // Panel główny
    const dashboard = document.getElementById("dashboard");

    if (dashboard) {
        let dashboardActivity = document.getElementById(
            "ld-dashboard-activity"
        );

        if (!dashboardActivity) {
            dashboardActivity = document.createElement("div");
            dashboardActivity.id = "ld-dashboard-activity";
            dashboard.appendChild(dashboardActivity);
        }

        dashboardActivity.innerHTML = activityHTML;
    }

    ldActivityRenderRecent();
}


function ldActivityRenderRecent() {
    const dashboard = document.getElementById("dashboard");

    if (!dashboard) return;

    const historyKey = "linguadesk-recent-activity";

    let history = [];

    try {
        history = JSON.parse(
            localStorage.getItem(historyKey)
        ) || [];
    } catch (error) {
        history = [];
    }

    let section = document.getElementById(
        "ld-recent-activity"
    );

    if (!section) {
        section = document.createElement("div");
        section.id = "ld-recent-activity";
        dashboard.appendChild(section);
    }

    const recentItems = history.slice(0, 5);

    if (recentItems.length === 0) {
        section.innerHTML = `
            <div class="ld-recent-card">
                <div class="ld-recent-heading">
                    <div>
                        <span class="ld-learning-eyebrow">TWOJA NAUKA</span>
                        <h3>Ostatnia aktywność</h3>
                    </div>
                </div>

                <div class="ld-recent-empty">
                    <span>📚</span>
                    <p>Twoja historia nauki pojawi się tutaj.</p>
                    <small>Opanuj pierwsze zagadnienie, aby rozpocząć.</small>
                </div>
            </div>
        `;

        return;
    }

    section.innerHTML = `
        <div class="ld-recent-card">
            <div class="ld-recent-heading">
                <div>
                    <span class="ld-learning-eyebrow">TWOJA NAUKA</span>
                    <h3>Ostatnia aktywność</h3>
                </div>

                <span class="ld-recent-count">
                    ${history.length} zapisanych
                </span>
            </div>

            <div class="ld-recent-list">
                ${recentItems.map(item => {
                    const [year, month, day] = item.date.split("-");
                    const formattedDate = `${day}.${month}.${year}`;

                    return `
                        <div class="ld-recent-item">
                            <div class="ld-recent-icon">
                                <span>${item.level}</span>
                            </div>

                            <div class="ld-recent-info">
                                <strong>${item.topicName}</strong>
                                <span>Poziom ${item.level}</span>
                            </div>

                            <time>${formattedDate}</time>
                        </div>
                    `;
                }).join("")}
            </div>
        </div>
    `;
}


// Zapis aktywności po opanowaniu zagadnienia
document.addEventListener("change", event => {
    const checkbox = event.target.closest(
        "[data-learn-level][data-learn-topic]"
    );

    if (!checkbox || !checkbox.checked) return;

    ldActivityRegisterTopic(
        checkbox.dataset.learnLevel,
        Number(checkbox.dataset.learnTopic)
    );
});

// Zmiana celu dziennego
document.addEventListener("change", event => {
    if (event.target.id !== "ld-daily-goal") return;

    ldDailyGoal = Number(event.target.value);

    ldActivitySave();
    ldActivityRender();
});

// Pierwsze uruchomienie
ldActivityRender();


// ==========================================
// PALABRA – MOJE ZESTAWY
// FISZKI + QUIZY + ZAPIS POSTĘPU
// ==========================================

const ldSetsStorageKey = "linguadesk-study-sets-v2";

let ldStudySets = [];

try {
    ldStudySets = JSON.parse(
        localStorage.getItem(ldSetsStorageKey)
    ) || [];
} catch (error) {
    ldStudySets = [];
}

let ldActiveSetId = null;
let ldFlashcardIndex = 0;
let ldFlashcardFlipped = false;
let ldQuizQuestions = [];
let ldQuizIndex = 0;
let ldQuizScore = 0;
let ldQuizAnswered = false;
let ldSetMode = "cards";

function ldSetsSave() {
    localStorage.setItem(
        ldSetsStorageKey,
        JSON.stringify(ldStudySets)
    );
}

function ldSetsEscape(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function ldSetsGetActive() {
    return ldStudySets.find(set => set.id === ldActiveSetId);
}

function ldSetsPrepare() {
    const oldList = document.getElementById("sets-list");

    if (!oldList) return;

    const parent = oldList.parentElement;

    let app = document.getElementById("ld-sets-app");

    if (!app) {
        app = document.createElement("div");
        app.id = "ld-sets-app";
        parent.insertBefore(app, oldList);
    }

    // Ukryj poprzedni, statyczny interfejs zestawów.
    // Nie usuwamy jego danych z localStorage.
    oldList.style.display = "none";

    const oldShowButton = document.getElementById("show-set-form");
    const oldFormWrapper = document.getElementById("set-form");

    if (oldShowButton) oldShowButton.style.display = "none";
    if (oldFormWrapper) oldFormWrapper.style.display = "none";

    ldSetsRender();
}




function ldSetsRender() {
    const app = document.getElementById("ld-sets-app");

    if (!app) return;

    if (ldActiveSetId) {
        const activeSet = ldSetsGetActive();

        if (activeSet) {
            ldSetsRenderWorkspace(activeSet);
            return;
        }

        ldActiveSetId = null;
    }

    ldSetsRenderLibrary();
}




function ldSetsRenderLibrary() {
    const app = document.getElementById("ld-sets-app");

    const totalCards = ldStudySets.reduce(
        (total, set) => total + set.cards.length,
        0
    );

    const plural = (n, one, few, many) => {
        if (n === 1) return one;
        if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) return few;
        return many;
    };

    

    app.innerHTML = `
        <div class="ld-sets-header">
            <div class="ld-sets-summary">
                <div>
                    <strong>${ldStudySets.length}</strong>
                    <span>${plural(ldStudySets.length, "zestaw", "zestawy", "zestawów")}</span>
                </div>
                <div>
                    <strong>${totalCards}</strong>
                    <span>${plural(totalCards, "fiszka", "fiszki", "fiszek")}</span>
                </div>
            </div>

            <button
                type="button"
                class="primary-button"
                id="ld-toggle-create-form"
            >
                + Nowy zestaw
            </button>
        </div>

        <form id="ld-set-create-form" class="ld-set-create-form hidden">
            <h3>Utwórz nowy zestaw</h3>

            <label>
                Nazwa zestawu
                <input
                    type="text"
                    id="ld-set-name"
                    placeholder="Np. Hiszpański – jedzenie"
                    maxlength="70"
                    required
                >
            </label>

            <label>
                Opis (opcjonalnie)
                <input
                    type="text"
                    id="ld-set-description"
                    placeholder="Np. Słówka na sprawdzian"
                    maxlength="150"
                >
            </label>

           <label>
                Słówka lub zagadnienia
                <span class="ld-set-help">
                    Każdą parę wpisz w osobnej linii. Możesz oddzielić je znakiem <strong>-</strong>, <strong>=</strong>, <strong>|</strong> lub <strong>:</strong> (ze spacjami lub bez).
                </span>
                <textarea
                    id="ld-set-terms"
                    rows="6"
                    placeholder="kot - cat&#10;pies=dog&#10;la casa | dom"
                    required
                ></textarea>
            </label>

            <div class="ld-set-form-footer">
                <span>Możesz dodać dowolną liczbę par.</span>
                <button type="submit"><span style="font-size: 18px; line-height: 1; margin-top: -2px;">+</span> Utwórz zestaw</button>s
            </div>
        </form>

        <div class="ld-sets-library-heading">
            <div>
                <h3>Twoje zestawy</h3>
                <p>Wybierz zestaw, aby rozpocząć naukę.</p>
            </div>
        </div>

        ${
            ldStudySets.length === 0
                ? `
                    <div class="ld-sets-empty">
                        <span>📚</span>
                        <strong>Nie masz jeszcze żadnych zestawów</strong>
                        <p>Utwórz pierwszy zestaw, aby rozpocząć naukę.</p>
                    </div>
                `
                : `
                    <div class="ld-sets-grid">
                        ${ldStudySets.map(set => {
                            const known = set.cards.filter(
                                card => card.known
                            ).length;

                            const progress = set.cards.length
                                ? Math.round(
                                    known / set.cards.length * 100
                                )
                                : 0;

                            return `
                                <article class="ld-set-card">
                                    <div class="ld-set-card-top">
                                        <span class="ld-set-card-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20"/><path d="M9 8h6"/></svg></span>
                                        <button
                                            type="button"
                                            class="ld-set-delete"
                                            data-delete-set="${ldSetsEscape(set.id)}"
                                            title="Usuń zestaw"
                                        >×</button>
                                    </div>

                                   <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
                                        <h3 style="margin:0">${ldSetsEscape(set.name)}</h3>
                                        ${set.fromTeacher ? `<span class="ld-teacher-badge">Od nauczyciela</span>` : ""}
                                    </div>
                                    <p>${ldSetsEscape(set.description || "Własny zestaw do nauki")}</p>

                                    <div class="ld-set-card-meta">
                                        <span>${set.cards.length} ${plural(set.cards.length, "fiszka", "fiszki", "fiszek")}</span>
                                        <span>${progress}% opanowane</span>
                                    </div>

                                    <div class="ld-set-card-progress">
                                        <div style="width:${progress}%"></div>
                                    </div>

                                    <button
                                        type="button"
                                        class="ld-set-open"
                                        data-open-set="${ldSetsEscape(set.id)}"
                                    >
                                        Otwórz zestaw →
                                    </button>
                                </article>
                            `;
                        }).join("")}
                    </div>
                `
        }
    `;

    const form = document.getElementById("ld-set-create-form");
    const toggleBtn = document.getElementById("ld-toggle-create-form");

    toggleBtn?.addEventListener("click", () => {
        form.classList.toggle("hidden");
        toggleBtn.textContent = form.classList.contains("hidden")
            ? "+ Nowy zestaw"
            : "Anuluj";

        if (!form.classList.contains("hidden")) {
            document.getElementById("ld-set-name")?.focus();
        }
    });

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = document.getElementById("ld-set-name").value.trim();
        const description = document.getElementById("ld-set-description").value.trim();
        const rawTerms = document.getElementById("ld-set-terms").value.trim();

       const cards = rawTerms.split("\n")
            .map(line => {
                const trimmed = line.trim();
                if (!trimmed) return null;

                // Rozpoznaje: |, =, -, –, —, :, ; oraz Tab (ze spacjami lub bez)
                const match = trimmed.match(/^(.+?)\s*[|=–—:\-\t;]\s*(.+)$/);
                if (!match) return null;

                const front = match[1].trim();
                const back = match[2].trim();

                if (!front || !back) return null;

                return {
                    front,
                    back,
                    known: false
                };
            })
            .filter(Boolean);

        if (!name) {
            alert("Wpisz nazwę zestawu.");
            return;
        }

        if (cards.length < 2) {
            alert("Dodaj przynajmniej dwie poprawne pary słówek.");
            return;
        }

        const set = {
            id: String(Date.now()),
            name,
            description,
            cards,
            createdAt: new Date().toISOString(),
            quizHistory: []
        };

        ldStudySets.unshift(set);
        ldSetsSave();
        ldSetsRenderLibrary();
    });

    app.querySelectorAll("[data-open-set]").forEach(button => {
        button.addEventListener("click", () => {
            ldActiveSetId = button.dataset.openSet;
            ldFlashcardIndex = 0;
            ldFlashcardFlipped = false;
            ldSetsRender();
        });
    });

    app.querySelectorAll("[data-delete-set]").forEach(button => {
        button.addEventListener("click", () => {
            const confirmed = confirm(
                "Czy na pewno chcesz usunąć ten zestaw?"
            );

            if (!confirmed) return;

            ldStudySets = ldStudySets.filter(
                set => set.id !== button.dataset.deleteSet
            );

            ldSetsSave();
            ldSetsRenderLibrary();
        });
    });
}

function ldSetsRenderWorkspace(set) {
    const app = document.getElementById("ld-sets-app");

    app.parentElement?.classList.add("ld-in-workspace");

    const knownCount = set.cards.filter(card => card.known).length;
    const progress = Math.round(
        knownCount / set.cards.length * 100
    );

    app.innerHTML = `
        <div class="ld-set-workspace">
            <button type="button" class="ld-set-back" id="ld-set-back">
                ← Wszystkie zestawy
            </button>

            <div class="ld-set-workspace-header">
                <div>
                    <span class="ld-sets-eyebrow">TWÓJ ZESTAW</span>
                    <h2>${ldSetsEscape(set.name)}</h2>
                    <p>${ldSetsEscape(set.description || "Własny zestaw do nauki")}</p>
                </div>

                <div class="ld-set-workspace-progress">
                    <strong>${progress}%</strong>
                    <span>opanowane</span>
                </div>
            </div>

            <div class="ld-set-mode-switch">
                <button
                    type="button"
                    class="${ldSetMode === "cards" ? "active" : ""}"
                    data-set-mode="cards"
                >Fiszki</button>

                <button
                    type="button"
                    class="${ldSetMode === "quiz" ? "active" : ""}"
                    data-set-mode="quiz"
                >Quiz ABCD</button>

                <button
                    type="button"
                    class="${ldSetMode === "list" ? "active" : ""}"
                    data-set-mode="list"
                >Lista słówek</button>
            </div>

            <div id="ld-set-work-area"></div>
        </div>
    `;

    document.getElementById("ld-set-back").addEventListener("click", () => {
        app.parentElement?.classList.remove("ld-in-workspace");
        ldActiveSetId = null;
        ldSetsRenderLibrary();
    });

    app.querySelectorAll("[data-set-mode]").forEach(button => {
        button.addEventListener("click", () => {
            ldSetMode = button.dataset.setMode;

            if (ldSetMode === "quiz") {
                ldSetsStartQuiz(set);
            } else {
                ldSetsRenderWorkspace(set);
            }
        });
    });

    if (ldSetMode === "quiz") {
        ldSetsRenderQuiz(set);
    } else if (ldSetMode === "list") {
        ldSetsRenderList(set);
    } else {
        ldSetsRenderFlashcard(set);
    }
}


// ------------------------------------------
// FISZKI
// ------------------------------------------


function ldSetsRenderFlashcard(set) {
    const area = document.getElementById("ld-set-work-area");

    if (!area) return;

    if (
        !ldFlashcardSession ||
        ldFlashcardSession.setId !== String(set.id ?? set.name)
    ) {
        ldFlashcardSession = {
            setId: String(set.id ?? set.name),
            order: set.cards.map((card, index) => index),
            position: 0,
            results: {}
        };
    }

    const session = ldFlashcardSession;

    if (session.position >= session.order.length) {
        ldSetsRenderFlashcardComplete(set);
        return;
    }

    const cardIndex = session.order[session.position];
    const card = set.cards[cardIndex];

    if (!card) return;

    ldFlashcardIndex = cardIndex;

    const reviewedCount = Object.keys(session.results).length;
    const knownCount = Object.values(session.results).filter(Boolean).length;

    area.innerHTML = `
        <div class="ld-flashcard-section">

            <div class="ld-flashcard-counter">
                Fiszka ${reviewedCount + 1} z ${session.order.length}
            </div>

            <div class="ld-flashcard-scene">
                <button
                    type="button"
                    id="ld-flashcard"
                    class="ld-flashcard ${ldFlashcardFlipped ? "flipped" : ""}"
                    aria-label="Odwróć fiszkę"
                >
                    <span class="ld-flashcard-inner">

                        <span class="ld-flashcard-face ld-flashcard-front">
                            <span class="ld-flashcard-hint">HISZPAŃSKI</span>
                            <strong>${ldSetsEscape(card.front)}</strong>
                            <span class="ld-flashcard-instruction">
                                Kliknij, aby zobaczyć tłumaczenie
                            </span>
                        </span>

                        <span class="ld-flashcard-face ld-flashcard-back">
                            <span class="ld-flashcard-hint">POLSKI</span>
                            <strong>${ldSetsEscape(card.back)}</strong>
                            <span class="ld-flashcard-instruction">
                                Kliknij, aby wrócić
                            </span>
                        </span>

                    </span>
                </button>
            </div>

            <div class="ld-flashcard-actions">
                <button type="button" id="ld-card-unknown">
                    <span>✕</span>
                    Nie znam
                </button>

                <button type="button" id="ld-card-known">
                    <span>✓</span>
                    Znam
                </button>
            </div>

            <div class="ld-flashcard-navigation">
                <button type="button" id="ld-card-prev"
                    ${session.position === 0 ? "disabled" : ""}>
                    ← Poprzednia
                </button>

                <button type="button" id="ld-card-next"
                    ${session.position >= session.order.length - 1 ? "disabled" : ""}>
                    Następna →
                </button>
            </div>

            <div class="ld-flashcard-session-progress">
                <div>
                    <span>Opanowane: ${knownCount}</span>
                    <span>Do powtórki: ${reviewedCount - knownCount}</span>
                </div>
                <div class="ld-flashcard-session-track">
                    <span style="width: ${session.order.length ? reviewedCount / session.order.length * 100 : 0}%"></span>
                </div>
            </div>

        </div>
    `;

    document.getElementById("ld-flashcard").addEventListener("click", () => {
        ldFlashcardFlipped = !ldFlashcardFlipped;

        document.getElementById("ld-flashcard").classList.toggle(
            "flipped",
            ldFlashcardFlipped
        );
    });

    document.getElementById("ld-card-known").addEventListener("click", () => {
        ldFlashcardRate(set, cardIndex, true);
    });

    document.getElementById("ld-card-unknown").addEventListener("click", () => {
        ldFlashcardRate(set, cardIndex, false);
    });

    document.getElementById("ld-card-prev").addEventListener("click", () => {
        if (session.position > 0) {
            session.position--;
            ldFlashcardFlipped = false;
            ldSetsRenderFlashcard(set);
        }
    });

    document.getElementById("ld-card-next").addEventListener("click", () => {
        if (session.position < session.order.length - 1) {
            session.position++;
            ldFlashcardFlipped = false;
            ldSetsRenderFlashcard(set);
        }
    });
}



function ldFlashcardNext(set) {
    if (!ldFlashcardSession) return;

    if (ldFlashcardSession.position < ldFlashcardSession.order.length - 1) {
        ldFlashcardSession.position++;
        ldFlashcardFlipped = false;
        ldSetsRenderFlashcard(set);
    }
}



// ------------------------------------------
// LISTA SŁÓWEK
// ------------------------------------------

function ldSetsRenderList(set) {
    const area = document.getElementById("ld-set-work-area");

    if (!area) return;

    area.innerHTML = `
        <div class="ld-set-terms-list">
            <div class="ld-set-terms-heading">
                <h3>Wszystkie słówka</h3>
                <span>${set.cards.length} pozycji</span>
            </div>

            ${set.cards.map((card, index) => `
                <div class="ld-set-term-row">
                    <span class="ld-set-term-number">${index + 1}</span>

                    <div>
                        <strong>${ldSetsEscape(card.front)}</strong>
                        <span>${ldSetsEscape(card.back)}</span>
                    </div>

                    <span class="ld-set-term-status ${card.known ? "known" : ""}">
                        ${card.known ? "Opanowane" : "Do nauki"}
                    </span>
                </div>
            `).join("")}
        </div>
    `;
}


// ------------------------------------------
// QUIZ ABCD
// ------------------------------------------

function ldSetsStartQuiz(set) {
    if (set.cards.length < 2) {
        alert("Do quizu potrzebujesz przynajmniej dwóch fiszek.");
        return;
        
    }

ldQuizMistakes = [];
ldQuizIsReview = false;
ldQuizOriginalScore = 0;
ldQuizOriginalTotal = 0;
    
    ldSetMode = "quiz";

    ldQuizQuestions = set.cards.map(card => {
        const reverseDirection = Math.random() < 0.5;

        const question = reverseDirection ? card.back : card.front;
        const correct = reverseDirection ? card.front : card.back;

        const wrongAnswers = set.cards
            .filter(other => other !== card)
            .map(other => reverseDirection ? other.front : other.back)
            .filter(answer => answer !== correct);

        const shuffledWrongAnswers = wrongAnswers
            .sort(() => Math.random() - 0.5)
            .slice(0, 3);

        const answers = [correct, ...shuffledWrongAnswers]
            .sort(() => Math.random() - 0.5);

        return {
            question,
            correct,
            answers,
            direction: reverseDirection
                ? "POLSKI → HISZPAŃSKI"
                : "HISZPAŃSKI → POLSKI"
        };
    });

    ldQuizQuestions.sort(() => Math.random() - 0.5);

    ldQuizIndex = 0;
    ldQuizScore = 0;
    ldQuizAnswered = false;

    ldSetsRenderWorkspace(set);
}

function ldSetsRenderQuiz(set) {
    const area = document.getElementById("ld-set-work-area");

    if (!area) return;

    if (ldQuizQuestions.length === 0) {
        area.innerHTML = `
            <div class="ld-quiz-empty">
                <h3>Gotowy na sprawdzian?</h3>
                <p>
                    Pytania będą pojawiać się w obu kierunkach:
                    hiszpański–polski oraz polski–hiszpański.
                </p>

                <button type="button" id="ld-quiz-start">
                    Rozpocznij quiz
                </button>
            </div>
        `;

        document.getElementById("ld-quiz-start").addEventListener(
            "click",
            () => ldSetsStartQuiz(set)
        );

        return;
    }

    if (ldQuizIndex >= ldQuizQuestions.length) {
        ldSetsFinishQuiz(set);
        return;
    }

    const question = ldQuizQuestions[ldQuizIndex];
    const answerLetters = ["A", "B", "C", "D"];

    area.innerHTML = `
        <div class="ld-quiz-box">

            <div class="ld-quiz-top">
                <span>
                    ${ldQuizIsReview ? "Poprawa błędów" : "Pytanie"}
                    ${ldQuizIndex + 1} z ${ldQuizQuestions.length}
                </span>

                <span>Wynik: ${ldQuizScore}</span>
            </div>

            <div class="ld-quiz-progress">
                <div style="width:${
                    (ldQuizIndex / ldQuizQuestions.length) * 100
                }%"></div>
            </div>

            <span class="ld-quiz-label">
                ${question.direction}
            </span>

            <h3>${ldSetsEscape(question.question)}</h3>

            <div class="ld-quiz-answers">
                ${question.answers.map((answer, index) => `
                    <button
                        type="button"
                        class="ld-quiz-answer"
                        data-quiz-answer="${index}"
                    >
                        <span>${answerLetters[index]}</span>
                        ${ldSetsEscape(answer)}
                    </button>
                `).join("")}
            </div>

            <div id="ld-quiz-feedback"></div>

            <button
                type="button"
                id="ld-quiz-check"
                style="display:none"
            >
                Sprawdź odpowiedź →
            </button>

            <button
                type="button"
                id="ld-quiz-next"
                style="display:none"
            >
                Następne pytanie →
            </button>

        </div>
    `;

    let selectedIndex = null;
    const checkBtn = document.getElementById("ld-quiz-check");
    const nextBtn = document.getElementById("ld-quiz-next");

    area.querySelectorAll("[data-quiz-answer]").forEach(button => {
        button.addEventListener("click", () => {
            if (ldQuizAnswered) return;

            selectedIndex = Number(button.dataset.quizAnswer);

            area.querySelectorAll("[data-quiz-answer]").forEach(b => {
                b.classList.remove("selected");
            });

            button.classList.add("selected");
            checkBtn.style.display = "block";
        });
    });

    checkBtn.addEventListener("click", () => {
        if (ldQuizAnswered || selectedIndex === null) return;

        ldQuizAnswered = true;
        checkBtn.style.display = "none";

        const selectedAnswer = question.answers[selectedIndex];
        const correct = selectedAnswer === question.correct;

        if (correct) {
            ldQuizScore++;
        } else {
            ldQuizMistakes.push(question);
        }

        area.querySelectorAll("[data-quiz-answer]").forEach(answerButton => {
            const idx = Number(answerButton.dataset.quizAnswer);
            const answer = question.answers[idx];

            answerButton.disabled = true;
            answerButton.classList.remove("selected");

            if (answer === question.correct) {
                answerButton.classList.add("correct");
            } else if (idx === selectedIndex) {
                answerButton.classList.add("incorrect");
            }
        });

        document.getElementById("ld-quiz-feedback").innerHTML = correct
            ? `<p class="ld-quiz-correct">✓ Dobrze! Poprawna odpowiedź.</p>`
            : `<p class="ld-quiz-incorrect">
                ✕ Nie tym razem. Poprawna odpowiedź:
                ${ldSetsEscape(question.correct)}
            </p>`;

        nextBtn.style.display = "block";
    });

    nextBtn.addEventListener("click", () => {
        ldQuizIndex++;
        ldQuizAnswered = false;
        ldSetsRenderQuiz(set);
    });
}


function ldSetsFinishQuiz(set) {
    const area = document.getElementById("ld-set-work-area");
    if (!area) return;

    const total = ldQuizQuestions.length;
    const rawPercentage = total ? Math.round((ldQuizScore / total) * 100) : 0;

    if (!ldQuizIsReview) {
        ldQuizOriginalScore = ldQuizScore;
        ldQuizOriginalTotal = total;

        if (!Array.isArray(set.quizHistory)) {
            set.quizHistory = [];
        }

        set.quizHistory.push({
            date: new Date().toISOString(),
            score: ldQuizScore,
            total,
            percentage: rawPercentage
        });

        ldSetsSave();
    }

    const mistakesCount = ldQuizMistakes.length;
    const completedReview = ldQuizIsReview && mistakesCount === 0;
    const displayPercentage = completedReview ? 100 : rawPercentage;
    const displayScore = completedReview ? total : ldQuizScore;

    let zoneClass = "ld-zone-green";
    let icon = "🏆";
    let eyebrow = completedReview
        ? "WSZYSTKIE BŁĘDY POPRAWIONE"
        : ldQuizIsReview
            ? "RUNDA POPRAWKOWA"
            : "QUIZ ZAKOŃCZONY";
    let title = "Gratulacje! Świetna robota!";
    let description = "Wszystko idzie znakomicie. Tak trzymaj!";

    if (displayPercentage <= 40) {
        zoneClass = "ld-zone-red";
        icon = "💪";
        title = "Nie poddawaj się!";
        description = "Poćwicz jeszcze trochę — popraw błędy, a szybko opanujesz materiał!";
    } else if (displayPercentage < 70) {
        zoneClass = "ld-zone-orange";
        icon = "✨";
        title = "Całkiem nieźle!";
        description = "Jesteś w połowie drogi. Popraw błędy i dobij do zielonej strefy!";
    } else if (completedReview || displayPercentage === 100) {
        title = completedReview ? "Wszystkie błędy poprawione!" : "Perfekcyjnie! 100%!";
        description = completedReview
            ? "Świetna robota! Wszystkie błędne odpowiedzi zostały poprawione."
            : "Wszystkie odpowiedzi w quizie są poprawne. Mistrzostwo!";
    }

    area.innerHTML = `
        <div class="ld-flashcard-complete ${zoneClass}">

            <div class="ld-complete-icon">
                ${icon}
            </div>

            <div class="ld-complete-eyebrow">
                ${eyebrow}
            </div>

            <h2>${title}</h2>

            <p class="ld-complete-description">${description}</p>

            <div class="ld-complete-stats">
                <div>
                    <strong>${total}</strong>
                    <span>Wszystkie</span>
                </div>
                <div>
                    <strong>${displayScore}</strong>
                    <span>Poprawne</span>
                </div>
                <div>
                    <strong>${mistakesCount}</strong>
                    <span>Błędne</span>
                </div>
            </div>

            <div class="ld-complete-score">
                <div class="ld-complete-score-heading">
                    <span>Twój wynik</span>
                    <strong>${displayPercentage}%</strong>
                </div>
                <div class="ld-complete-score-track">
                    <span style="width: ${displayPercentage}%"></span>
                </div>
            </div>

            <div class="ld-complete-actions">
                ${mistakesCount > 0 ? `
                    <button type="button" id="ld-quiz-fix-mistakes">
                        Popraw błędy (${mistakesCount})
                    </button>
                ` : ""}

                <button type="button" id="ld-quiz-sets">
                    Wróć do wszystkich zestawów
                </button>
            </div>

        </div>
    `;

    // Konfetti odpala się tylko w strefie zielonej (70–100%)
    if (displayPercentage >= 70 && typeof ldSRSConfetti === "function") {
        ldSRSConfetti();
    }

    // Animowane odliczanie procentów od 0% do wyniku
    const scoreEl = area.querySelector(".ld-complete-score-heading strong");
    ldAnimatePercentage(scoreEl, displayPercentage);

    const fixButton = document.getElementById("ld-quiz-fix-mistakes");

    if (fixButton) {
        fixButton.addEventListener("click", () => {
            ldQuizQuestions = [...ldQuizMistakes];
            ldQuizMistakes = [];

            ldQuizIsReview = true;
            ldQuizIndex = 0;
            ldQuizScore = 0;
            ldQuizAnswered = false;

            ldSetsRenderQuiz(set);
        });
    }

    document.getElementById("ld-quiz-sets").addEventListener("click", () => {
        ldActiveSetId = null;
        ldSetMode = "library";
        ldFlashcardSession = null;
        ldFlashcardIndex = 0;
        ldFlashcardFlipped = false;

        ldSetsRenderLibrary();
    });
}



// ------------------------------------------
// URUCHOMIENIE MODUŁU
// ------------------------------------------

ldSetMode = "cards";
ldSetsPrepare();
window.ldReloadStudySets = function(){ try{ const f=JSON.parse(localStorage.getItem(ldSetsStorageKey)); if(Array.isArray(f)){ ldStudySets=f; if(typeof ldSetsRender==='function') ldSetsRender(); } }catch(e){} };


// ==========================================
// PALABRA – SYSTEM USTAWIEŃ
// ==========================================

const ldThemeStorageKey = "linguadesk-theme";
const ldAccentStorageKey = "linguadesk-accent";
const ldLanguageStorageKey = "linguadesk-language";

const ldThemeSelect = document.getElementById("setting-theme");
const ldAccentSelect = document.getElementById("setting-accent");
const ldLanguageSelect = document.getElementById("setting-language");
const ldGoalSelect = document.getElementById("setting-daily-goal");
const ldExportButton = document.getElementById("setting-export");
const ldResetButton = document.getElementById("setting-reset");

const ldAccentColors = {
    blue: "#5799e8",
    purple: "#9679dc",
    green: "#45b995",
    orange: "#e9a653"
};

// MOTYW

function ldApplyTheme(theme) {
    const selectedTheme = theme === "dark" ? "dark" : "light";

    document.documentElement.setAttribute(
        "data-theme",
        selectedTheme
    );

    localStorage.setItem(ldThemeStorageKey, selectedTheme);

    if (ldThemeSelect) {
        ldThemeSelect.value = selectedTheme;
    }
}

ldApplyTheme(
    localStorage.getItem(ldThemeStorageKey) || "light"
);

if (ldThemeSelect) {
    ldThemeSelect.addEventListener("change", () => {
        ldApplyTheme(ldThemeSelect.value);
    });
}

// KOLOR AKCENTU

function ldApplyAccent(accent) {
    const selectedAccent = ldAccentColors[accent]
        ? accent
        : "blue";

    const color = ldAccentColors[selectedAccent];
    

    document.documentElement.style.setProperty("--blue", color);
    
    document.documentElement.style.setProperty("--accent", color);
    document.documentElement.style.setProperty("--accent-soft",
        `color-mix(in srgb, ${color} 13%, transparent)`
    );

    document.documentElement.setAttribute(
        "data-accent",
        selectedAccent
    );

    localStorage.setItem(ldAccentStorageKey, selectedAccent);

    if (ldAccentSelect) {
        ldAccentSelect.value = selectedAccent;
    }
}

ldApplyAccent(
    localStorage.getItem(ldAccentStorageKey) || "blue"
);

if (ldAccentSelect) {
    ldAccentSelect.addEventListener("change", () => {
        const selected = ldAccentSelect.value;

        ldApplyAccent(selected);

        console.log("Wybrany akcent:", selected);
        console.log("Zapisany akcent:", localStorage.getItem(ldAccentStorageKey));
    });
}

// JĘZYK INTERFEJSU

const ldSavedLanguage =
    localStorage.getItem(ldLanguageStorageKey) || "pl";

if (ldLanguageSelect) {
    ldLanguageSelect.value = ldSavedLanguage;

    ldLanguageSelect.addEventListener("change", () => {
        localStorage.setItem(
            ldLanguageStorageKey,
            ldLanguageSelect.value
        );

        alert(
            "Zapisano preferowany język. Pełne tłumaczenie interfejsu dodamy w kolejnej aktualizacji."
        );
    });
}

// DZIENNY CEL NAUKI

if (ldGoalSelect) {
    ldGoalSelect.value = String(ldDailyGoal);

    ldGoalSelect.addEventListener("change", () => {
        ldDailyGoal = Number(ldGoalSelect.value);

        ldActivitySave();
        ldActivityRender();
    });
}

// EKSPORT DANYCH

if (ldExportButton) {
    ldExportButton.addEventListener("click", () => {
        const exportedData = {};

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);

            if (
                key &&
                key.toLowerCase().includes("linguadesk")
            ) {
                try {
                    exportedData[key] = JSON.parse(
                        localStorage.getItem(key)
                    );
                } catch {
                    exportedData[key] = localStorage.getItem(key);
                }
            }
        }

        const backup = {
            application: "Palabra",
            exportDate: new Date().toISOString(),
            data: exportedData
        };

        const file = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(file);
        const link = document.createElement("a");

        link.href = url;
        link.download = `linguadesk-backup-${new Date()
            .toISOString()
            .slice(0, 10)}.json`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    });
}

// RESET POSTĘPÓW

if (ldResetButton) {
    ldResetButton.addEventListener("click", () => {
        const confirmed = confirm(
            "Czy na pewno chcesz zresetować postępy nauki?\n\n" +
            "Usunięte zostaną:\n" +
            "• opanowane zagadnienia A1–C2\n" +
            "• historia dziennej aktywności\n" +
            "• seria dni nauki\n\n" +
            "Twoje zestawy, fiszki, notatki, wydarzenia i ustawienia pozostaną bez zmian."
        );

        if (!confirmed) return;

        localStorage.removeItem("linguadesk-learning-progress");
        localStorage.removeItem("linguadesk-learning-activity");

        location.reload();
    });
}

// ==========================================
// PALABRA – SYSTEM POWTÓREK SRS
// ==========================================

function ldSRSGetDueCards() {
    const now = Date.now();
    const dueCards = [];

    ldStudySets.forEach(set => {
        set.cards.forEach((card, index) => {
            if (
                !card.srsNextReview ||
                new Date(card.srsNextReview).getTime() <= now
            ) {
                dueCards.push({
                    setId: set.id,
                    setName: set.name,
                    cardIndex: index,
                    front: card.front,
                    back: card.back
                });
            }
        });
    });

    return dueCards;
}

function ldSRSGetStats() {
    const dueCards = ldSRSGetDueCards();

    return {
        due: dueCards.length,
        total: ldStudySets.reduce(
            (sum, set) => sum + set.cards.length,
            0
        )
    };
}


let ldFlashcardSession = null;

function ldFlashcardRate(set, cardIndex, known) {
    const session = ldFlashcardSession;
    const card = set.cards[cardIndex];

    if (!session || !card) return;

    session.results[cardIndex] = known;

    const now = new Date();

    card.known = known;
    card.srsLastReview = now.toISOString();

    if (known) {
        card.srsInterval = card.srsInterval
            ? Math.min(card.srsInterval * 2, 30)
            : 1;

        const nextReview = new Date(now);
        nextReview.setDate(
            nextReview.getDate() + card.srsInterval
        );

        card.srsNextReview = nextReview.toISOString();
    } else {
        card.srsInterval = 0;
        card.srsNextReview = now.toISOString();
    }

    ldSetsSave();

    const nextPosition = session.order.findIndex((index, position) => {
        return position > session.position &&
            session.results[index] === undefined;
    });

    if (nextPosition !== -1) {
        session.position = nextPosition;
    } else {
        const firstUnreviewed = session.order.findIndex(index => {
            return session.results[index] === undefined;
        });

        if (firstUnreviewed !== -1) {
            session.position = firstUnreviewed;
        } else {
            session.position = session.order.length;
            ldSetsRenderFlashcardComplete(set);
            return;
        }
    }

    ldFlashcardFlipped = false;
    ldSetsRenderFlashcard(set);
}
function ldSetsRenderFlashcardComplete(set) {
    const area = document.getElementById("ld-set-work-area");
    if (!area) return;

    const session = ldFlashcardSession;
    const results = Object.values(session.results);

    const total = results.length;
    const known = results.filter(Boolean).length;
    const missed = total - known;
    const percentage = total ? Math.round((known / total) * 100) : 0;

    let zoneClass = "ld-zone-green";
    let icon = "🏆";
    let title = "Gratulacje! Świetna robota!";
    let description = "Świetnie Ci poszło. Tak trzymaj!";

    if (percentage <= 40) {
        zoneClass = "ld-zone-red";
        icon = "💪";
        title = "Nie poddawaj się!";
        description = "Poćwicz jeszcze trochę — powtórz trudne fiszki, a szybko je zapamiętasz!";
    } else if (percentage < 70) {
        zoneClass = "ld-zone-orange";
        icon = "✨";
        title = "Całkiem nieźle!";
        description = "Jesteś na dobrej drodze. Jeszcze chwila powtórek i opanujesz cały zestaw!";
    } else if (percentage === 100) {
        title = "Perfekcyjnie! 100%!";
        description = "Wszystkie fiszki zostały opanowane. Tak trzymaj!";
    }

    area.innerHTML = `
        <div class="ld-flashcard-complete ${zoneClass}">

            <div class="ld-complete-icon">
                ${icon}
            </div>

            <div class="ld-complete-eyebrow">
                SESJA ZAKOŃCZONA
            </div>

            <h2>${title}</h2>

            <p class="ld-complete-description">${description}</p>

            <div class="ld-complete-stats">
                <div>
                    <strong>${total}</strong>
                    <span>Przerobione</span>
                </div>
                <div>
                    <strong>${known}</strong>
                    <span>Znam</span>
                </div>
                <div>
                    <strong>${missed}</strong>
                    <span>Do powtórki</span>
                </div>
            </div>

            <div class="ld-complete-score">
                <div class="ld-complete-score-heading">
                    <span>Twój wynik</span>
                    <strong>${percentage}%</strong>
                </div>
                <div class="ld-complete-score-track">
                    <span style="width: ${percentage}%"></span>
                </div>
            </div>

            <div class="ld-complete-actions">
                <button type="button" id="ld-complete-repeat">
                    Powtórz cały zestaw
                </button>

                ${missed > 0 ? `
                    <button type="button" id="ld-complete-missed">
                        Powtórz trudne fiszki (${missed})
                    </button>
                ` : ""}

                <button type="button" id="ld-complete-quiz">
                    Przejdź do quizu ABCD →
                </button>
            </div>

        </div>
    `;

    // Konfetti odpala się tylko w strefie zielonej (70–100%)
    if (percentage >= 70 && typeof ldSRSConfetti === "function") {
        ldSRSConfetti();
    }

    const scoreEl = area.querySelector(".ld-complete-score-heading strong");
    ldAnimatePercentage(scoreEl, percentage);

    document.getElementById("ld-complete-repeat").addEventListener("click", () => {
        ldFlashcardSession = {
            setId: String(set.id ?? set.name),
            order: set.cards.map((card, index) => index),
            position: 0,
            results: {}
        };

        ldFlashcardFlipped = false;
        ldSetsRenderFlashcard(set);
    });

    const missedButton = document.getElementById("ld-complete-missed");

    if (missedButton) {
        missedButton.addEventListener("click", () => {
            const missedIndexes = session.order.filter(index => {
                return session.results[index] === false;
            });

            ldFlashcardSession = {
                setId: String(set.id ?? set.name),
                order: missedIndexes,
                position: 0,
                results: {}
            };

            ldFlashcardFlipped = false;
            ldSetsRenderFlashcard(set);
        });
    }

    document.getElementById("ld-complete-quiz").addEventListener("click", () => {
        ldSetsStartQuiz(set);
    });
}

function ldSRSConfetti() {
    const oldConfetti = document.getElementById("ld-confetti-overlay");
    if (oldConfetti) oldConfetti.remove();

    const overlay = document.createElement("div");
    overlay.id = "ld-confetti-overlay";

    for (let i = 0; i < 90; i++) {
        const piece = document.createElement("span");

        piece.className = "ld-confetti-piece";
        piece.style.left = Math.random() * 100 + "%";
        piece.style.animationDelay = Math.random() * 1.5 + "s";
        piece.style.animationDuration = (2.5 + Math.random() * 2) + "s";
        piece.style.setProperty("--confetti-x", (Math.random() * 300 - 150) + "px");
        piece.style.setProperty("--confetti-rotation", (Math.random() * 1000) + "deg");

        overlay.appendChild(piece);
    }

    document.body.appendChild(overlay);

    setTimeout(() => {
        overlay.remove();
    }, 5500);
}

function ldAnimatePercentage(targetEl, finalValue, duration = 700) {
    if (!targetEl) return;
    const startTime = performance.now();

    function update(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        // Płynne zwalnianie pod koniec (ease-out)
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * finalValue);
        targetEl.textContent = current + "%";

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

let ldQuizMistakes = [];
let ldQuizIsReview = false;
let ldQuizOriginalScore = 0;
let ldQuizOriginalTotal = 0;

// ==========================================
// SŁÓWKO DNIA
// ==========================================

const ldDailyWords = {
    es: [
    {
        word: "Aprovechar",
        translation: "Wykorzystywać, korzystać z",
        part: "Czasownik",
        sentence: "Aprovecho el tiempo para estudiar.",
        sentenceTranslation: "Wykorzystuję czas na naukę."
    },
    {
        word: "Desafío",
        translation: "Wyzwanie",
        part: "Rzeczownik",
        sentence: "Este trabajo es un gran desafío.",
        sentenceTranslation: "Ta praca jest dużym wyzwaniem."
    },
    {
        word: "A menudo",
        translation: "Często",
        part: "Wyrażenie",
        sentence: "Voy a menudo al gimnasio.",
        sentenceTranslation: "Często chodzę na siłownię."
    },
    {
        word: "Aprovechable",
        translation: "Przydatny, możliwy do wykorzystania",
        part: "Przymiotnik",
        sentence: "Es una oportunidad aprovechable.",
        sentenceTranslation: "To okazja, którą warto wykorzystać."
    },
    {
        word: "Lograr",
        translation: "Osiągnąć, zdołać",
        part: "Czasownik",
        sentence: "Quiero lograr mis objetivos.",
        sentenceTranslation: "Chcę osiągnąć swoje cele."
    },
    {
        word: "Desarrollar",
        translation: "Rozwijać, opracowywać",
        part: "Czasownik",
        sentence: "Quiero desarrollar nuevas habilidades.",
        sentenceTranslation: "Chcę rozwijać nowe umiejętności."
    },
    {
        word: "Sin embargo",
        translation: "Jednak, mimo to",
        part: "Wyrażenie",
        sentence: "Estaba cansado; sin embargo, continuó trabajando.",
        sentenceTranslation: "Był zmęczony, jednak kontynuował pracę."
    },
    {
        word: "Entorno",
        translation: "Otoczenie, środowisko",
        part: "Rzeczownik",
        sentence: "Me gusta vivir en un entorno tranquilo.",
        sentenceTranslation: "Lubię mieszkać w spokojnym otoczeniu."
    },
    {
        word: "Averiguar",
        translation: "Dowiedzieć się, ustalić",
        part: "Czasownik",
        sentence: "Voy a averiguar qué ha pasado.",
        sentenceTranslation: "Dowiem się, co się stało."
    },
    {
        word: "Aunque",
        translation: "Chociaż, mimo że",
        part: "Spójnik",
        sentence: "Aunque llueve, voy a salir.",
        sentenceTranslation: "Chociaż pada, zamierzam wyjść."
    },
    {
        word: "Costumbre",
        translation: "Zwyczaj, przyzwyczajenie",
        part: "Rzeczownik",
        sentence: "Tengo la costumbre de leer antes de dormir.",
        sentenceTranslation: "Mam zwyczaj czytać przed snem."
    },
    {
        word: "Apenas",
        translation: "Ledwo, zaledwie",
        part: "Przysłówek",
        sentence: "Apenas tengo tiempo libre.",
        sentenceTranslation: "Mam zaledwie trochę wolnego czasu."
    },
    {
        word: "Conseguir",
        translation: "Zdobyć, uzyskać, zdołać",
        part: "Czasownik",
        sentence: "Finalmente conseguí el trabajo.",
        sentenceTranslation: "W końcu dostałem tę pracę."
    },
    {
        word: "A pesar de",
        translation: "Pomimo",
        part: "Wyrażenie",
        sentence: "A pesar de la lluvia, salimos.",
        sentenceTranslation: "Pomimo deszczu wyszliśmy."
    },
    {
        word: "Entregar",
        translation: "Dostarczyć, oddać",
        part: "Czasownik",
        sentence: "Tengo que entregar el proyecto mañana.",
        sentenceTranslation: "Muszę oddać projekt jutro."
    },
    {
        word: "Hallar",
        translation: "Odnaleźć, znaleźć",
        part: "Czasownik",
        sentence: "No puedo hallar una solución.",
        sentenceTranslation: "Nie mogę znaleźć rozwiązania."
    },
    {
        word: "Agradecer",
        translation: "Być wdzięcznym, dziękować",
        part: "Czasownik",
        sentence: "Quiero agradecerte tu ayuda.",
        sentenceTranslation: "Chcę podziękować ci za pomoc."
    },
    {
        word: "Mientras tanto",
        translation: "W międzyczasie",
        part: "Wyrażenie",
        sentence: "Puedes descansar mientras tanto.",
        sentenceTranslation: "W międzyczasie możesz odpocząć."
    },
    {
        word: "Logro",
        translation: "Osiągnięcie, sukces",
        part: "Rzeczownik",
        sentence: "Aprender un idioma es un gran logro.",
        sentenceTranslation: "Nauczenie się języka to duże osiągnięcie."
    },
    {
        word: "Evitar",
        translation: "Unikać, zapobiegać",
        part: "Czasownik",
        sentence: "Debemos evitar los errores.",
        sentenceTranslation: "Powinniśmy unikać błędów."
    },
    {
        word: "Agradable",
        translation: "Przyjemny, miły",
        part: "Przymiotnik",
        sentence: "Fue una conversación muy agradable.",
        sentenceTranslation: "To była bardzo przyjemna rozmowa."
    },
    {
        word: "En cambio",
        translation: "Natomiast, z kolei",
        part: "Wyrażenie",
        sentence: "Yo prefiero el té; él, en cambio, prefiere el café.",
        sentenceTranslation: "Ja wolę herbatę, natomiast on woli kawę."
    },
    {
        word: "Plantear",
        translation: "Przedstawić, zaproponować, postawić",
        part: "Czasownik",
        sentence: "Quiero plantear una nueva idea.",
        sentenceTranslation: "Chcę przedstawić nowy pomysł."
    },
    {
        word: "Aprovecharse",
        translation: "Wykorzystywać kogoś dla własnej korzyści",
        part: "Czasownik",
        sentence: "No debes aprovecharte de los demás.",
        sentenceTranslation: "Nie powinieneś wykorzystywać innych."
    },
    {
        word: "Desconocido",
        translation: "Nieznany, obcy",
        part: "Przymiotnik",
        sentence: "Llegamos a un lugar desconocido.",
        sentenceTranslation: "Dotarliśmy do nieznanego miejsca."
    },
    {
        word: "A largo plazo",
        translation: "W dłuższej perspektywie",
        part: "Wyrażenie",
        sentence: "Esta decisión será beneficiosa a largo plazo.",
        sentenceTranslation: "Ta decyzja będzie korzystna w dłuższej perspektywie."
    },
    {
        word: "Mejorar",
        translation: "Poprawiać, polepszać",
        part: "Czasownik",
        sentence: "Necesito mejorar mi pronunciación.",
        sentenceTranslation: "Muszę poprawić swoją wymowę."
    },
    {
        word: "Enfrentarse",
        translation: "Stawić czoła, zmierzyć się",
        part: "Czasownik",
        sentence: "Tenemos que enfrentarnos a los problemas.",
        sentenceTranslation: "Musimy stawić czoła problemom."
    },
    {
        word: "Afortunadamente",
        translation: "Na szczęście",
        part: "Przysłówek",
        sentence: "Afortunadamente, todo salió bien.",
        sentenceTranslation: "Na szczęście wszystko poszło dobrze."
    },
    {
        word: "Imprescindible",
        translation: "Niezbędny, konieczny",
        part: "Przymiotnik",
        sentence: "La paciencia es imprescindible para aprender.",
        sentenceTranslation: "Cierpliwość jest niezbędna do nauki."
    }
],

    en: [
    {
        word: "Opportunity",
        translation: "Możliwość, okazja",
        part: "Rzeczownik",
        sentence: "This is a great opportunity.",
        sentenceTranslation: "To świetna okazja."
    },
    {
        word: "Improve",
        translation: "Poprawiać, ulepszać",
        part: "Czasownik",
        sentence: "I want to improve my English.",
        sentenceTranslation: "Chcę poprawić swój angielski."
    },
    {
        word: "Although",
        translation: "Chociaż, mimo że",
        part: "Spójnik",
        sentence: "Although it was raining, we went out.",
        sentenceTranslation: "Chociaż padało, wyszliśmy."
    },
    {
        word: "Achieve",
        translation: "Osiągnąć, zrealizować",
        part: "Czasownik",
        sentence: "She worked hard to achieve her goals.",
        sentenceTranslation: "Ciężko pracowała, aby osiągnąć swoje cele."
    },
    {
        word: "Environment",
        translation: "Środowisko, otoczenie",
        part: "Rzeczownik",
        sentence: "We should protect the environment.",
        sentenceTranslation: "Powinniśmy chronić środowisko."
    },
    {
        word: "Reliable",
        translation: "Niezawodny, godny zaufania",
        part: "Przymiotnik",
        sentence: "He is a very reliable person.",
        sentenceTranslation: "On jest bardzo godną zaufania osobą."
    },
    {
        word: "Nevertheless",
        translation: "Niemniej jednak, mimo to",
        part: "Przysłówek",
        sentence: "It was difficult; nevertheless, we succeeded.",
        sentenceTranslation: "To było trudne, niemniej jednak odnieśliśmy sukces."
    },
    {
        word: "Consider",
        translation: "Rozważać, brać pod uwagę",
        part: "Czasownik",
        sentence: "You should consider all the options.",
        sentenceTranslation: "Powinieneś rozważyć wszystkie możliwości."
    },
    {
        word: "Confidence",
        translation: "Pewność siebie, zaufanie",
        part: "Rzeczownik",
        sentence: "Learning a language builds confidence.",
        sentenceTranslation: "Nauka języka buduje pewność siebie."
    },
    {
        word: "Eventually",
        translation: "Ostatecznie, w końcu",
        part: "Przysłówek",
        sentence: "Eventually, everything worked out.",
        sentenceTranslation: "Ostatecznie wszystko się udało."
    },
    {
        word: "Avoid",
        translation: "Unikać",
        part: "Czasownik",
        sentence: "Try to avoid making the same mistake.",
        sentenceTranslation: "Staraj się unikać popełniania tego samego błędu."
    },
    {
        word: "Challenge",
        translation: "Wyzwanie",
        part: "Rzeczownik",
        sentence: "Learning Italian is an exciting challenge.",
        sentenceTranslation: "Nauka włoskiego to ekscytujące wyzwanie."
    },
    {
        word: "Despite",
        translation: "Pomimo",
        part: "Przyimek",
        sentence: "Despite the rain, we went for a walk.",
        sentenceTranslation: "Pomimo deszczu poszliśmy na spacer."
    },
    {
        word: "Opportunity",
        translation: "Okazja, szansa",
        part: "Rzeczownik",
        sentence: "Don't miss this opportunity.",
        sentenceTranslation: "Nie przegap tej okazji."
    },
    {
        word: "Effort",
        translation: "Wysiłek, staranie",
        part: "Rzeczownik",
        sentence: "Success requires time and effort.",
        sentenceTranslation: "Sukces wymaga czasu i wysiłku."
    },
    {
        word: "Improve",
        translation: "Ulepszać, polepszać",
        part: "Czasownik",
        sentence: "Practice will improve your skills.",
        sentenceTranslation: "Ćwiczenia poprawią twoje umiejętności."
    },
    {
        word: "Achievable",
        translation: "Osiągalny, możliwy do zrealizowania",
        part: "Przymiotnik",
        sentence: "Your goal is achievable.",
        sentenceTranslation: "Twój cel jest osiągalny."
    },
    {
        word: "Willing",
        translation: "Chętny, skłonny",
        part: "Przymiotnik",
        sentence: "I am willing to learn something new.",
        sentenceTranslation: "Jestem chętny nauczyć się czegoś nowego."
    },
    {
        word: "Rather",
        translation: "Raczej, zamiast",
        part: "Przysłówek",
        sentence: "I would rather stay at home.",
        sentenceTranslation: "Wolałbym zostać w domu."
    },
    {
        word: "Knowledge",
        translation: "Wiedza",
        part: "Rzeczownik",
        sentence: "Knowledge comes with experience.",
        sentenceTranslation: "Wiedza przychodzi wraz z doświadczeniem."
    },
    {
        word: "Require",
        translation: "Wymagać",
        part: "Czasownik",
        sentence: "This task requires concentration.",
        sentenceTranslation: "To zadanie wymaga skupienia."
    },
    {
        word: "Relationship",
        translation: "Relacja, związek",
        part: "Rzeczownik",
        sentence: "They have a good relationship.",
        sentenceTranslation: "Mają dobrą relację."
    },
    {
        word: "In addition",
        translation: "Ponadto, dodatkowo",
        part: "Wyrażenie",
        sentence: "In addition, we need more time.",
        sentenceTranslation: "Ponadto potrzebujemy więcej czasu."
    },
    {
        word: "Aware",
        translation: "Świadomy, zdający sobie sprawę",
        part: "Przymiotnik",
        sentence: "Are you aware of the risks?",
        sentenceTranslation: "Czy zdajesz sobie sprawę z ryzyka?"
    },
    {
        word: "Benefit",
        translation: "Korzyść, przynosić korzyść",
        part: "Rzeczownik / czasownik",
        sentence: "Regular exercise has many benefits.",
        sentenceTranslation: "Regularne ćwiczenia mają wiele korzyści."
    },
    {
        word: "Concern",
        translation: "Obawa, dotyczyć",
        part: "Rzeczownik / czasownik",
        sentence: "This issue concerns everyone.",
        sentenceTranslation: "Ta kwestia dotyczy wszystkich."
    },
    {
        word: "Develop",
        translation: "Rozwijać",
        part: "Czasownik",
        sentence: "Children develop new skills quickly.",
        sentenceTranslation: "Dzieci szybko rozwijają nowe umiejętności."
    },
    {
        word: "Fortunately",
        translation: "Na szczęście",
        part: "Przysłówek",
        sentence: "Fortunately, nobody was hurt.",
        sentenceTranslation: "Na szczęście nikomu nic się nie stało."
    },
    {
        word: "Essential",
        translation: "Niezbędny, podstawowy",
        part: "Przymiotnik",
        sentence: "Good communication is essential.",
        sentenceTranslation: "Dobra komunikacja jest niezbędna."
    },
    {
        word: "Instead",
        translation: "Zamiast tego",
        part: "Przysłówek",
        sentence: "We stayed home instead of going out.",
        sentenceTranslation: "Zostaliśmy w domu zamiast wychodzić."
    }
],

    it: [
    {
        word: "Raggiungere",
        translation: "Osiągnąć, dotrzeć",
        part: "Czasownik",
        sentence: "Voglio raggiungere i miei obiettivi.",
        sentenceTranslation: "Chcę osiągnąć swoje cele."
    },
    {
        word: "Occasione",
        translation: "Okazja, sposobność",
        part: "Rzeczownik",
        sentence: "È una buona occasione per imparare.",
        sentenceTranslation: "To dobra okazja do nauki."
    },
    {
        word: "Sviluppare",
        translation: "Rozwijać",
        part: "Czasownik",
        sentence: "Vorrei sviluppare nuove competenze.",
        sentenceTranslation: "Chciałbym rozwijać nowe umiejętności."
    },
    {
        word: "Consapevole",
        translation: "Świadomy",
        part: "Przymiotnik",
        sentence: "Sono consapevole delle difficoltà.",
        sentenceTranslation: "Jestem świadomy trudności."
    },
    {
        word: "Nonostante",
        translation: "Pomimo, mimo że",
        part: "Przyimek / spójnik",
        sentence: "Nonostante la pioggia, siamo usciti.",
        sentenceTranslation: "Pomimo deszczu wyszliśmy."
    },
    {
        word: "Migliorare",
        translation: "Poprawiać, ulepszać",
        part: "Czasownik",
        sentence: "Devo migliorare il mio italiano.",
        sentenceTranslation: "Muszę poprawić mój włoski."
    },
    {
        word: "Traguardo",
        translation: "Cel, osiągnięcie",
        part: "Rzeczownik",
        sentence: "La laurea è un grande traguardo.",
        sentenceTranslation: "Ukończenie studiów to wielkie osiągnięcie."
    },
    {
        word: "Abitudine",
        translation: "Przyzwyczajenie, nawyk",
        part: "Rzeczownik",
        sentence: "Ho l'abitudine di leggere ogni sera.",
        sentenceTranslation: "Mam zwyczaj czytać każdego wieczoru."
    },
    {
        word: "Affrontare",
        translation: "Stawić czoła, zmierzyć się",
        part: "Czasownik",
        sentence: "Dobbiamo affrontare il problema.",
        sentenceTranslation: "Musimy zmierzyć się z problemem."
    },
    {
        word: "Comunque",
        translation: "W każdym razie, mimo wszystko",
        part: "Przysłówek",
        sentence: "Comunque, grazie per il tuo aiuto.",
        sentenceTranslation: "W każdym razie dziękuję za twoją pomoc."
    },
    {
        word: "Impegno",
        translation: "Zaangażowanie, wysiłek",
        part: "Rzeczownik",
        sentence: "Il successo richiede impegno.",
        sentenceTranslation: "Sukces wymaga zaangażowania."
    },
    {
        word: "Evitare",
        translation: "Unikać",
        part: "Czasownik",
        sentence: "Cerco di evitare gli errori.",
        sentenceTranslation: "Staram się unikać błędów."
    },
    {
        word: "Affidabile",
        translation: "Godny zaufania, niezawodny",
        part: "Przymiotnik",
        sentence: "È una persona molto affidabile.",
        sentenceTranslation: "To osoba godna dużego zaufania."
    },
    {
        word: "Inoltre",
        translation: "Ponadto, dodatkowo",
        part: "Przysłówek",
        sentence: "Inoltre, dobbiamo risparmiare tempo.",
        sentenceTranslation: "Ponadto musimy oszczędzać czas."
    },
    {
        word: "Scoprire",
        translation: "Odkrywać, dowiedzieć się",
        part: "Czasownik",
        sentence: "Vorrei scoprire nuovi posti.",
        sentenceTranslation: "Chciałbym odkrywać nowe miejsca."
    },
    {
        word: "Esperienza",
        translation: "Doświadczenie",
        part: "Rzeczownik",
        sentence: "È stata un'esperienza interessante.",
        sentenceTranslation: "To było interesujące doświadczenie."
    },
    {
        word: "Riuscire",
        translation: "Zdołać, udać się",
        part: "Czasownik",
        sentence: "Spero di riuscire a finire in tempo.",
        sentenceTranslation: "Mam nadzieję, że uda mi się skończyć na czas."
    },
    {
        word: "Scegliere",
        translation: "Wybierać",
        part: "Czasownik",
        sentence: "Devi scegliere con attenzione.",
        sentenceTranslation: "Musisz wybierać uważnie."
    },
    {
        word: "Vantaggio",
        translation: "Zaleta, korzyść",
        part: "Rzeczownik",
        sentence: "Conoscere le lingue è un vantaggio.",
        sentenceTranslation: "Znajomość języków to zaleta."
    },
    {
        word: "Non appena",
        translation: "Gdy tylko, jak tylko",
        part: "Wyrażenie",
        sentence: "Ti chiamerò non appena arrivo.",
        sentenceTranslation: "Zadzwonię do ciebie, jak tylko dotrę."
    },
    {
        word: "Rinunciare",
        translation: "Rezygnować, poddawać się",
        part: "Czasownik",
        sentence: "Non voglio rinunciare ai miei sogni.",
        sentenceTranslation: "Nie chcę rezygnować ze swoich marzeń."
    },
    {
        word: "Comportamento",
        translation: "Zachowanie, postępowanie",
        part: "Rzeczownik",
        sentence: "Il suo comportamento è cambiato.",
        sentenceTranslation: "Jego zachowanie się zmieniło."
    },
    {
        word: "Piuttosto",
        translation: "Raczej, zamiast",
        part: "Przysłówek",
        sentence: "Preferisco camminare piuttosto che guidare.",
        sentenceTranslation: "Wolę spacerować, zamiast jechać samochodem."
    },
    {
        word: "Accorgersi",
        translation: "Zauważyć, zorientować się",
        part: "Czasownik",
        sentence: "Mi sono accorto del problema.",
        sentenceTranslation: "Zauważyłem problem."
    },
    {
        word: "Necessario",
        translation: "Konieczny, niezbędny",
        part: "Przymiotnik",
        sentence: "È necessario studiare regolarmente.",
        sentenceTranslation: "Konieczna jest regularna nauka."
    },
    {
        word: "A disposizione",
        translation: "Do dyspozycji",
        part: "Wyrażenie",
        sentence: "Sono sempre a tua disposizione.",
        sentenceTranslation: "Zawsze jestem do twojej dyspozycji."
    },
    {
        word: "Rendere",
        translation: "Sprawiać, czynić, oddawać",
        part: "Czasownik",
        sentence: "La pratica rende tutto più facile.",
        sentenceTranslation: "Praktyka sprawia, że wszystko staje się łatwiejsze."
    },
    {
        word: "Nonostante tutto",
        translation: "Pomimo wszystko",
        part: "Wyrażenie",
        sentence: "Nonostante tutto, non ho perso la speranza.",
        sentenceTranslation: "Pomimo wszystko nie straciłem nadziei."
    },
    {
        word: "Occuparsi",
        translation: "Zajmować się",
        part: "Czasownik",
        sentence: "Mi occupo dell'organizzazione.",
        sentenceTranslation: "Zajmuję się organizacją."
    },
    {
        word: "Fondamentale",
        translation: "Podstawowy, kluczowy",
        part: "Przymiotnik",
        sentence: "La comunicazione è fondamentale.",
        sentenceTranslation: "Komunikacja jest kluczowa."
    }
],

    de: [
    {
        word: "Erfahrung",
        translation: "Doświadczenie",
        part: "Rzeczownik",
        sentence: "Das war eine interessante Erfahrung.",
        sentenceTranslation: "To było interesujące doświadczenie."
    },
    {
        word: "Entwickeln",
        translation: "Rozwijać, opracowywać",
        part: "Czasownik",
        sentence: "Ich möchte meine Fähigkeiten entwickeln.",
        sentenceTranslation: "Chcę rozwijać swoje umiejętności."
    },
    {
        word: "Möglichkeit",
        translation: "Możliwość",
        part: "Rzeczownik",
        sentence: "Das ist eine gute Möglichkeit.",
        sentenceTranslation: "To dobra możliwość."
    },
    {
        word: "Erreichen",
        translation: "Osiągnąć, dotrzeć",
        part: "Czasownik",
        sentence: "Ich möchte meine Ziele erreichen.",
        sentenceTranslation: "Chcę osiągnąć swoje cele."
    },
    {
        word: "Trotzdem",
        translation: "Mimo to, jednak",
        part: "Przysłówek",
        sentence: "Es regnet, trotzdem gehen wir spazieren.",
        sentenceTranslation: "Pada deszcz, mimo to idziemy na spacer."
    },
    {
        word: "Zuverlässig",
        translation: "Niezawodny, godny zaufania",
        part: "Przymiotnik",
        sentence: "Er ist ein zuverlässiger Freund.",
        sentenceTranslation: "On jest niezawodnym przyjacielem."
    },
    {
        word: "Vermeiden",
        translation: "Unikać",
        part: "Czasownik",
        sentence: "Wir sollten unnötige Fehler vermeiden.",
        sentenceTranslation: "Powinniśmy unikać niepotrzebnych błędów."
    },
    {
        word: "Umgebung",
        translation: "Otoczenie, okolica",
        part: "Rzeczownik",
        sentence: "Ich wohne in einer ruhigen Umgebung.",
        sentenceTranslation: "Mieszkam w spokojnej okolicy."
    },
    {
        word: "Herausforderung",
        translation: "Wyzwanie",
        part: "Rzeczownik",
        sentence: "Die neue Arbeit ist eine Herausforderung.",
        sentenceTranslation: "Nowa praca jest wyzwaniem."
    },
    {
        word: "Sich bemühen",
        translation: "Starać się, dokładać starań",
        part: "Czasownik",
        sentence: "Ich bemühe mich, jeden Tag zu lernen.",
        sentenceTranslation: "Staram się uczyć każdego dnia."
    },
    {
        word: "Entscheidung",
        translation: "Decyzja",
        part: "Rzeczownik",
        sentence: "Das war eine schwierige Entscheidung.",
        sentenceTranslation: "To była trudna decyzja."
    },
    {
        word: "Verbessern",
        translation: "Poprawiać, ulepszać",
        part: "Czasownik",
        sentence: "Ich möchte mein Deutsch verbessern.",
        sentenceTranslation: "Chcę poprawić swój niemiecki."
    },
    {
        word: "Allerdings",
        translation: "Jednakże, wprawdzie",
        part: "Przysłówek",
        sentence: "Das ist allerdings nicht einfach.",
        sentenceTranslation: "To jednak nie jest łatwe."
    },
    {
        word: "Vorteil",
        translation: "Zaleta, korzyść",
        part: "Rzeczownik",
        sentence: "Sprachenlernen hat viele Vorteile.",
        sentenceTranslation: "Nauka języków ma wiele zalet."
    },
    {
        word: "Verantwortung",
        translation: "Odpowiedzialność",
        part: "Rzeczownik",
        sentence: "Jeder trägt Verantwortung für sein Handeln.",
        sentenceTranslation: "Każdy ponosi odpowiedzialność za swoje działania."
    },
    {
        word: "Erfolgreich",
        translation: "Skuteczny, odnoszący sukcesy",
        part: "Przymiotnik",
        sentence: "Sie ist in ihrem Beruf sehr erfolgreich.",
        sentenceTranslation: "Ona odnosi duże sukcesy w swoim zawodzie."
    },
    {
        word: "Zusammenhang",
        translation: "Związek, kontekst",
        part: "Rzeczownik",
        sentence: "Ich verstehe den Zusammenhang nicht.",
        sentenceTranslation: "Nie rozumiem tego związku."
    },
    {
        word: "Außerdem",
        translation: "Poza tym, ponadto",
        part: "Przysłówek",
        sentence: "Außerdem brauchen wir mehr Zeit.",
        sentenceTranslation: "Poza tym potrzebujemy więcej czasu."
    },
    {
        word: "Bemerken",
        translation: "Zauważyć, spostrzec",
        part: "Czasownik",
        sentence: "Hast du die Veränderung bemerkt?",
        sentenceTranslation: "Czy zauważyłeś zmianę?"
    },
    {
        word: "Geduldig",
        translation: "Cierpliwy",
        part: "Przymiotnik",
        sentence: "Man muss beim Lernen geduldig sein.",
        sentenceTranslation: "Podczas nauki trzeba być cierpliwym."
    },
    {
        word: "Sich entscheiden",
        translation: "Decydować się, podejmować decyzję",
        part: "Czasownik",
        sentence: "Ich kann mich nicht entscheiden.",
        sentenceTranslation: "Nie mogę się zdecydować."
    },
    {
        word: "Ziel",
        translation: "Cel",
        part: "Rzeczownik",
        sentence: "Mein Ziel ist es, fließend Deutsch zu sprechen.",
        sentenceTranslation: "Moim celem jest płynnie mówić po niemiecku."
    },
    {
        word: "Notwendig",
        translation: "Konieczny, niezbędny",
        part: "Przymiotnik",
        sentence: "Regelmäßiges Üben ist notwendig.",
        sentenceTranslation: "Regularne ćwiczenie jest konieczne."
    },
    {
        word: "Sich kümmern um",
        translation: "Zajmować się, troszczyć się o",
        part: "Czasownik",
        sentence: "Ich kümmere mich um die Organisation.",
        sentenceTranslation: "Zajmuję się organizacją."
    },
    {
        word: "Ergebnis",
        translation: "Wynik, rezultat",
        part: "Rzeczownik",
        sentence: "Das Ergebnis war besser als erwartet.",
        sentenceTranslation: "Wynik był lepszy, niż oczekiwano."
    },
    {
        word: "Stattdessen",
        translation: "Zamiast tego",
        part: "Przysłówek",
        sentence: "Ich wollte ausgehen, stattdessen blieb ich zu Hause.",
        sentenceTranslation: "Chciałem wyjść, zamiast tego zostałem w domu."
    },
    {
        word: "Wahrscheinlich",
        translation: "Prawdopodobnie",
        part: "Przysłówek",
        sentence: "Wahrscheinlich kommen wir morgen zurück.",
        sentenceTranslation: "Prawdopodobnie wrócimy jutro."
    },
    {
        word: "Beitragen",
        translation: "Przyczyniać się, wnosić wkład",
        part: "Czasownik",
        sentence: "Jeder kann zum Erfolg beitragen.",
        sentenceTranslation: "Każdy może przyczynić się do sukcesu."
    },
    {
        word: "Unabhängig",
        translation: "Niezależny",
        part: "Przymiotnik",
        sentence: "Sie möchte finanziell unabhängig sein.",
        sentenceTranslation: "Ona chce być niezależna finansowo."
    },
    {
        word: "Voraussetzung",
        translation: "Warunek, wymaganie wstępne",
        part: "Rzeczownik",
        sentence: "Gute Kenntnisse sind eine wichtige Voraussetzung.",
        sentenceTranslation: "Dobra znajomość jest ważnym warunkiem."
    }
],

   fr: [
    {
        word: "Réussir",
        translation: "Odnieść sukces, udać się",
        part: "Czasownik",
        sentence: "Je veux réussir mes examens.",
        sentenceTranslation: "Chcę zdać egzaminy."
    },
    {
        word: "Pourtant",
        translation: "Jednak, mimo to",
        part: "Przysłówek",
        sentence: "Il est fatigué, pourtant il continue.",
        sentenceTranslation: "Jest zmęczony, jednak kontynuuje."
    },
    {
        word: "Améliorer",
        translation: "Poprawiać, ulepszać",
        part: "Czasownik",
        sentence: "Je voudrais améliorer mon français.",
        sentenceTranslation: "Chciałbym poprawić mój francuski."
    },
    {
        word: "Environnement",
        translation: "Środowisko, otoczenie",
        part: "Rzeczownik",
        sentence: "Nous devons protéger l'environnement.",
        sentenceTranslation: "Musimy chronić środowisko."
    },
    {
        word: "Atteindre",
        translation: "Osiągnąć, dotrzeć do",
        part: "Czasownik",
        sentence: "Elle veut atteindre ses objectifs.",
        sentenceTranslation: "Ona chce osiągnąć swoje cele."
    },
    {
        word: "Pourtant",
        translation: "Jednak, mimo to",
        part: "Przysłówek",
        sentence: "Il pleut, pourtant nous sortons.",
        sentenceTranslation: "Pada deszcz, mimo to wychodzimy."
    },
    {
        word: "Défi",
        translation: "Wyzwanie",
        part: "Rzeczownik",
        sentence: "Apprendre une langue est un défi.",
        sentenceTranslation: "Nauka języka jest wyzwaniem."
    },
    {
        word: "Fiable",
        translation: "Godny zaufania, niezawodny",
        part: "Przymiotnik",
        sentence: "C'est une personne très fiable.",
        sentenceTranslation: "To osoba godna zaufania."
    },
    {
        word: "Éviter",
        translation: "Unikać",
        part: "Czasownik",
        sentence: "Il faut éviter les erreurs.",
        sentenceTranslation: "Trzeba unikać błędów."
    },
    {
        word: "En revanche",
        translation: "Natomiast, z kolei",
        part: "Wyrażenie",
        sentence: "J'aime le thé. En revanche, il préfère le café.",
        sentenceTranslation: "Lubię herbatę. Natomiast on woli kawę."
    },
    {
        word: "Expérience",
        translation: "Doświadczenie",
        part: "Rzeczownik",
        sentence: "C'était une expérience intéressante.",
        sentenceTranslation: "To było interesujące doświadczenie."
    },
    {
        word: "S'améliorer",
        translation: "Poprawiać się, doskonalić się",
        part: "Czasownik",
        sentence: "Je veux m'améliorer chaque jour.",
        sentenceTranslation: "Chcę doskonalić się każdego dnia."
    },
    {
        word: "Malgré",
        translation: "Pomimo",
        part: "Przyimek",
        sentence: "Malgré la pluie, nous sommes sortis.",
        sentenceTranslation: "Pomimo deszczu wyszliśmy."
    },
    {
        word: "Comportement",
        translation: "Zachowanie, postępowanie",
        part: "Rzeczownik",
        sentence: "Son comportement a changé.",
        sentenceTranslation: "Jego zachowanie się zmieniło."
    },
    {
        word: "D'ailleurs",
        translation: "Poza tym, zresztą",
        part: "Przysłówek",
        sentence: "D'ailleurs, j'ai une autre idée.",
        sentenceTranslation: "Poza tym mam jeszcze jeden pomysł."
    },
    {
        word: "Soutenir",
        translation: "Wspierać, podtrzymywać",
        part: "Czasownik",
        sentence: "Mes amis me soutiennent toujours.",
        sentenceTranslation: "Moi przyjaciele zawsze mnie wspierają."
    },
    {
        word: "Avantage",
        translation: "Zaleta, korzyść",
        part: "Rzeczownik",
        sentence: "Parler plusieurs langues est un avantage.",
        sentenceTranslation: "Mówienie w kilku językach jest zaletą."
    },
    {
        word: "Pourtant",
        translation: "Mimo to, jednak",
        part: "Przysłówek",
        sentence: "Elle était malade, pourtant elle est venue.",
        sentenceTranslation: "Była chora, mimo to przyszła."
    },
    {
        word: "S'efforcer",
        translation: "Starać się, dokładać starań",
        part: "Czasownik",
        sentence: "Je m'efforce de parler français chaque jour.",
        sentenceTranslation: "Staram się mówić po francusku każdego dnia."
    },
    {
        word: "Indispensable",
        translation: "Niezbędny, konieczny",
        part: "Przymiotnik",
        sentence: "La patience est indispensable.",
        sentenceTranslation: "Cierpliwość jest niezbędna."
    },
    {
        word: "Se rendre compte",
        translation: "Zdać sobie sprawę, uświadomić sobie",
        part: "Wyrażenie",
        sentence: "Je me rends compte de mon erreur.",
        sentenceTranslation: "Zdaję sobie sprawę ze swojego błędu."
    },
    {
        word: "Progrès",
        translation: "Postęp",
        part: "Rzeczownik",
        sentence: "Tu as fait beaucoup de progrès.",
        sentenceTranslation: "Zrobiłeś duże postępy."
    },
    {
        word: "En effet",
        translation: "Rzeczywiście, faktycznie",
        part: "Wyrażenie",
        sentence: "En effet, cette solution est meilleure.",
        sentenceTranslation: "Rzeczywiście, to rozwiązanie jest lepsze."
    },
    {
        word: "Approfondir",
        translation: "Pogłębiać, zgłębiać",
        part: "Czasownik",
        sentence: "Je voudrais approfondir mes connaissances.",
        sentenceTranslation: "Chciałbym pogłębić swoją wiedzę."
    },
    {
        word: "Confiance",
        translation: "Zaufanie, pewność siebie",
        part: "Rzeczownik",
        sentence: "Il faut avoir confiance en soi.",
        sentenceTranslation: "Trzeba wierzyć w siebie."
    },
    {
        word: "Désormais",
        translation: "Odtąd, od teraz",
        part: "Przysłówek",
        sentence: "Désormais, je vais étudier régulièrement.",
        sentenceTranslation: "Odtąd będę uczyć się regularnie."
    },
    {
        word: "Se débrouiller",
        translation: "Radzić sobie",
        part: "Czasownik",
        sentence: "Elle sait se débrouiller seule.",
        sentenceTranslation: "Ona potrafi radzić sobie sama."
    },
    {
        word: "Enjeu",
        translation: "Stawka, istotna kwestia",
        part: "Rzeczownik",
        sentence: "L'éducation est un enjeu important.",
        sentenceTranslation: "Edukacja jest ważną kwestią."
    },
    {
        word: "Toutefois",
        translation: "Niemniej jednak, jednakże",
        part: "Przysłówek",
        sentence: "Le travail est difficile, toutefois intéressant.",
        sentenceTranslation: "Praca jest trudna, niemniej jednak interesująca."
    },
    {
        word: "Épanouissement",
        translation: "Spełnienie, rozwój osobisty",
        part: "Rzeczownik",
        sentence: "Le sport contribue à mon épanouissement.",
        sentenceTranslation: "Sport przyczynia się do mojego rozwoju."
    }
],
};

const ldDailyWordStorageKey = "linguadesk-daily-word-saved";

function ldDailyWordGetDate() {
    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

function ldDailyWordGetTodayIndex(words, dateString) {
    const [year, month, day] = dateString.split("-").map(Number);

    const date = Date.UTC(year, month - 1, day);
    const start = Date.UTC(2026, 0, 1);

    const dayNumber = Math.floor(
        (date - start) / 86400000
    );

    return ((dayNumber % words.length) + words.length) % words.length;
}

function ldDailyWordGetSaved() {
    try {
        return JSON.parse(
            localStorage.getItem(ldDailyWordStorageKey)
        ) || [];
    } catch {
        return [];
    }
}

function ldDailyWordSave() {
    localStorage.setItem(
        ldDailyWordStorageKey,
        JSON.stringify(ldDailyWordGetSaved())
    );
}

function ldDailyWordRender() {
    const languageSelect = document.getElementById("daily-word-language");

    if (!languageSelect) return;

    const language = languageSelect.value;
    const words = ldDailyWords[language];

    if (!words || !words.length) return;

    const today = ldDailyWordGetDate();
    const index = ldDailyWordGetTodayIndex(words, today);
    const word = words[index];

    document.getElementById("daily-word-date").textContent =
        new Date().toLocaleDateString("pl-PL", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("daily-word-name").textContent = word.word;
    document.getElementById("daily-word-translation").textContent = word.translation;
    document.getElementById("daily-word-part").textContent = word.part;
    document.getElementById("daily-word-sentence").textContent = word.sentence;
    document.getElementById("daily-word-sentence-translation").textContent =
        word.sentenceTranslation;

    const saved = ldDailyWordGetSaved();

    const isSaved = saved.some(item =>
        item.language === language &&
        item.date === today &&
        item.word === word.word
    );

    const bookmark = document.getElementById("daily-word-bookmark");

    bookmark.classList.toggle("saved", isSaved);
    bookmark.title = isSaved ? "Usuń z zapisanych" : "Zapisz słówko";
    bookmark.setAttribute(
        "aria-label",
        isSaved ? "Usuń z zapisanych" : "Zapisz słówko"
    );

    ldDailyWordRenderSaved();
}

function ldDailyWordRenderSaved() {
    const container = document.getElementById("daily-word-saved");

    if (!container) return;

    const saved = ldDailyWordGetSaved();

    if (!saved.length) {
        container.innerHTML = `
            <div class="surface-card">
                <p>Nie masz jeszcze zapisanych słówek.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = saved.map((item, index) => `
        <div class="surface-card">
            <span class="small-label">${item.languageName}</span>
            <h3>${item.word}</h3>
            <p>${item.translation}</p>
            <button
                type="button"
                class="secondary-button"
                data-remove-daily-word="${index}"
            >
                Usuń z zapisanych
            </button>
        </div>
    `).join("");

    container.querySelectorAll("[data-remove-daily-word]").forEach(button => {
        button.addEventListener("click", () => {
            const index = Number(button.dataset.removeDailyWord);
            const updated = ldDailyWordGetSaved();

            updated.splice(index, 1);

            localStorage.setItem(
                ldDailyWordStorageKey,
                JSON.stringify(updated)
            );

            ldDailyWordRender();
        });
    });
}

function ldDailyWordToggleBookmark() {
    const languageSelect = document.getElementById("daily-word-language");

    if (!languageSelect) return;

    const language = languageSelect.value;
    const words = ldDailyWords[language];
    const today = ldDailyWordGetDate();
    const index = ldDailyWordGetTodayIndex(words, today);
    const word = words[index];

    const languageNames = {
        es: "Hiszpański",
        en: "Angielski",
        it: "Włoski",
        de: "Niemiecki",
        fr: "Francuski"
    };

    const saved = ldDailyWordGetSaved();

    const existingIndex = saved.findIndex(item =>
        item.language === language &&
        item.date === today &&
        item.word === word.word
    );

    if (existingIndex >= 0) {
        saved.splice(existingIndex, 1);
    } else {
        saved.unshift({
            language,
            languageName: languageNames[language],
            date: today,
            word: word.word,
            translation: word.translation
        });
    }

    localStorage.setItem(
        ldDailyWordStorageKey,
        JSON.stringify(saved)
    );

    ldDailyWordRender();
}

const ldDailyWordLanguageSelect =
    document.getElementById("daily-word-language");

if (ldDailyWordLanguageSelect) {
    ldDailyWordLanguageSelect.addEventListener("change", ldDailyWordRender);

    document.getElementById("daily-word-bookmark")
        .addEventListener("click", ldDailyWordToggleBookmark);

    ldDailyWordRender();
}

// Automatyczna aktualizacja po północy
let ldDailyWordCurrentDate = ldDailyWordGetDate();

function ldDailyWordCheckDate() {
    const newDate = ldDailyWordGetDate();

    if (newDate !== ldDailyWordCurrentDate) {
        ldDailyWordCurrentDate = newDate;
        ldDailyWordRender();
    }
}

setInterval(ldDailyWordCheckDate, 30000);

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        ldDailyWordCheckDate();
    }
});


// ==========================================
// ĆWICZENIA – UZUPEŁNIANIE LUK
// ==========================================


function ldExercisePrepare() {
    // UZUPEŁNIANIE LUK
    const buttons = document.querySelectorAll('[data-exercise="gaps"]');

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            ldExerciseRenderSetup();
        });
    });

    // FISZKI – PRZEJŚCIE DO MOICH ZESTAWÓW
    const flashcards = document.querySelectorAll('[data-exercise="flashcards"]');

    flashcards.forEach(button => {
        button.addEventListener("click", () => {
            showPage("sets");
        });
    });
}



function ldExerciseRenderSetup() {
    const workspace = document.getElementById("ld-exercise-workspace");

    if (!workspace) return;

    let selectedLanguage = "es";
    let selectedLevel = "A1";

    const languages = [
        { id: "es", name: "Hiszpański", flag: "🇪🇸" },
        { id: "en", name: "Angielski", flag: "🇬🇧" },
        { id: "it", name: "Włoski", flag: "🇮🇹" },
        { id: "de", name: "Niemiecki", flag: "🇩🇪" },
        { id: "fr", name: "Francuski", flag: "🇫🇷" }
    ];

    const levels = [
        { id: "A1", name: "Początkujący" },
        { id: "A2", name: "Podstawowy" },
        { id: "B1", name: "Średnio zaawansowany" },
        { id: "B2", name: "Wyższy średnio zaawansowany" },
        { id: "C1", name: "Zaawansowany" },
        { id: "C2", name: "Biegły" }
    ];

    workspace.innerHTML = `
        <div class="surface-card ld-exercise-setup ld-setup-modern">

            <div class="ld-setup-top">
                <span class="small-label">UZUPEŁNIANIE LUK</span>
                <h2>Przygotuj się do ćwiczenia</h2>
                <p>Wybierz język i poziom, od którego chcesz zacząć.</p>
            </div>

            <div class="ld-setup-section">
                <div class="ld-setup-section-heading">
                    <h3>Wybierz język</h3>
                    <span>Język nauki</span>
                </div>

                <div class="ld-language-options">
                    ${languages.map(language => `
                        <button
                            type="button"
                            class="ld-language-option ${language.id === selectedLanguage ? "is-selected" : ""}"
                            data-language="${language.id}"
                        >
                            <span class="ld-language-flag">${language.flag}</span>
                            <span class="ld-language-name">${language.name}</span>
                            <span class="ld-option-check">✓</span>
                        </button>
                    `).join("")}
                </div>
            </div>

            <div class="ld-setup-section">
                <div class="ld-setup-section-heading">
                    <h3>Wybierz poziom</h3>
                    <span>Poziom zaawansowania</span>
                </div>

                <div class="ld-level-options">
                    ${levels.map(level => `
                        <button
                            type="button"
                            class="ld-level-option ${level.id === selectedLevel ? "is-selected" : ""}"
                            data-level="${level.id}"
                        >
                            <strong>${level.id}</strong>
                            <span>${level.name}</span>
                        </button>
                    `).join("")}
                </div>
            </div>

            <div class="ld-setup-summary">
                <div>
                    <span class="ld-summary-label">Twój trening</span>
                    <strong id="ld-setup-summary-language">🇪🇸 Hiszpański · A1</strong>
                </div>
                
            </div>

            <button type="button" class="primary-button ld-setup-start" id="ld-exercise-start">
                Rozpocznij ćwiczenie
                <span>→</span>
            </button>

        </div>
    `;

    const languageButtons = workspace.querySelectorAll("[data-language]");
    const levelButtons = workspace.querySelectorAll("[data-level]");
    const summary = document.getElementById("ld-setup-summary-language");

    function updateSummary() {
        const language = languages.find(item => item.id === selectedLanguage);

        summary.textContent = `${language.flag} ${language.name} · ${selectedLevel}`;
    }

    languageButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedLanguage = button.dataset.language;

            languageButtons.forEach(item => {
                item.classList.toggle(
                    "is-selected",
                    item.dataset.language === selectedLanguage
                );
            });

            updateSummary();
        });
    });

    levelButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedLevel = button.dataset.level;

            levelButtons.forEach(item => {
                item.classList.toggle(
                    "is-selected",
                    item.dataset.level === selectedLevel
                );
            });

            updateSummary();
        });
    });

    document.getElementById("ld-exercise-start").addEventListener("click", () => {
        ldExerciseStart(selectedLanguage, selectedLevel);
    });

    workspace.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}





function ldExerciseStart(language, level) {
    const workspace = document.getElementById("ld-exercise-workspace");

    const exercises = {
        es: {
            
A1: [
    { sentence: "Yo ___ estudiante.", verb: "ser", answer: "soy", translation: "Jestem studentem." },
    { sentence: "Tú ___ de España.", verb: "ser", answer: "eres", translation: "Jesteś z Hiszpanii." },
    { sentence: "Ella ___ profesora.", verb: "ser", answer: "es", translation: "Ona jest nauczycielką." },
    { sentence: "Nosotros ___ amigos.", verb: "ser", answer: "somos", translation: "Jesteśmy przyjaciółmi." },
    { sentence: "Vosotros ___ estudiantes.", verb: "ser", answer: "sois", translation: "Jesteście studentami." },
    { sentence: "Ellos ___ hermanos.", verb: "ser", answer: "son", translation: "Oni są rodzeństwem." },
    { sentence: "Yo ___ en Madrid.", verb: "vivir", answer: "vivo", translation: "Mieszkam w Madrycie." },
    { sentence: "Mi madre ___ en Barcelona.", verb: "vivir", answer: "vive", translation: "Moja mama mieszka w Barcelonie." },
    { sentence: "Nosotros ___ en Polonia.", verb: "vivir", answer: "vivimos", translation: "Mieszkamy w Polsce." },
    { sentence: "¿Dónde ___ tú?", verb: "vivir", answer: "vives", translation: "Gdzie mieszkasz?" },

    { sentence: "Yo ___ español.", verb: "hablar", answer: "hablo", translation: "Mówię po hiszpańsku." },
    { sentence: "Tú ___ inglés muy bien.", verb: "hablar", answer: "hablas", translation: "Mówisz bardzo dobrze po angielsku." },
    { sentence: "Mi padre ___ francés.", verb: "hablar", answer: "habla", translation: "Mój tata mówi po francusku." },
    { sentence: "Nosotros ___ italiano.", verb: "hablar", answer: "hablamos", translation: "Mówimy po włosku." },
    { sentence: "Ellas ___ alemán.", verb: "hablar", answer: "hablan", translation: "One mówią po niemiecku." },
    { sentence: "Yo ___ en una oficina.", verb: "trabajar", answer: "trabajo", translation: "Pracuję w biurze." },
    { sentence: "Mi hermano ___ en un restaurante.", verb: "trabajar", answer: "trabaja", translation: "Mój brat pracuje w restauracji." },
    { sentence: "Nosotros ___ mucho.", verb: "estudiar", answer: "estudiamos", translation: "Dużo się uczymy." },
    { sentence: "Ella ___ medicina.", verb: "estudiar", answer: "estudia", translation: "Ona studiuje medycynę." },
    { sentence: "¿Qué ___ vosotros?", verb: "estudiar", answer: "estudiáis", translation: "Czego się uczycie?" },

    { sentence: "Yo ___ un hermano.", verb: "tener", answer: "tengo", translation: "Mam brata." },
    { sentence: "Tú ___ dos perros.", verb: "tener", answer: "tienes", translation: "Masz dwa psy." },
    { sentence: "Ella ___ una hermana.", verb: "tener", answer: "tiene", translation: "Ona ma siostrę." },
    { sentence: "Nosotros ___ una casa.", verb: "tener", answer: "tenemos", translation: "Mamy dom." },
    { sentence: "Ellos ___ tres hijos.", verb: "tener", answer: "tienen", translation: "Oni mają troje dzieci." },
    { sentence: "Yo ___ dieciocho años.", verb: "tener", answer: "tengo", translation: "Mam osiemnaście lat." },
    { sentence: "Mi hermana ___ veinte años.", verb: "tener", answer: "tiene", translation: "Moja siostra ma dwadzieścia lat." },
    { sentence: "¿Cuántos años ___ tú?", verb: "tener", answer: "tienes", translation: "Ile masz lat?" },
    { sentence: "Nosotros ___ hambre.", verb: "tener", answer: "tenemos", translation: "Jesteśmy głodni." },
    { sentence: "Ellos ___ sed.", verb: "tener", answer: "tienen", translation: "Oni są spragnieni." },

    { sentence: "Yo ___ en casa.", verb: "estar", answer: "estoy", translation: "Jestem w domu." },
    { sentence: "Tú ___ cansado.", verb: "estar", answer: "estás", translation: "Jesteś zmęczony." },
    { sentence: "Mi madre ___ en el trabajo.", verb: "estar", answer: "está", translation: "Moja mama jest w pracy." },
    { sentence: "Nosotros ___ aquí.", verb: "estar", answer: "estamos", translation: "Jesteśmy tutaj." },
    { sentence: "Ellos ___ en Madrid.", verb: "estar", answer: "están", translation: "Oni są w Madrycie." },
    { sentence: "La puerta ___ abierta.", verb: "estar", answer: "está", translation: "Drzwi są otwarte." },
    { sentence: "Yo ___ contento.", verb: "estar", answer: "estoy", translation: "Jestem zadowolony." },
    { sentence: "¿Dónde ___ el baño?", verb: "estar", answer: "está", translation: "Gdzie jest łazienka?" },
    { sentence: "Mis amigos ___ ocupados.", verb: "estar", answer: "están", translation: "Moi przyjaciele są zajęci." },
    { sentence: "Nosotros ___ preparados.", verb: "estar", answer: "estamos", translation: "Jesteśmy przygotowani." },

    { sentence: "Yo ___ agua.", verb: "beber", answer: "bebo", translation: "Piję wodę." },
    { sentence: "Ella ___ café por la mañana.", verb: "beber", answer: "bebe", translation: "Ona pije kawę rano." },
    { sentence: "Nosotros ___ zumo.", verb: "beber", answer: "bebemos", translation: "Pijemy sok." },
    { sentence: "Tú ___ leche.", verb: "beber", answer: "bebes", translation: "Pijesz mleko." },
    { sentence: "Ellos ___ té.", verb: "beber", answer: "beben", translation: "Oni piją herbatę." },
    { sentence: "Yo ___ una manzana.", verb: "comer", answer: "como", translation: "Jem jabłko." },
    { sentence: "Mi padre ___ pescado.", verb: "comer", answer: "come", translation: "Mój tata je rybę." },
    { sentence: "Nosotros ___ en casa.", verb: "comer", answer: "comemos", translation: "Jemy w domu." },
    { sentence: "¿Qué ___ tú?", verb: "comer", answer: "comes", translation: "Co jesz?" },
    { sentence: "Ellas ___ ensalada.", verb: "comer", answer: "comen", translation: "One jedzą sałatkę." },

    { sentence: "Yo ___ un libro.", verb: "leer", answer: "leo", translation: "Czytam książkę." },
    { sentence: "Tú ___ el periódico.", verb: "leer", answer: "lees", translation: "Czytasz gazetę." },
    { sentence: "Mi hermana ___ una revista.", verb: "leer", answer: "lee", translation: "Moja siostra czyta czasopismo." },
    { sentence: "Nosotros ___ en clase.", verb: "escribir", answer: "escribimos", translation: "Piszemy na lekcji." },
    { sentence: "Yo ___ un correo electrónico.", verb: "escribir", answer: "escribo", translation: "Piszę wiadomość e-mail." },
    { sentence: "Ellos ___ cartas.", verb: "escribir", answer: "escriben", translation: "Oni piszą listy." },
    { sentence: "Tú ___ la televisión.", verb: "ver", answer: "ves", translation: "Oglądasz telewizję." },
    { sentence: "Yo ___ una película.", verb: "ver", answer: "veo", translation: "Oglądam film." },
    { sentence: "Nosotros ___ el partido.", verb: "ver", answer: "vemos", translation: "Oglądamy mecz." },
    { sentence: "Ella ___ a sus amigos.", verb: "ver", answer: "ve", translation: "Ona widzi swoich przyjaciół." },

    { sentence: "Yo ___ al colegio.", verb: "ir", answer: "voy", translation: "Idę do szkoły." },
    { sentence: "Tú ___ al trabajo.", verb: "ir", answer: "vas", translation: "Idziesz do pracy." },
    { sentence: "Ella ___ al supermercado.", verb: "ir", answer: "va", translation: "Ona idzie do supermarketu." },
    { sentence: "Nosotros ___ al cine.", verb: "ir", answer: "vamos", translation: "Idziemy do kina." },
    { sentence: "Ellos ___ a la playa.", verb: "ir", answer: "van", translation: "Oni idą na plażę." },
    { sentence: "Yo ___ música todos los días.", verb: "escuchar", answer: "escucho", translation: "Słucham muzyki każdego dnia." },
    { sentence: "Ella ___ la radio.", verb: "escuchar", answer: "escucha", translation: "Ona słucha radia." },
    { sentence: "Nosotros ___ música española.", verb: "escuchar", answer: "escuchamos", translation: "Słuchamy hiszpańskiej muzyki." },
    { sentence: "Tú ___ muy rápido.", verb: "correr", answer: "corres", translation: "Biegasz bardzo szybko." },
    { sentence: "Ellos ___ en el parque.", verb: "correr", answer: "corren", translation: "Oni biegają w parku." },

    { sentence: "A mí me ___ el chocolate.", verb: "gustar", answer: "gusta", translation: "Lubię czekoladę." },
    { sentence: "A ti te ___ los animales.", verb: "gustar", answer: "gustan", translation: "Lubisz zwierzęta." },
    { sentence: "A ella le ___ bailar.", verb: "gustar", answer: "gusta", translation: "Ona lubi tańczyć." },
    { sentence: "A nosotros nos ___ las películas.", verb: "gustar", answer: "gustan", translation: "Lubimy filmy." },
    { sentence: "A ellos les ___ el fútbol.", verb: "gustar", answer: "gusta", translation: "Oni lubią piłkę nożną." },
    { sentence: "No me ___ el café.", verb: "gustar", answer: "gusta", translation: "Nie lubię kawy." },
    { sentence: "¿Te ___ viajar?", verb: "gustar", answer: "gusta", translation: "Czy lubisz podróżować?" },
    { sentence: "A mi madre le ___ las flores.", verb: "gustar", answer: "gustan", translation: "Moja mama lubi kwiaty." },
    { sentence: "Nos ___ mucho la música.", verb: "encantar", answer: "encanta", translation: "Uwielbiamy muzykę." },
    { sentence: "Les ___ los deportes.", verb: "encantar", answer: "encantan", translation: "Oni uwielbiają sport." },

    { sentence: "Tengo ___ coche rojo.", verb: "un", answer: "un", translation: "Mam czerwony samochód." },
    { sentence: "Ella tiene ___ casa grande.", verb: "una", answer: "una", translation: "Ona ma duży dom." },
    { sentence: "___ libro está en la mesa.", verb: "el", answer: "el", translation: "Książka jest na stole." },
    { sentence: "___ profesora es simpática.", verb: "la", answer: "la", translation: "Nauczycielka jest sympatyczna." },
    { sentence: "Tengo ___ amigos españoles.", verb: "unos", answer: "unos", translation: "Mam kilku hiszpańskich przyjaciół." },
    { sentence: "Vivo ___ Madrid.", verb: "en", answer: "en", translation: "Mieszkam w Madrycie." },
    { sentence: "El libro está ___ la mesa.", verb: "sobre", answer: "sobre", translation: "Książka jest na stole." },
    { sentence: "Voy ___ la escuela.", verb: "a", answer: "a", translation: "Idę do szkoły." },
    { sentence: "Este regalo es ___ ti.", verb: "para", answer: "para", translation: "Ten prezent jest dla ciebie." },
    { sentence: "El banco está ___ el supermercado y la farmacia.", verb: "entre", answer: "entre", translation: "Bank znajduje się między supermarketem a apteką." }
],
                
A2: [
    { sentence: "Ayer ___ al cine con mis amigos.", verb: "ir", answer: "fui", translation: "Wczoraj poszedłem do kina z przyjaciółmi." },
    { sentence: "El sábado pasado ___ una película interesante.", verb: "ver", answer: "vi", translation: "W zeszłą sobotę obejrzałem interesujący film." },
    { sentence: "Anoche nosotros ___ en un restaurante.", verb: "cenar", answer: "cenamos", translation: "Wczoraj wieczorem zjedliśmy kolację w restauracji." },
    { sentence: "La semana pasada ___ a mi abuela.", verb: "visitar", answer: "visité", translation: "W zeszłym tygodniu odwiedziłem babcię." },
    { sentence: "Ayer mis padres ___ tarde.", verb: "llegar", answer: "llegaron", translation: "Wczoraj moi rodzice przyjechali późno." },
    { sentence: "El año pasado ___ a España.", verb: "viajar", answer: "viajé", translation: "W zeszłym roku podróżowałem do Hiszpanii." },
    { sentence: "¿Dónde ___ tus llaves?", verb: "poner", answer: "pusiste", translation: "Gdzie położyłeś swoje klucze?" },
    { sentence: "Mi hermano ___ un coche nuevo.", verb: "comprar", answer: "compró", translation: "Mój brat kupił nowy samochód." },
    { sentence: "Nosotros ___ mucho durante las vacaciones.", verb: "caminar", answer: "caminamos", translation: "Dużo chodziliśmy podczas wakacji." },
    { sentence: "Ellos ___ tarde a la fiesta.", verb: "venir", answer: "vinieron", translation: "Oni przyszli późno na imprezę." },

    { sentence: "Cuando era pequeño, ___ al fútbol todos los días.", verb: "jugar", answer: "jugaba", translation: "Kiedy byłem mały, grałem w piłkę nożną każdego dnia." },
    { sentence: "Antes mi familia ___ en una casa pequeña.", verb: "vivir", answer: "vivía", translation: "Wcześniej moja rodzina mieszkała w małym domu." },
    { sentence: "De niño, siempre ___ dibujos animados.", verb: "ver", answer: "veía", translation: "Jako dziecko zawsze oglądałem bajki." },
    { sentence: "Mi abuelo ___ historias muy interesantes.", verb: "contar", answer: "contaba", translation: "Mój dziadek opowiadał bardzo ciekawe historie." },
    { sentence: "Antes nosotros ___ cerca del colegio.", verb: "vivir", answer: "vivíamos", translation: "Wcześniej mieszkaliśmy blisko szkoły." },
    { sentence: "Cuando tenía diez años, ___ mucho.", verb: "leer", answer: "leía", translation: "Kiedy miałem dziesięć lat, dużo czytałem." },
    { sentence: "Mi madre siempre ___ café por la mañana.", verb: "beber", answer: "bebía", translation: "Moja mama zawsze piła kawę rano." },
    { sentence: "Los domingos mis padres ___ en casa.", verb: "descansar", answer: "descansaban", translation: "W niedziele moi rodzice odpoczywali w domu." },
    { sentence: "Antes no me ___ las verduras.", verb: "gustar", answer: "gustaban", translation: "Wcześniej nie lubiłem warzyw." },
    { sentence: "De pequeño, ___ miedo a la oscuridad.", verb: "tener", answer: "tenía", translation: "Jako dziecko bałem się ciemności." },

    { sentence: "Mañana ___ a estudiar en la biblioteca.", verb: "ir", answer: "voy", translation: "Jutro będę się uczyć w bibliotece." },
    { sentence: "Esta tarde nosotros ___ a cocinar juntos.", verb: "ir", answer: "vamos", translation: "Dziś po południu będziemy razem gotować." },
    { sentence: "El próximo verano ___ a viajar a Italia.", verb: "ir", answer: "voy", translation: "Przyszłego lata zamierzam podróżować do Włoch." },
    { sentence: "Mis amigos ___ a jugar al fútbol mañana.", verb: "ir", answer: "van", translation: "Moi przyjaciele jutro będą grać w piłkę nożną." },
    { sentence: "¿Qué ___ a hacer este fin de semana?", verb: "ir", answer: "vas", translation: "Co zamierzasz robić w ten weekend?" },
    { sentence: "Nosotros ___ a visitar a nuestros abuelos.", verb: "ir", answer: "vamos", translation: "Zamierzamy odwiedzić naszych dziadków." },
    { sentence: "Ella ___ a aprender francés.", verb: "ir", answer: "va", translation: "Ona zamierza nauczyć się francuskiego." },
    { sentence: "Esta noche ___ a ver una película.", verb: "ir", answer: "voy", translation: "Dziś wieczorem zamierzam obejrzeć film." },
    { sentence: "¿Vosotros ___ a salir esta noche?", verb: "ir", answer: "vais", translation: "Czy zamierzacie wyjść dziś wieczorem?" },
    { sentence: "Mi hermano ___ a cambiar de trabajo.", verb: "ir", answer: "va", translation: "Mój brat zamierza zmienić pracę." },

    { sentence: "Esta semana ___ mucho trabajo.", verb: "tener", answer: "he tenido", translation: "W tym tygodniu miałem dużo pracy." },
    { sentence: "Hoy ___ tres cafés.", verb: "beber", answer: "he bebido", translation: "Dzisiaj wypiłem trzy kawy." },
    { sentence: "¿___ alguna vez en Madrid?", verb: "estar", answer: "has estado", translation: "Czy kiedykolwiek byłeś w Madrycie?" },
    { sentence: "Este año nosotros ___ mucho.", verb: "viajar", answer: "hemos viajado", translation: "W tym roku dużo podróżowaliśmy." },
    { sentence: "Nunca ___ comida japonesa.", verb: "probar", answer: "he probado", translation: "Nigdy nie próbowałem japońskiego jedzenia." },
    { sentence: "Mi hermana todavía no ___ la noticia.", verb: "leer", answer: "ha leído", translation: "Moja siostra jeszcze nie przeczytała wiadomości." },
    { sentence: "¿Ya ___ los deberes?", verb: "hacer", answer: "has hecho", translation: "Czy już odrobiłeś pracę domową?" },
    { sentence: "Hoy mis amigos ___ muy temprano.", verb: "levantarse", answer: "se han levantado", translation: "Dzisiaj moi przyjaciele wstali bardzo wcześnie." },
    { sentence: "Esta mañana ___ el desayuno.", verb: "preparar", answer: "he preparado", translation: "Dziś rano przygotowałem śniadanie." },
    { sentence: "Últimamente ___ mucho español.", verb: "practicar", answer: "he practicado", translation: "Ostatnio dużo ćwiczyłem hiszpański." },

    { sentence: "No tengo ___ dinero para comprarlo.", verb: "suficiente", answer: "suficiente", translation: "Nie mam wystarczająco dużo pieniędzy, żeby to kupić." },
    { sentence: "Esta ciudad es ___ grande que mi pueblo.", verb: "más", answer: "más", translation: "To miasto jest większe niż moja miejscowość." },
    { sentence: "Mi hermano es ___ alto que yo.", verb: "más", answer: "más", translation: "Mój brat jest wyższy ode mnie." },
    { sentence: "Este ejercicio es ___ difícil que el anterior.", verb: "menos", answer: "menos", translation: "To ćwiczenie jest mniej trudne niż poprzednie." },
    { sentence: "María es la ___ estudiante de la clase.", verb: "mejor", answer: "mejor", translation: "Maria jest najlepszą uczennicą w klasie." },
    { sentence: "Este restaurante es ___ caro que aquel.", verb: "menos", answer: "menos", translation: "Ta restauracja jest tańsza niż tamta." },
    { sentence: "Hoy hace ___ frío que ayer.", verb: "menos", answer: "menos", translation: "Dzisiaj jest mniej zimno niż wczoraj." },
    { sentence: "Es el día ___ feliz de mi vida.", verb: "más", answer: "más", translation: "To najszczęśliwszy dzień w moim życiu." },
    { sentence: "Mi coche es tan rápido ___ el tuyo.", verb: "como", answer: "como", translation: "Mój samochód jest tak szybki jak twój." },
    { sentence: "Este hotel es ___ que el otro.", verb: "peor", answer: "peor", translation: "Ten hotel jest gorszy od tamtego." },

    { sentence: "Voy al supermercado ___ comprar leche.", verb: "para", answer: "para", translation: "Idę do supermarketu, żeby kupić mleko." },
    { sentence: "Este regalo es ___ mi hermana.", verb: "para", answer: "para", translation: "Ten prezent jest dla mojej siostry." },
    { sentence: "Gracias ___ tu ayuda.", verb: "por", answer: "por", translation: "Dziękuję za twoją pomoc." },
    { sentence: "Caminamos ___ el parque.", verb: "por", answer: "por", translation: "Spacerujemy po parku." },
    { sentence: "Estudio español ___ trabajar en España.", verb: "para", answer: "para", translation: "Uczę się hiszpańskiego, żeby pracować w Hiszpanii." },
    { sentence: "Tengo que terminar el trabajo ___ mañana.", verb: "para", answer: "para", translation: "Muszę skończyć pracę do jutra." },
    { sentence: "Compré este libro ___ diez euros.", verb: "por", answer: "por", translation: "Kupiłem tę książkę za dziesięć euro." },
    { sentence: "Salimos ___ la puerta principal.", verb: "por", answer: "por", translation: "Wychodzimy głównymi drzwiami." },
    { sentence: "Necesito estudiar ___ el examen.", verb: "para", answer: "para", translation: "Muszę uczyć się do egzaminu." },
    { sentence: "Este autobús pasa ___ el centro.", verb: "por", answer: "por", translation: "Ten autobus przejeżdża przez centrum." },

    { sentence: "¿Puedes ___ la ventana?", verb: "abrir", answer: "abrir", translation: "Czy możesz otworzyć okno?" },
    { sentence: "Tengo que ___ mis deberes.", verb: "hacer", answer: "hacer", translation: "Muszę odrobić pracę domową." },
    { sentence: "Quiero ___ una mesa para dos.", verb: "reservar", answer: "reservar", translation: "Chcę zarezerwować stolik dla dwóch osób." },
    { sentence: "Es importante ___ suficiente agua.", verb: "beber", answer: "beber", translation: "Ważne jest, żeby pić wystarczająco dużo wody." },
    { sentence: "Prefiero ___ en casa esta noche.", verb: "quedarse", answer: "quedarme", translation: "Wolę zostać dziś wieczorem w domu." },
    { sentence: "¿Sabes ___ cocinar?", verb: "poder", answer: "poder", translation: "Czy umiesz gotować?" },
    { sentence: "No puedo ___ contigo mañana.", verb: "salir", answer: "salir", translation: "Nie mogę jutro z tobą wyjść." },
    { sentence: "Me gustaría ___ otro idioma.", verb: "aprender", answer: "aprender", translation: "Chciałbym nauczyć się innego języka." },
    { sentence: "Antes de ___, apaga la luz.", verb: "salir", answer: "salir", translation: "Przed wyjściem zgaś światło." },
    { sentence: "Después de ___, siempre me ducho.", verb: "correr", answer: "correr", translation: "Po bieganiu zawsze biorę prysznic." },

    { sentence: "Me duele ___ cabeza.", verb: "la", answer: "la", translation: "Boli mnie głowa." },
    { sentence: "Ayer ___ enfermo y me quedé en casa.", verb: "estar", answer: "estuve", translation: "Wczoraj byłem chory i zostałem w domu." },
    { sentence: "Mi hermana se ___ a las siete.", verb: "levantarse", answer: "levantó", translation: "Moja siostra wstała o siódmej." },
    { sentence: "Nosotros ___ tarde ayer.", verb: "acostarse", answer: "nos acostamos", translation: "Wczoraj położyliśmy się spać późno." },
    { sentence: "¿Qué ___ cuando te llamé?", verb: "hacer", answer: "hacías", translation: "Co robiłeś, kiedy do ciebie zadzwoniłem?" },
    { sentence: "Mientras yo cocinaba, mi hermano ___ la televisión.", verb: "ver", answer: "veía", translation: "Podczas gdy gotowałem, mój brat oglądał telewizję." },
    { sentence: "Cuando llegamos, la tienda ya ___.", verb: "cerrar", answer: "había cerrado", translation: "Kiedy dotarliśmy, sklep był już zamknięty." },
    { sentence: "No fui a trabajar porque ___ cansado.", verb: "estar", answer: "estaba", translation: "Nie poszedłem do pracy, ponieważ byłem zmęczony." },
    { sentence: "¿A qué hora ___ ayer?", verb: "levantarse", answer: "te levantaste", translation: "O której wstałeś wczoraj?" },
    { sentence: "Mis amigos me ___ una sorpresa.", verb: "dar", answer: "dieron", translation: "Moi przyjaciele sprawili mi niespodziankę." }
],

            
            B1: [
                { sentence: "Si tuviera más tiempo, ___ otro idioma.", verb: "aprender", answer: "aprendería", translation: "Gdybym miał więcej czasu, nauczyłbym się innego języka." },
                { sentence: "Si ganara la lotería, ___ una casa.", verb: "comprar", answer: "compraría", translation: "Gdybym wygrał na loterii, kupiłbym dom." },
                { sentence: "Si vivieras en España, ___ más español.", verb: "practicar", answer: "practicarías", translation: "Gdybyś mieszkał w Hiszpanii, ćwiczyłbyś więcej hiszpańskiego." },
                { sentence: "Yo que tú, no ___ ese trabajo.", verb: "aceptar", answer: "aceptaría", translation: "Na twoim miejscu nie przyjąłbym tej pracy." },
                { sentence: "Nosotros ___ más a menudo si viviéramos cerca.", verb: "vernos", answer: "nos veríamos", translation: "Spotykalibyśmy się częściej, gdybyśmy mieszkali blisko." },
                { sentence: "¿Qué ___ en mi situación?", verb: "hacer", answer: "harías", translation: "Co zrobiłbyś na moim miejscu?" },
                { sentence: "Mis padres ___ una casa más grande si pudieran.", verb: "comprar", answer: "comprarían", translation: "Moi rodzice kupiliby większy dom, gdyby mogli." },
                { sentence: "Si no lloviera, ___ a caminar.", verb: "salir", answer: "saldríamos", translation: "Gdyby nie padało, wyszlibyśmy na spacer." },
                { sentence: "Creo que él ___ un buen profesor.", verb: "ser", answer: "sería", translation: "Myślę, że byłby dobrym nauczycielem." },
                { sentence: "Me ___ viajar por Sudamérica.", verb: "gustar", answer: "gustaría", translation: "Chciałbym podróżować po Ameryce Południowej." },

                { sentence: "Espero que tú ___ pronto.", verb: "venir", answer: "vengas", translation: "Mam nadzieję, że wkrótce przyjdziesz." },
                { sentence: "Quiero que mis amigos ___ conmigo.", verb: "venir", answer: "vengan", translation: "Chcę, żeby moi przyjaciele przyszli ze mną." },
                { sentence: "Es importante que nosotros ___ juntos.", verb: "trabajar", answer: "trabajemos", translation: "Ważne jest, żebyśmy pracowali razem." },
                { sentence: "Dudo que ella ___ la respuesta.", verb: "saber", answer: "sepa", translation: "Wątpię, żeby znała odpowiedź." },
                { sentence: "No creo que ellos ___ razón.", verb: "tener", answer: "tengan", translation: "Nie sądzę, żeby mieli rację." },
                { sentence: "Ojalá que mañana ___ buen tiempo.", verb: "hacer", answer: "haga", translation: "Oby jutro była ładna pogoda." },
                { sentence: "Prefiero que tú ___ la verdad.", verb: "decir", answer: "digas", translation: "Wolę, żebyś powiedział prawdę." },
                { sentence: "Es posible que nosotros ___ tarde.", verb: "llegar", answer: "lleguemos", translation: "Możliwe, że dotrzemy późno." },
                { sentence: "Te recomiendo que ___ más agua.", verb: "beber", answer: "bebas", translation: "Polecam ci pić więcej wody." },
                { sentence: "No es seguro que él ___ mañana.", verb: "poder", answer: "pueda", translation: "Nie jest pewne, czy będzie mógł jutro." },

                { sentence: "Cuando ___ a casa, llámame.", verb: "llegar", answer: "llegues", translation: "Kiedy dotrzesz do domu, zadzwoń do mnie." },
                { sentence: "Te llamaré en cuanto ___ del trabajo.", verb: "salir", answer: "salgas", translation: "Zadzwonię do ciebie, gdy tylko wyjdziesz z pracy." },
                { sentence: "No salgas hasta que yo te ___.", verb: "decir", answer: "diga", translation: "Nie wychodź, dopóki ci nie powiem." },
                { sentence: "Voy a esperarte hasta que ___.", verb: "volver", answer: "vuelvas", translation: "Będę na ciebie czekać, aż wrócisz." },
                { sentence: "Cuando tenga tiempo, te ___.", verb: "visitar", answer: "visitaré", translation: "Kiedy będę miał czas, odwiedzę cię." },
                { sentence: "Antes de que ___, quiero hablar contigo.", verb: "irte", answer: "te vayas", translation: "Zanim odejdziesz, chcę z tobą porozmawiać." },
                { sentence: "En cuanto ___ la noticia, te avisaré.", verb: "saber", answer: "sepa", translation: "Gdy tylko dowiem się wiadomości, dam ci znać." },
                { sentence: "Aunque ___ cansado, iré a la fiesta.", verb: "estar", answer: "esté", translation: "Nawet jeśli będę zmęczony, pójdę na imprezę." },
                { sentence: "No creo que ___ mañana.", verb: "llover", answer: "llueva", translation: "Nie sądzę, żeby jutro padało." },
                { sentence: "Busco un piso que ___ cerca del centro.", verb: "estar", answer: "esté", translation: "Szukam mieszkania, które znajduje się blisko centrum." },

                { sentence: "Cuando era niño, ___ al fútbol cada tarde.", verb: "jugar", answer: "jugaba", translation: "Kiedy byłem dzieckiem, grałem w piłkę każdego popołudnia." },
                { sentence: "Ayer, mientras ___, sonó el teléfono.", verb: "estudiar", answer: "estudiaba", translation: "Wczoraj, kiedy się uczyłem, zadzwonił telefon." },
                { sentence: "De repente, alguien ___ la puerta.", verb: "abrir", answer: "abrió", translation: "Nagle ktoś otworzył drzwi." },
                { sentence: "Antes nosotros ___ cerca de la playa.", verb: "vivir", answer: "vivíamos", translation: "Wcześniej mieszkaliśmy blisko plaży." },
                { sentence: "El domingo pasado ___ a mis primos.", verb: "visitar", answer: "visité", translation: "W zeszłą niedzielę odwiedziłem kuzynów." },
                { sentence: "Mientras ellos ___, yo preparaba la cena.", verb: "dormir", answer: "dormían", translation: "Podczas gdy oni spali, ja przygotowywałem kolację." },
                { sentence: "Cuando llegué, la película ya ___.", verb: "empezar", answer: "había empezado", translation: "Kiedy dotarłem, film już się rozpoczął." },
                { sentence: "Nunca ___ algo tan extraño.", verb: "ver", answer: "había visto", translation: "Nigdy wcześniej nie widziałem czegoś tak dziwnego." },
                { sentence: "Mi abuelo siempre me ___ cuentos.", verb: "contar", answer: "contaba", translation: "Mój dziadek zawsze opowiadał mi bajki." },
                { sentence: "Anoche nosotros ___ hasta muy tarde.", verb: "hablar", answer: "hablamos", translation: "Wczoraj wieczorem rozmawialiśmy do bardzo późna." },

                { sentence: "Llevo dos años ___ español.", verb: "estudiar", answer: "estudiando", translation: "Uczę się hiszpańskiego od dwóch lat." },
                { sentence: "Acabo de ___ una película.", verb: "ver", answer: "ver", translation: "Właśnie obejrzałem film." },
                { sentence: "Dejé de ___ hace un año.", verb: "fumar", answer: "fumar", translation: "Rzuciłem palenie rok temu." },
                { sentence: "Sigo ___ para el examen.", verb: "prepararse", answer: "preparándome", translation: "Nadal przygotowuję się do egzaminu." },
                { sentence: "Mi hermano está ___ la cena.", verb: "preparar", answer: "preparando", translation: "Mój brat przygotowuje kolację." },
                { sentence: "¿Has terminado de ___ el informe?", verb: "escribir", answer: "escribir", translation: "Czy skończyłeś pisać raport?" },
                { sentence: "Volví a ___ el mismo libro.", verb: "leer", answer: "leer", translation: "Ponownie przeczytałem tę samą książkę." },
                { sentence: "Me cuesta ___ temprano.", verb: "levantarse", answer: "levantarme", translation: "Trudno mi wcześnie wstawać." },
                { sentence: "Estoy acostumbrado a ___ mucho.", verb: "trabajar", answer: "trabajar", translation: "Jestem przyzwyczajony do dużo pracować." },
                { sentence: "Antes de ___, revisa el documento.", verb: "firmar", answer: "firmar", translation: "Przed podpisaniem sprawdź dokument." },

                { sentence: "No pude ir porque ___ enfermo.", verb: "estar", answer: "estaba", translation: "Nie mogłem pójść, ponieważ byłem chory." },
                { sentence: "Me dijo que no ___ tiempo.", verb: "tener", answer: "tenía", translation: "Powiedział mi, że nie ma czasu." },
                { sentence: "Ana explicó que ___ muy cansada.", verb: "estar", answer: "estaba", translation: "Ana wyjaśniła, że jest bardzo zmęczona." },
                { sentence: "Mi profesor me preguntó dónde ___.", verb: "vivir", answer: "vivía", translation: "Mój nauczyciel zapytał mnie, gdzie mieszkam." },
                { sentence: "Nos dijeron que la tienda ___ cerrada.", verb: "estar", answer: "estaba", translation: "Powiedzieli nam, że sklep jest zamknięty." },
                { sentence: "Me contó que ___ un accidente.", verb: "tener", answer: "había tenido", translation: "Opowiedział mi, że miał wypadek." },
                { sentence: "El médico recomendó que ___ más.", verb: "descansar", answer: "descansara", translation: "Lekarz zalecił, żebym więcej odpoczywał." },
                { sentence: "Mi madre quería que yo ___ temprano.", verb: "volver", answer: "volviera", translation: "Moja mama chciała, żebym wrócił wcześnie." },
                { sentence: "El profesor pidió que los alumnos ___ silencio.", verb: "guardar", answer: "guardaran", translation: "Nauczyciel poprosił uczniów o zachowanie ciszy." },
                { sentence: "Era necesario que todos ___ puntuales.", verb: "ser", answer: "fueran", translation: "Konieczne było, żeby wszyscy byli punktualni." },

                { sentence: "Este libro fue ___ por una escritora española.", verb: "escribir", answer: "escrito", translation: "Ta książka została napisana przez hiszpańską pisarkę." },
                { sentence: "La ventana fue ___ ayer.", verb: "romper", answer: "rota", translation: "Okno zostało wczoraj stłuczone." },
                { sentence: "El problema puede ser ___ fácilmente.", verb: "resolver", answer: "resuelto", translation: "Problem może zostać łatwo rozwiązany." },
                { sentence: "La reunión será ___ mañana.", verb: "celebrar", answer: "celebrada", translation: "Spotkanie odbędzie się jutro." },
                { sentence: "Los documentos fueron ___ por el director.", verb: "firmar", answer: "firmados", translation: "Dokumenty zostały podpisane przez dyrektora." },
                { sentence: "La puerta está ___.", verb: "cerrar", answer: "cerrada", translation: "Drzwi są zamknięte." },
                { sentence: "El museo fue ___ en 1990.", verb: "construir", answer: "construido", translation: "Muzeum zostało zbudowane w 1990 roku." },
                { sentence: "Las cartas han sido ___.", verb: "enviar", answer: "enviadas", translation: "Listy zostały wysłane." },
                { sentence: "El coche fue ___ por la policía.", verb: "encontrar", answer: "encontrado", translation: "Samochód został znaleziony przez policję." },
                { sentence: "La decisión fue ___ ayer.", verb: "tomar", answer: "tomada", translation: "Decyzja została podjęta wczoraj." },

                { sentence: "No solo estudia español, ___ también trabaja.", verb: "sino", answer: "sino", translation: "Nie tylko uczy się hiszpańskiego, lecz także pracuje." },
                { sentence: "No fui a la fiesta ___ estaba enfermo.", verb: "porque", answer: "porque", translation: "Nie poszedłem na imprezę, ponieważ byłem chory." },
                { sentence: "Estudia mucho ___ quiere aprobar.", verb: "porque", answer: "porque", translation: "Dużo się uczy, ponieważ chce zdać." },
                { sentence: "No tengo dinero; ___, no puedo comprarlo.", verb: "por eso", answer: "por eso", translation: "Nie mam pieniędzy, dlatego nie mogę tego kupić." },
                { sentence: "Quería salir, ___ empezó a llover.", verb: "pero", answer: "pero", translation: "Chciałem wyjść, ale zaczęło padać." },
                { sentence: "Llegó tarde ___ el tráfico.", verb: "debido a", answer: "debido a", translation: "Spóźnił się z powodu korków." },
                { sentence: "No obstante, ___ continuar con el proyecto.", verb: "decidimos", answer: "decidimos", translation: "Mimo to zdecydowaliśmy się kontynuować projekt." },
                { sentence: "Te llamaré ___ termine la reunión.", verb: "cuando", answer: "cuando", translation: "Zadzwonię do ciebie, kiedy skończy się spotkanie." },
                { sentence: "No salgas ___ vuelva.", verb: "hasta que", answer: "hasta que", translation: "Nie wychodź, dopóki nie wrócę." },
                { sentence: "Estudio español ___ quiero trabajar en Madrid.", verb: "porque", answer: "porque", translation: "Uczę się hiszpańskiego, ponieważ chcę pracować w Madrycie." },

                { sentence: "Se me ___ las llaves en el autobús.", verb: "olvidar", answer: "olvidaron", translation: "Zapomniałem kluczy w autobusie." },
                { sentence: "Ayer ___ el pelo antes de salir.", verb: "lavarse", answer: "me lavé", translation: "Wczoraj umyłem włosy przed wyjściem." },
                { sentence: "Mi hermana ___ muy bien de su viaje.", verb: "acordarse", answer: "se acuerda", translation: "Moja siostra dobrze pamięta swoją podróż." },
                { sentence: "No ___ dónde he puesto el móvil.", verb: "recordar", answer: "recuerdo", translation: "Nie pamiętam, gdzie położyłem telefon." },
                { sentence: "¿Puedes ___ la puerta, por favor?", verb: "cerrar", answer: "cerrar", translation: "Czy możesz zamknąć drzwi?" },
                { sentence: "Mis amigos ___ de la reunión.", verb: "enterarse", answer: "se enteraron", translation: "Moi przyjaciele dowiedzieli się o spotkaniu." },
                { sentence: "No ___ hacerlo sin tu ayuda.", verb: "conseguir", answer: "consigo", translation: "Nie udaje mi się tego zrobić bez twojej pomocy." },
                { sentence: "Ayer ___ una decisión importante.", verb: "tomar", answer: "tomé", translation: "Wczoraj podjąłem ważną decyzję." },
                { sentence: "Me alegro de que ___ bien.", verb: "estar", answer: "estés", translation: "Cieszę się, że masz się dobrze." },
                { sentence: "Es posible que ellos ___ más tarde.", verb: "venir", answer: "vengan", translation: "Możliwe, że przyjdą później." }
            ],

            
B2: [
    { sentence: "Si hubiera estudiado más, ___ el examen.", verb: "aprobar", answer: "habría aprobado", translation: "Gdybym więcej się uczył, zdałbym egzamin." },
    { sentence: "No creo que esta medida ___ suficiente.", verb: "ser", answer: "sea", translation: "Nie sądzę, żeby ten środek był wystarczający." },
    { sentence: "De haberlo sabido, no ___ de casa.", verb: "salir", answer: "habría salido", translation: "Gdybym o tym wiedział, nie wyszedłbym z domu." },
    { sentence: "La empresa exige que los empleados ___ puntuales.", verb: "ser", answer: "sean", translation: "Firma wymaga, aby pracownicy byli punktualni." },
    { sentence: "Por mucho que ___, no conseguirás convencerlo.", verb: "insistir", answer: "insistas", translation: "Choćbyś nie wiem jak nalegał, nie uda ci się go przekonać." },
    { sentence: "Llevaba dos horas esperando cuando por fin ___ el tren.", verb: "llegar", answer: "llegó", translation: "Czekałem już dwie godziny, kiedy w końcu przyjechał pociąg." },
    { sentence: "No habría aceptado la oferta si ___ sus condiciones.", verb: "conocer", answer: "hubiera conocido", translation: "Nie przyjąłbym oferty, gdybym znał jej warunki." },
    { sentence: "Es imprescindible que todos ___ las instrucciones.", verb: "seguir", answer: "sigan", translation: "Konieczne jest, aby wszyscy przestrzegali instrukcji." },
    { sentence: "Apenas ___ terminado la reunión, empezaron las preguntas.", verb: "haber", answer: "había", translation: "Ledwie skończyło się spotkanie, zaczęły się pytania." },
    { sentence: "Me sorprendió que nadie ___ una solución.", verb: "proponer", answer: "propusiera", translation: "Zaskoczyło mnie, że nikt nie zaproponował rozwiązania." },

    { sentence: "Aunque ___ razón, no voy a cambiar de opinión.", verb: "tener", answer: "tengas", translation: "Nawet jeśli masz rację, nie zmienię zdania." },
    { sentence: "El informe debe ___ antes del viernes.", verb: "entregar", answer: "ser entregado", translation: "Raport musi zostać dostarczony przed piątkiem." },
    { sentence: "No sabía que vosotros ___ en aquella empresa.", verb: "trabajar", answer: "trabajabais", translation: "Nie wiedziałem, że pracowaliście w tamtej firmie." },
    { sentence: "Te llamaré en cuanto ___ los resultados.", verb: "recibir", answer: "reciba", translation: "Zadzwonię do ciebie, gdy tylko otrzymam wyniki." },
    { sentence: "El acusado negó ___ participado en los hechos.", verb: "haber", answer: "haber", translation: "Oskarżony zaprzeczył, że brał udział w tych wydarzeniach." },
    { sentence: "No es que no me ___ la propuesta, sino que no tengo tiempo.", verb: "interesar", answer: "interese", translation: "Nie chodzi o to, że propozycja mnie nie interesuje, lecz o to, że nie mam czasu." },
    { sentence: "Deberías haberme ___ antes de tomar esa decisión.", verb: "consultar", answer: "consultado", translation: "Powinieneś był skonsultować się ze mną przed podjęciem tej decyzji." },
    { sentence: "Por más que se lo ___, sigue cometiendo el mismo error.", verb: "explicar", answer: "explique", translation: "Choćbym nie wiem jak mu to tłumaczył, nadal popełnia ten sam błąd." },
    { sentence: "La policía confirmó que el sospechoso ___ detenido.", verb: "ser", answer: "había sido", translation: "Policja potwierdziła, że podejrzany został zatrzymany." },
    { sentence: "No habría tantos problemas si la gente ___ más responsable.", verb: "ser", answer: "fuera", translation: "Nie byłoby tylu problemów, gdyby ludzie byli bardziej odpowiedzialni." },

    { sentence: "Me habría gustado que me ___ la verdad.", verb: "decir", answer: "hubieras dicho", translation: "Chciałbym, żebyś powiedział mi prawdę." },
    { sentence: "En caso de que ___ algún problema, avísanos.", verb: "haber", answer: "haya", translation: "W razie gdyby pojawił się jakiś problem, daj nam znać." },
    { sentence: "No fue hasta ayer cuando ___ la noticia.", verb: "conocer", answer: "conocí", translation: "Dopiero wczoraj poznałem tę wiadomość." },
    { sentence: "El director insistió en que todos ___ presentes.", verb: "estar", answer: "estuvieran", translation: "Dyrektor nalegał, aby wszyscy byli obecni." },
    { sentence: "A pesar de ___ mucho dinero, nunca está satisfecho.", verb: "ganar", answer: "ganar", translation: "Pomimo zarabiania dużych pieniędzy nigdy nie jest zadowolony." },
    { sentence: "No hay nadie que ___ resolver este problema.", verb: "poder", answer: "pueda", translation: "Nie ma nikogo, kto mógłby rozwiązać ten problem." },
    { sentence: "Si me lo hubieras pedido, te ___ sin dudarlo.", verb: "ayudar", answer: "habría ayudado", translation: "Gdybyś mnie poprosił, pomógłbym ci bez wahania." },
    { sentence: "El contrato establece que el pago ___ efectuarse mensualmente.", verb: "deber", answer: "debe", translation: "Umowa stanowi, że płatność powinna być dokonywana co miesiąc." },
    { sentence: "No entiendo cómo ___ cometer semejante error.", verb: "poder", answer: "pudiste", translation: "Nie rozumiem, jak mogłeś popełnić tak poważny błąd." },
    { sentence: "Cuanto más lo pienso, menos ___ la decisión.", verb: "entender", answer: "entiendo", translation: "Im więcej o tym myślę, tym mniej rozumiem tę decyzję." },

    { sentence: "Ojalá ___ una solución antes de que sea demasiado tarde.", verb: "encontrar", answer: "encontremos", translation: "Obyśmy znaleźli rozwiązanie, zanim będzie za późno." },
    { sentence: "No me habría molestado si me lo ___ con antelación.", verb: "comunicar", answer: "hubieras comunicado", translation: "Nie przeszkadzałoby mi to, gdybyś poinformował mnie o tym wcześniej." },
    { sentence: "El edificio, ___ construido en el siglo XIX, ha sido restaurado.", verb: "ser", answer: "construido", translation: "Budynek, zbudowany w XIX wieku, został odrestaurowany." },
    { sentence: "Te lo explicaré siempre que me ___ atención.", verb: "prestar", answer: "prestes", translation: "Wyjaśnię ci to, pod warunkiem że będziesz uważać." },
    { sentence: "No solo ha mejorado su español, ___ también ha aprendido italiano.", verb: "sino que", answer: "sino que", translation: "Nie tylko poprawił swój hiszpański, lecz także nauczył się włoskiego." },
    { sentence: "La propuesta fue rechazada, ___ contaba con bastante apoyo.", verb: "aunque", answer: "aunque", translation: "Propozycja została odrzucona, mimo że miała spore poparcie." },
    { sentence: "En cuanto ___ el curso, buscaré trabajo.", verb: "terminar", answer: "termine", translation: "Gdy tylko skończę kurs, będę szukać pracy." },
    { sentence: "De no ___ por su ayuda, no lo habríamos conseguido.", verb: "ser", answer: "ser", translation: "Gdyby nie jego pomoc, nie udałoby nam się tego osiągnąć." },
    { sentence: "Me cuesta creer que ellos ___ capaces de hacerlo.", verb: "ser", answer: "sean", translation: "Trudno mi uwierzyć, że są w stanie to zrobić." },
    { sentence: "El testigo afirmó que no ___ visto nada extraño.", verb: "haber", answer: "había", translation: "Świadek stwierdził, że nie widział niczego dziwnego." },

    { sentence: "No habría perdido el vuelo de haber ___ antes.", verb: "salir", answer: "salido", translation: "Nie spóźniłbym się na lot, gdybym wcześniej wyszedł." },
    { sentence: "Es probable que la reunión ___ más de lo previsto.", verb: "durar", answer: "dure", translation: "Prawdopodobnie spotkanie potrwa dłużej, niż przewidywano." },
    { sentence: "Por mucho que lo ___, no cambiará de opinión.", verb: "intentar", answer: "intentes", translation: "Choćbyś nie wiem jak próbował, on nie zmieni zdania." },
    { sentence: "La ley impide que las empresas ___ esos datos.", verb: "utilizar", answer: "utilicen", translation: "Prawo zabrania firmom wykorzystywania tych danych." },
    { sentence: "Si no fuera tan orgulloso, ___ ayuda.", verb: "pedir", answer: "pediría", translation: "Gdyby nie był taki dumny, poprosiłby o pomoc." },
    { sentence: "No recuerdo dónde ___ las llaves.", verb: "dejar", answer: "dejé", translation: "Nie pamiętam, gdzie zostawiłem klucze." },
    { sentence: "La situación es mucho más compleja de lo que ___.", verb: "parecer", answer: "parece", translation: "Sytuacja jest znacznie bardziej skomplikowana, niż się wydaje." },
    { sentence: "Quienquiera que ___ la decisión tendrá que asumir las consecuencias.", verb: "tomar", answer: "tome", translation: "Ktokolwiek podejmie decyzję, będzie musiał ponieść konsekwencje." },
    { sentence: "No creo que el problema ___ tan fácil de solucionar.", verb: "ser", answer: "sea", translation: "Nie sądzę, żeby problem był tak łatwy do rozwiązania." },
    { sentence: "El proyecto habría salido adelante si todos ___ colaborado.", verb: "haber", answer: "hubieran", translation: "Projekt zakończyłby się sukcesem, gdyby wszyscy współpracowali." },

    { sentence: "Me pidió que no ___ nada a nadie.", verb: "contar", answer: "contara", translation: "Poprosił mnie, żebym nikomu nic nie mówił." },
    { sentence: "Aun cuando ___ difícil, debemos intentarlo.", verb: "ser", answer: "sea", translation: "Nawet jeśli jest to trudne, musimy spróbować." },
    { sentence: "No es necesario que ___ todos los documentos.", verb: "imprimir", answer: "imprimas", translation: "Nie musisz drukować wszystkich dokumentów." },
    { sentence: "De haber tenido más tiempo, ___ una investigación más completa.", verb: "realizar", answer: "habría realizado", translation: "Gdybym miał więcej czasu, przeprowadziłbym dokładniejsze badanie." },
    { sentence: "El problema no radica en el precio, ___ en la calidad.", verb: "sino", answer: "sino", translation: "Problem nie tkwi w cenie, lecz w jakości." },
    { sentence: "No hay motivo para que ___ tan preocupado.", verb: "estar", answer: "estés", translation: "Nie ma powodu, żebyś tak się martwił." },
    { sentence: "Cuando llegamos, la película ya ___ empezado.", verb: "haber", answer: "había", translation: "Kiedy przyjechaliśmy, film już się rozpoczął." },
    { sentence: "No habría dicho eso si ___ sabido toda la historia.", verb: "haber", answer: "hubiera", translation: "Nie powiedziałbym tego, gdybym znał całą historię." },
    { sentence: "Es una pena que no ___ asistir al congreso.", verb: "poder", answer: "puedas", translation: "Szkoda, że nie możesz uczestniczyć w kongresie." },
    { sentence: "El acuerdo se firmará siempre y cuando ambas partes ___ de acuerdo.", verb: "estar", answer: "estén", translation: "Porozumienie zostanie podpisane pod warunkiem, że obie strony się zgodzą." },

    { sentence: "No es que ___ en contra, simplemente tengo dudas.", verb: "estar", answer: "esté", translation: "Nie chodzi o to, że jestem przeciwny, po prostu mam wątpliwości." },
    { sentence: "La noticia provocó que muchos ciudadanos ___ indignados.", verb: "sentirse", answer: "se sintieran", translation: "Wiadomość sprawiła, że wielu obywateli poczuło oburzenie." },
    { sentence: "Por si no lo ___, mañana no habrá clase.", verb: "saber", answer: "sabías", translation: "Na wypadek gdybyś nie wiedział, jutro nie będzie zajęć." },
    { sentence: "El documento tiene que ___ firmado por el responsable.", verb: "estar", answer: "estar", translation: "Dokument musi być podpisany przez osobę odpowiedzialną." },
    { sentence: "No habría llegado tarde si el autobús no ___ averiado.", verb: "haberse", answer: "se hubiera", translation: "Nie spóźniłbym się, gdyby autobus się nie zepsuł." },
    { sentence: "No obstante las dificultades, ___ continuar con el proyecto.", verb: "decidir", answer: "decidimos", translation: "Pomimo trudności zdecydowaliśmy się kontynuować projekt." },
    { sentence: "Es fundamental que se ___ todas las medidas necesarias.", verb: "adoptar", answer: "adopten", translation: "Konieczne jest podjęcie wszystkich niezbędnych środków." },
    { sentence: "A menos que ___ lo contrario, seguiremos adelante.", verb: "decir", answer: "digas", translation: "Jeśli nie powiesz inaczej, będziemy kontynuować." },
    { sentence: "El profesor explicó el tema como si lo ___ desde siempre.", verb: "conocer", answer: "conociera", translation: "Nauczyciel wyjaśnił temat, jakby znał go od zawsze." },
    { sentence: "No me parece que esta sea la mejor opción, ___ todo lo contrario.", verb: "sino", answer: "sino", translation: "Nie wydaje mi się, żeby to była najlepsza opcja, wręcz przeciwnie." },

    { sentence: "Si hubiéramos salido antes, ___ a tiempo.", verb: "llegar", answer: "habríamos llegado", translation: "Gdybyśmy wyszli wcześniej, dotarlibyśmy na czas." },
    { sentence: "El informe revela que los costes ___ considerablemente.", verb: "aumentar", answer: "han aumentado", translation: "Raport ujawnia, że koszty znacznie wzrosły." },
    { sentence: "No hay garantía de que el plan ___ los resultados esperados.", verb: "dar", answer: "dé", translation: "Nie ma gwarancji, że plan przyniesie oczekiwane rezultaty." },
    { sentence: "Aunque ___ muchas dificultades, lograron terminar el trabajo.", verb: "haber", answer: "hubo", translation: "Chociaż pojawiło się wiele trudności, udało im się zakończyć pracę." },
    { sentence: "No me habría enfadado si me lo ___ de otra manera.", verb: "decir", answer: "hubieras dicho", translation: "Nie zdenerwowałbym się, gdybyś powiedział mi to w inny sposób." },
    { sentence: "La empresa busca a alguien que ___ experiencia internacional.", verb: "tener", answer: "tenga", translation: "Firma szuka kogoś, kto ma międzynarodowe doświadczenie." },
    { sentence: "El acusado fue absuelto por falta de ___ suficientes.", verb: "haber", answer: "pruebas", translation: "Oskarżony został uniewinniony z powodu braku wystarczających dowodów." },
    { sentence: "No solo se negó a colaborar, ___ que además criticó el proyecto.", verb: "sino", answer: "sino", translation: "Nie tylko odmówił współpracy, ale dodatkowo skrytykował projekt." },
    { sentence: "Me habría gustado que la película ___ un final diferente.", verb: "tener", answer: "tuviera", translation: "Chciałbym, żeby film miał inne zakończenie." },
    { sentence: "Siempre que ___ tiempo, suelo leer antes de dormir.", verb: "tener", answer: "tengo", translation: "Zawsze kiedy mam czas, zwykle czytam przed snem." },

    { sentence: "No creo que nadie ___ previsto semejante resultado.", verb: "haber", answer: "hubiera", translation: "Nie sądzę, żeby ktokolwiek przewidział taki wynik." },
    { sentence: "El nuevo sistema permitirá que los usuarios ___ sus datos.", verb: "actualizar", answer: "actualicen", translation: "Nowy system umożliwi użytkownikom aktualizowanie danych." },
    { sentence: "De haberlo sabido, habría ___ otra decisión.", verb: "tomar", answer: "tomado", translation: "Gdybym o tym wiedział, podjąłbym inną decyzję." },
    { sentence: "No es cuestión de que me ___, sino de que sea justo.", verb: "gustar", answer: "guste", translation: "Nie chodzi o to, żeby mi się podobało, lecz żeby było sprawiedliwe." },
    { sentence: "La investigación demuestra que el fenómeno ___ más frecuente.", verb: "ser", answer: "es", translation: "Badanie dowodzi, że to zjawisko jest coraz częstsze." },
    { sentence: "En caso de que no ___ disponible, contactaremos con otra persona.", verb: "estar", answer: "esté", translation: "W przypadku gdyby nie był dostępny, skontaktujemy się z inną osobą." },
    { sentence: "El testigo aseguró que ___ la verdad desde el principio.", verb: "decir", answer: "había dicho", translation: "Świadek zapewnił, że od początku mówił prawdę." },
    { sentence: "No habría aceptado el puesto de no ___ las condiciones.", verb: "conocer", answer: "conocer", translation: "Nie przyjąłbym stanowiska, gdybym nie znał warunków." },
    { sentence: "Por mucho que se ___, no podrá cambiar el pasado.", verb: "arrepentirse", answer: "arrepienta", translation: "Choćby nie wiem jak żałował, nie będzie mógł zmienić przeszłości." },
    { sentence: "La reunión se aplazó debido a que varios participantes no ___ asistir.", verb: "poder", answer: "podían", translation: "Spotkanie przełożono, ponieważ kilku uczestników nie mogło wziąć w nim udziału." },

    { sentence: "No habría tantos malentendidos si ___ con más claridad.", verb: "comunicarse", answer: "nos comunicáramos", translation: "Nie byłoby tylu nieporozumień, gdybyśmy komunikowali się jaśniej." },
    { sentence: "Es posible que el tren ___ retrasado por las condiciones meteorológicas.", verb: "estar", answer: "esté", translation: "Możliwe, że pociąg jest opóźniony z powodu warunków pogodowych." },
    { sentence: "El candidato prometió que ___ todas las preguntas.", verb: "responder", answer: "respondería", translation: "Kandydat obiecał, że odpowie na wszystkie pytania." },
    { sentence: "No se puede descartar que los precios ___ de nuevo.", verb: "subir", answer: "suban", translation: "Nie można wykluczyć, że ceny ponownie wzrosną." },
    { sentence: "Si no ___ tan cansado, habría ido contigo.", verb: "estar", answer: "hubiera estado", translation: "Gdybym nie był tak zmęczony, poszedłbym z tobą." },
    { sentence: "La decisión fue tomada sin que nadie ___ consultado.", verb: "ser", answer: "fuera", translation: "Decyzję podjęto bez konsultacji z kimkolwiek." },
    { sentence: "No importa cuánto ___, siempre quiere más.", verb: "ganar", answer: "gane", translation: "Nieważne, ile zarabia, zawsze chce więcej." },
    { sentence: "Me habría quedado más tiempo de no ___ tener otro compromiso.", verb: "tener", answer: "tener", translation: "Zostałbym dłużej, gdybym nie miał innego zobowiązania." },
    { sentence: "El portavoz afirmó que las negociaciones ___ concluido con éxito.", verb: "haber", answer: "habían", translation: "Rzecznik stwierdził, że negocjacje zakończyły się sukcesem." },
    { sentence: "Ojalá no ___ cometido tantos errores.", verb: "haber", answer: "hubiera", translation: "Oby nie popełnił tylu błędów." },

    { sentence: "No es que no ___ ayudarte, es que no sé cómo hacerlo.", verb: "querer", answer: "quiera", translation: "Nie chodzi o to, że nie chcę ci pomóc, tylko o to, że nie wiem jak." },
    { sentence: "El proyecto se habría aprobado si la propuesta ___ más clara.", verb: "ser", answer: "hubiera sido", translation: "Projekt zostałby zatwierdzony, gdyby propozycja była jaśniejsza." },
    { sentence: "A pesar de que ___ muchas críticas, la iniciativa tuvo éxito.", verb: "recibir", answer: "recibió", translation: "Mimo że inicjatywa spotkała się z wieloma krytycznymi opiniami, odniosła sukces." },
    { sentence: "No hay ninguna prueba que ___ su participación.", verb: "demostrar", answer: "demuestre", translation: "Nie ma żadnego dowodu, który potwierdzałby jego udział." },
    { sentence: "Si me hubieras avisado, ___ preparado algo para cenar.", verb: "preparar", answer: "habría", translation: "Gdybyś mnie uprzedził, przygotowałbym coś na kolację." },
    { sentence: "La normativa prohíbe que se ___ en esta zona.", verb: "fumar", answer: "fume", translation: "Przepisy zabraniają palenia w tej strefie." },
    { sentence: "No fue capaz de explicar por qué ___ tomado aquella decisión.", verb: "haber", answer: "había", translation: "Nie potrafił wyjaśnić, dlaczego podjął tamtą decyzję." },
    { sentence: "Por si acaso no lo ___, te lo repetiré.", verb: "entender", answer: "entiendes", translation: "Na wszelki wypadek, gdybyś tego nie rozumiał, powtórzę ci to." },
    { sentence: "Me parece poco probable que ellos ___ a tiempo.", verb: "llegar", answer: "lleguen", translation: "Wydaje mi się mało prawdopodobne, żeby dotarli na czas." },
    { sentence: "No habría ocurrido nada de esto si hubiéramos ___ más prudentes.", verb: "ser", answer: "sido", translation: "Nic z tego by się nie wydarzyło, gdybyśmy byli ostrożniejsi." }
],


C1: [
    { sentence: "De no haber intervenido a tiempo, la situación ___ mucho peor.", verb: "ser", answer: "habría sido", translation: "Gdyby nie interweniowano na czas, sytuacja byłaby znacznie gorsza." },
    { sentence: "No es que ___ en desacuerdo, sino que considero necesario revisar la propuesta.", verb: "estar", answer: "esté", translation: "Nie chodzi o to, że się nie zgadzam, lecz uważam, że należy ponownie przeanalizować propozycję." },
    { sentence: "Por más que se ___ en justificar su comportamiento, nadie le creyó.", verb: "empeñar", answer: "empeñara", translation: "Choćby nie wiem jak usilnie próbował usprawiedliwić swoje zachowanie, nikt mu nie uwierzył." },
    { sentence: "De ahí que resulte imprescindible ___ nuevas medidas.", verb: "adoptar", answer: "adoptar", translation: "Stąd wynika, że niezbędne jest przyjęcie nowych środków." },
    { sentence: "No bien ___ pronunciado el discurso, comenzaron las críticas.", verb: "haber", answer: "hubo", translation: "Ledwie wygłosił przemówienie, rozpoczęła się krytyka." },
    { sentence: "Por mucho que ___ lo contrario, sus actos demuestran otra cosa.", verb: "afirmar", answer: "afirme", translation: "Choćby twierdził coś przeciwnego, jego czyny świadczą o czymś innym." },
    { sentence: "La resolución, lejos de ___ el conflicto, lo agravó.", verb: "resolver", answer: "resolver", translation: "Decyzja, zamiast rozwiązać konflikt, pogorszyła sytuację." },
    { sentence: "Conviene que el informe ___ revisado antes de su publicación.", verb: "ser", answer: "sea", translation: "Warto, aby raport został sprawdzony przed publikacją." },
    { sentence: "No habría aceptado semejante responsabilidad de haber ___ las consecuencias.", verb: "conocer", answer: "conocido", translation: "Nie przyjąłbym takiej odpowiedzialności, gdybym znał konsekwencje." },
    { sentence: "Aun cuando ___ razón, debería expresarse con mayor prudencia.", verb: "tener", answer: "tenga", translation: "Nawet jeśli ma rację, powinien wypowiadać się ostrożniej." },

    { sentence: "No fue sino hasta entonces cuando ___ la verdadera dimensión del problema.", verb: "comprender", answer: "comprendí", translation: "Dopiero wtedy zrozumiałem prawdziwą skalę problemu." },
    { sentence: "De haber contado con más recursos, la investigación ___ resultados más concluyentes.", verb: "arrojar", answer: "habría arrojado", translation: "Gdyby dysponowano większymi środkami, badanie przyniosłoby bardziej jednoznaczne wyniki." },
    { sentence: "Es inadmisible que se ___ semejantes irregularidades.", verb: "producir", answer: "produzcan", translation: "Niedopuszczalne jest, aby dochodziło do takich nieprawidłowości." },
    { sentence: "No por mucho ___ se llega antes.", verb: "madrugar", answer: "madrugar", translation: "Nie zawsze wcześniejsze wstawanie sprawia, że dociera się szybciej." },
    { sentence: "El portavoz negó que las negociaciones ___ fracasado.", verb: "haber", answer: "hubieran", translation: "Rzecznik zaprzeczył, jakoby negocjacje zakończyły się niepowodzeniem." },
    { sentence: "De lo contrario, nos ___ obligados a suspender el acuerdo.", verb: "ver", answer: "veríamos", translation: "W przeciwnym razie bylibyśmy zmuszeni zawiesić porozumienie." },
    { sentence: "Por poco que ___, cualquier aportación puede resultar útil.", verb: "parecer", answer: "parezca", translation: "Nawet jeśli coś wydaje się niewielkie, każdy wkład może okazać się przydatny." },
    { sentence: "La medida surtió efecto, si bien no ___ todos los objetivos previstos.", verb: "alcanzar", answer: "alcanzó", translation: "Środek przyniósł efekt, choć nie osiągnął wszystkich zakładanych celów." },
    { sentence: "No se trata tanto de reducir gastos como de ___ los recursos disponibles.", verb: "optimizar", answer: "optimizar", translation: "Nie chodzi tyle o ograniczenie wydatków, ile o optymalizację dostępnych zasobów." },
    { sentence: "Quienquiera que ___ responsable deberá rendir cuentas.", verb: "ser", answer: "sea", translation: "Ktokolwiek jest odpowiedzialny, będzie musiał zdać sprawę ze swoich działań." },

    { sentence: "A falta de pruebas que lo ___, no podemos confirmar la hipótesis.", verb: "respaldar", answer: "respalden", translation: "Wobec braku dowodów potwierdzających tę tezę nie możemy jej uznać za prawdziwą." },
    { sentence: "No habría surgido tanta polémica si se ___ explicado mejor la decisión.", verb: "haber", answer: "hubiera", translation: "Nie wywołałoby to tak dużych kontrowersji, gdyby decyzję lepiej wyjaśniono." },
    { sentence: "Por más que ___ las circunstancias, no debemos perder de vista el objetivo.", verb: "cambiar", answer: "cambien", translation: "Niezależnie od tego, jak zmienią się okoliczności, nie powinniśmy tracić z oczu celu." },
    { sentence: "La cuestión radica en que no se ___ tenido en cuenta a todos los afectados.", verb: "haber", answer: "ha", translation: "Problem polega na tym, że nie uwzględniono wszystkich osób, których to dotyczy." },
    { sentence: "No solo se cuestionó la eficacia del plan, ___ que también se puso en duda su viabilidad.", verb: "sino", answer: "sino", translation: "Nie tylko zakwestionowano skuteczność planu, ale podano również w wątpliwość jego wykonalność." },
    { sentence: "De poco ___ lamentarse ahora si no se toman medidas.", verb: "servir", answer: "sirve", translation: "Teraz niewiele da samo ubolewanie, jeśli nie zostaną podjęte działania." },
    { sentence: "La propuesta fue acogida con reservas, pese a ___ sido presentada como una solución definitiva.", verb: "haber", answer: "haber", translation: "Propozycję przyjęto z zastrzeżeniami, mimo że przedstawiono ją jako ostateczne rozwiązanie." },
    { sentence: "No cabe duda de que la situación ___ cambiado radicalmente.", verb: "haber", answer: "ha", translation: "Nie ma wątpliwości, że sytuacja zmieniła się radykalnie." },
    { sentence: "Es por ello por lo que ___ necesario replantear la estrategia.", verb: "resultar", answer: "resulta", translation: "Właśnie dlatego konieczne okazuje się ponowne przemyślenie strategii." },
    { sentence: "A menos que se ___ nuevas pruebas, el caso permanecerá cerrado.", verb: "aportar", answer: "aporten", translation: "Jeśli nie zostaną przedstawione nowe dowody, sprawa pozostanie zamknięta." },

    { sentence: "De haberlo previsto, ___ medidas preventivas con antelación.", verb: "adoptar", answer: "habríamos adoptado", translation: "Gdybyśmy to przewidzieli, podjęlibyśmy wcześniej środki zapobiegawcze." },
    { sentence: "No es tanto que la propuesta sea inviable, ___ que requiere una financiación adicional.", verb: "sino", answer: "sino", translation: "Nie tyle chodzi o to, że propozycja jest niewykonalna, ile o to, że wymaga dodatkowego finansowania." },
    { sentence: "El comité recomendó que se ___ una evaluación independiente.", verb: "realizar", answer: "realizara", translation: "Komitet zalecił przeprowadzenie niezależnej oceny." },
    { sentence: "Por mucho que ___ las apariencias, la realidad es otra.", verb: "cuidar", answer: "cuide", translation: "Choćby nie wiem jak dbał o pozory, rzeczywistość jest inna." },
    { sentence: "No se habría llegado a esta situación de no ___ ignorado las advertencias.", verb: "haber", answer: "haber", translation: "Nie doszłoby do tej sytuacji, gdyby nie zignorowano ostrzeżeń." },
    { sentence: "La empresa actuó como si no ___ consciente de los riesgos.", verb: "ser", answer: "fuera", translation: "Firma zachowywała się tak, jakby nie była świadoma ryzyka." },
    { sentence: "Por consiguiente, cabe ___ que el modelo necesita una revisión.", verb: "concluir", answer: "concluir", translation: "W związku z tym można stwierdzić, że model wymaga ponownej analizy." },
    { sentence: "No se puede dar por sentado que todos ___ de acuerdo.", verb: "estar", answer: "estén", translation: "Nie można zakładać, że wszyscy się zgadzają." },
    { sentence: "La decisión, lejos de ___ un precedente positivo, generó desconfianza.", verb: "sentar", answer: "sentar", translation: "Decyzja, zamiast stworzyć pozytywny precedens, wzbudziła nieufność." },
    { sentence: "Aun a riesgo de que me ___ mal, debo decirlo.", verb: "interpretar", answer: "interpreten", translation: "Nawet ryzykując, że zostanę źle zrozumiany, muszę to powiedzieć." },

    { sentence: "No fue hasta que se publicaron los datos cuando ___ la magnitud del fraude.", verb: "conocerse", answer: "se conoció", translation: "Dopiero po opublikowaniu danych poznano skalę oszustwa." },
    { sentence: "La propuesta no prosperó, por más que sus defensores la ___.", verb: "respaldar", answer: "respaldaran", translation: "Propozycja nie przeszła, mimo że jej zwolennicy ją popierali." },
    { sentence: "Resulta paradójico que quienes más se benefician ___ los primeros en oponerse.", verb: "ser", answer: "sean", translation: "Paradoksalne jest to, że ci, którzy najbardziej korzystają, jako pierwsi się sprzeciwiają." },
    { sentence: "El acuerdo entrará en vigor una vez que ___ ratificado.", verb: "ser", answer: "sea", translation: "Porozumienie wejdzie w życie po jego ratyfikacji." },
    { sentence: "No habría sido posible sin que todos ___ su colaboración.", verb: "prestar", answer: "prestaran", translation: "Nie byłoby to możliwe, gdyby wszyscy nie udzielili swojej pomocy." },
    { sentence: "Lejos de ___ una solución, la medida agravó las desigualdades.", verb: "constituir", answer: "constituir", translation: "Zamiast stanowić rozwiązanie, środek pogłębił nierówności." },
    { sentence: "No deja de resultar llamativo que nadie ___ responsabilidad alguna.", verb: "asumir", answer: "asuma", translation: "Zastanawiające jest, że nikt nie bierze na siebie żadnej odpowiedzialności." },
    { sentence: "De haber sabido que el plazo era tan breve, ___ otra planificación.", verb: "hacer", answer: "habríamos hecho", translation: "Gdybyśmy wiedzieli, że termin jest tak krótki, zaplanowalibyśmy to inaczej." },
    { sentence: "La cuestión estriba en cómo ___ los recursos sin perjudicar la calidad.", verb: "distribuir", answer: "distribuir", translation: "Sedno problemu tkwi w tym, jak rozdzielić zasoby bez pogorszenia jakości." },
    { sentence: "No hay indicios que ___ una intervención externa.", verb: "sugerir", answer: "sugieran", translation: "Nie ma przesłanek wskazujących na zewnętrzną ingerencję." },

    { sentence: "Por más que se ___ en negarlo, los hechos son concluyentes.", verb: "empeñar", answer: "empeñe", translation: "Choćby nie wiem jak usilnie próbował temu zaprzeczać, fakty są jednoznaczne." },
    { sentence: "El informe pone de manifiesto que las previsiones ___ demasiado optimistas.", verb: "ser", answer: "eran", translation: "Raport pokazuje, że prognozy były zbyt optymistyczne." },
    { sentence: "No habría tenido lugar semejante incidente si se ___ el protocolo.", verb: "respetar", answer: "hubiera respetado", translation: "Do takiego incydentu by nie doszło, gdyby przestrzegano protokołu." },
    { sentence: "Es de esperar que las negociaciones ___ pronto.", verb: "reanudar", answer: "se reanuden", translation: "Należy oczekiwać, że negocjacje zostaną wkrótce wznowione." },
    { sentence: "A sabiendas de que ___ consecuencias, decidió seguir adelante.", verb: "haber", answer: "habría", translation: "Wiedząc, że będą konsekwencje, zdecydował się kontynuować." },
    { sentence: "No se trata de imponer una solución, sino de ___ un consenso.", verb: "alcanzar", answer: "alcanzar", translation: "Nie chodzi o narzucenie rozwiązania, lecz o osiągnięcie porozumienia." },
    { sentence: "Por improbable que ___, no podemos descartar esa posibilidad.", verb: "parecer", answer: "parezca", translation: "Choć wydaje się to mało prawdopodobne, nie możemy wykluczyć takiej możliwości." },
    { sentence: "La investigación concluyó sin que se ___ identificado al responsable.", verb: "haber", answer: "hubiera", translation: "Dochodzenie zakończyło się bez zidentyfikowania osoby odpowiedzialnej." },
    { sentence: "De no ser por su intervención, el conflicto ___ aún más.", verb: "agravarse", answer: "se habría agravado", translation: "Gdyby nie jego interwencja, konflikt jeszcze bardziej by się zaostrzył." },
    { sentence: "No parece que las autoridades ___ plenamente conscientes del problema.", verb: "ser", answer: "sean", translation: "Nie wydaje się, aby władze były w pełni świadome problemu." },

    { sentence: "El hecho de que ___ tantos obstáculos no justifica abandonar el proyecto.", verb: "haber", answer: "haya", translation: "Sam fakt, że istnieje tak wiele przeszkód, nie usprawiedliwia porzucenia projektu." },
    { sentence: "Por lo visto, nadie ___ previsto semejante desenlace.", verb: "haber", answer: "había", translation: "Najwyraźniej nikt nie przewidział takiego zakończenia." },
    { sentence: "No habría tanta incertidumbre si se ___ información más precisa.", verb: "proporcionar", answer: "proporcionara", translation: "Nie byłoby tak dużej niepewności, gdyby przekazywano dokładniejsze informacje." },
    { sentence: "La decisión se tomó sin ___ en consideración las posibles consecuencias.", verb: "tener", answer: "tener", translation: "Decyzję podjęto bez uwzględnienia możliwych konsekwencji." },
    { sentence: "Cuanto más se profundiza en el asunto, más complejo ___.", verb: "resultar", answer: "resulta", translation: "Im bardziej zagłębiamy się w sprawę, tym bardziej okazuje się ona złożona." },
    { sentence: "No es descartable que el proyecto ___ que modificarse.", verb: "tener", answer: "tenga", translation: "Nie można wykluczyć, że projekt będzie musiał zostać zmieniony." },
    { sentence: "La oposición exigió que el ministro ___ explicaciones.", verb: "dar", answer: "diera", translation: "Opozycja zażądała, aby minister złożył wyjaśnienia." },
    { sentence: "De haber actuado con mayor cautela, se ___ muchos errores.", verb: "evitar", answer: "habrían evitado", translation: "Gdyby działano ostrożniej, uniknięto by wielu błędów." },
    { sentence: "No cabe sino ___ que el resultado ha sido decepcionante.", verb: "reconocer", answer: "reconocer", translation: "Nie pozostaje nic innego, jak przyznać, że wynik był rozczarowujący." },
    { sentence: "Por más que ___ argumentos convincentes, no logró cambiar la decisión.", verb: "presentar", answer: "presentara", translation: "Mimo że przedstawił przekonujące argumenty, nie zdołał zmienić decyzji." },

    { sentence: "El acuerdo seguirá vigente siempre que ambas partes lo ___.", verb: "respetar", answer: "respeten", translation: "Porozumienie pozostanie w mocy, o ile obie strony będą go przestrzegać." },
    { sentence: "No habría reaccionado así de haber ___ informado de antemano.", verb: "estar", answer: "estado", translation: "Nie zareagowałbym w ten sposób, gdybym został wcześniej poinformowany." },
    { sentence: "La medida no surtirá efecto a menos que se ___ correctamente.", verb: "aplicar", answer: "aplique", translation: "Środek nie przyniesie efektu, jeśli nie zostanie prawidłowo zastosowany." },
    { sentence: "No se trata de que los resultados ___ malos, sino de que podrían ser mejores.", verb: "ser", answer: "sean", translation: "Nie chodzi o to, że wyniki są złe, lecz o to, że mogłyby być lepsze." },
    { sentence: "La empresa anunció que ___ una nueva sede en el extranjero.", verb: "abrir", answer: "abriría", translation: "Firma ogłosiła, że otworzy nową siedzibę za granicą." },
    { sentence: "Por si ___ alguna duda, conviene aclarar los términos del acuerdo.", verb: "haber", answer: "hubiera", translation: "Na wypadek gdyby pojawiły się wątpliwości, warto wyjaśnić warunki porozumienia." },
    { sentence: "El investigador se mostró reacio a ___ sus conclusiones.", verb: "publicar", answer: "publicar", translation: "Badacz niechętnie podchodził do opublikowania swoich wniosków." },
    { sentence: "No habría aceptado el cargo sin antes ___ las condiciones.", verb: "examinar", answer: "examinar", translation: "Nie przyjąłbym stanowiska bez wcześniejszego przeanalizowania warunków." },
    { sentence: "Sea cual sea el resultado, tendremos que ___ las consecuencias.", verb: "asumir", answer: "asumir", translation: "Niezależnie od wyniku będziemy musieli ponieść konsekwencje." },
    { sentence: "La cuestión no es si podemos hacerlo, ___ si debemos hacerlo.", verb: "sino", answer: "sino", translation: "Pytanie nie brzmi, czy możemy to zrobić, lecz czy powinniśmy." },

    { sentence: "No fue hasta mucho después cuando ___ el alcance de sus palabras.", verb: "entender", answer: "entendí", translation: "Dopiero dużo później zrozumiałem znaczenie jego słów." },
    { sentence: "Aun cuando se ___ todas las medidas, el riesgo no desaparecerá por completo.", verb: "adoptar", answer: "adopten", translation: "Nawet jeśli zostaną podjęte wszystkie środki, ryzyko nie zniknie całkowicie." },
    { sentence: "De haber seguido sus consejos, no ___ en semejante situación.", verb: "encontrarse", answer: "nos habríamos encontrado", translation: "Gdybyśmy posłuchali jego rad, nie znaleźlibyśmy się w takiej sytuacji." },
    { sentence: "No es de extrañar que la decisión ___ tantas críticas.", verb: "suscitar", answer: "suscite", translation: "Nic dziwnego, że decyzja wywołuje tak wiele krytyki." },
    { sentence: "El informe fue elaborado con el fin de que se ___ decisiones fundamentadas.", verb: "tomar", answer: "tomaran", translation: "Raport opracowano po to, aby podejmowano decyzje oparte na faktach." },
    { sentence: "Por mucho que se ___ los plazos, no se garantizará una mejor calidad.", verb: "acortar", answer: "acorten", translation: "Niezależnie od tego, jak bardzo skróci się terminy, nie zagwarantuje to lepszej jakości." },
    { sentence: "No habría surgido el conflicto si ambas partes ___ de buena fe.", verb: "actuar", answer: "hubieran actuado", translation: "Konflikt by nie wybuchł, gdyby obie strony działały w dobrej wierze." },
    { sentence: "Resulta difícil sostener que la medida ___ eficaz.", verb: "ser", answer: "sea", translation: "Trudno utrzymywać, że ten środek jest skuteczny." },
    { sentence: "El comité dio por concluido el debate sin que se ___ alcanzado un consenso.", verb: "haber", answer: "hubiera", translation: "Komitet zakończył debatę, nie osiągnąwszy porozumienia." },
    { sentence: "No por ello ___ que debamos renunciar a nuestros objetivos.", verb: "significar", answer: "significa", translation: "Nie oznacza to jednak, że powinniśmy zrezygnować z naszych celów." }
],


C2: [
    { sentence: "De haber mediado una comunicación más fluida, el malentendido no ___ producido.", verb: "haberse", answer: "se habría", translation: "Gdyby komunikacja przebiegała sprawniej, nie doszłoby do nieporozumienia." },
    { sentence: "No es que la medida ___ carente de fundamento, sino que sus efectos son imprevisibles.", verb: "ser", answer: "sea", translation: "Nie chodzi o to, że środek jest pozbawiony podstaw, lecz o to, że jego skutki są nieprzewidywalne." },
    { sentence: "Por nimio que ___ el detalle, conviene prestarle atención.", verb: "parecer", answer: "parezca", translation: "Choćby szczegół wydawał się błahy, warto zwrócić na niego uwagę." },
    { sentence: "Ni que decir tiene que la decisión ___ consecuencias de largo alcance.", verb: "tener", answer: "tendrá", translation: "Nie trzeba dodawać, że decyzja będzie miała dalekosiężne konsekwencje." },
    { sentence: "De poco habría servido que ___ las advertencias si nadie las hubiera escuchado.", verb: "formular", answer: "se hubieran formulado", translation: "Niewiele dałoby sformułowanie ostrzeżeń, gdyby nikt ich nie wysłuchał." },
    { sentence: "No bien ___ concluido la intervención, se abrió un intenso debate.", verb: "haber", answer: "hubo", translation: "Ledwie zakończono wystąpienie, rozpoczęła się ożywiona debata." },
    { sentence: "Sea como fuere, no podemos ___ que los resultados son insuficientes.", verb: "negar", answer: "negar", translation: "Tak czy inaczej, nie możemy zaprzeczyć, że wyniki są niewystarczające." },
    { sentence: "No se trata de que las conclusiones ___ erróneas, sino de que resultan incompletas.", verb: "ser", answer: "sean", translation: "Nie chodzi o to, że wnioski są błędne, lecz o to, że są niekompletne." },
    { sentence: "Aun a riesgo de que se me ___ de pesimista, prefiero ser realista.", verb: "tildar", answer: "tilde", translation: "Nawet ryzykując, że zostanę uznany za pesymistę, wolę być realistą." },
    { sentence: "No habría habido controversia alguna de haberse ___ con transparencia.", verb: "proceder", answer: "procedido", translation: "Nie byłoby żadnych kontrowersji, gdyby postąpiono transparentnie." },

    { sentence: "Por más que se ___ en minimizar el problema, este sigue siendo grave.", verb: "empeñar", answer: "empeñe", translation: "Choćby nie wiem jak usilnie próbował bagatelizować problem, nadal jest on poważny." },
    { sentence: "No deja de ser paradójico que quienes más exigen ___ los primeros en incumplir las normas.", verb: "ser", answer: "sean", translation: "Paradoksalne jest, że ci, którzy najwięcej wymagają, jako pierwsi łamią zasady." },
    { sentence: "La cuestión dista mucho de ___ resuelta.", verb: "estar", answer: "estar", translation: "Do rozwiązania tej kwestii jest jeszcze bardzo daleko." },
    { sentence: "No es baladí que el documento ___ firmado por ambas partes.", verb: "estar", answer: "esté", translation: "Nie jest bez znaczenia, że dokument został podpisany przez obie strony." },
    { sentence: "De haberlo sabido, otro gallo nos ___.", verb: "cantar", answer: "habría cantado", translation: "Gdybyśmy o tym wiedzieli, sprawy potoczyłyby się inaczej." },
    { sentence: "No por mucho que ___ la evidencia, esta dejará de existir.", verb: "ignorar", answer: "se ignore", translation: "Nawet jeśli będzie się ignorować dowody, nie przestaną one istnieć." },
    { sentence: "El investigador se mostró reticente a que sus resultados ___ publicados prematuramente.", verb: "ser", answer: "fueran", translation: "Badacz niechętnie odniósł się do przedwczesnego opublikowania swoich wyników." },
    { sentence: "Difícilmente ___ una solución duradera sin la participación de todos.", verb: "haber", answer: "habrá", translation: "Trudno będzie znaleźć trwałe rozwiązanie bez udziału wszystkich." },
    { sentence: "Por más que se ___ las cifras, la tendencia general permanece inalterada.", verb: "matizar", answer: "maticen", translation: "Niezależnie od tego, jak bardzo doprecyzuje się dane, ogólna tendencja pozostaje niezmieniona." },
    { sentence: "No es que el argumento ___ inválido, sino que parte de una premisa discutible.", verb: "ser", answer: "sea", translation: "Nie chodzi o to, że argument jest nieważny, lecz o to, że opiera się na dyskusyjnym założeniu." },

    { sentence: "Huelga decir que semejante comportamiento ___ inadmisible.", verb: "resultar", answer: "resulta", translation: "Nie trzeba dodawać, że takie zachowanie jest niedopuszczalne." },
    { sentence: "De no haber sido por su perspicacia, el engaño habría pasado ___.", verb: "desapercibido", answer: "desapercibido", translation: "Gdyby nie jego przenikliwość, oszustwo pozostałoby niezauważone." },
    { sentence: "No se habría llegado a semejante extremo si se ___ actuado con sensatez.", verb: "haber", answer: "hubiera", translation: "Nie doszłoby do takiej skrajności, gdyby postąpiono rozsądnie." },
    { sentence: "Por mucho que se ___ las apariencias, la contradicción resulta evidente.", verb: "salvar", answer: "salven", translation: "Choćby nie wiem jak próbowano zachować pozory, sprzeczność jest oczywista." },
    { sentence: "Es preciso que se ___ en consideración todos los matices.", verb: "tener", answer: "tengan", translation: "Należy wziąć pod uwagę wszystkie niuanse." },
    { sentence: "A falta de que se ___ los últimos detalles, el acuerdo puede darse por cerrado.", verb: "ultimar", answer: "ultimen", translation: "Pozostaje dopracować ostatnie szczegóły, zanim porozumienie będzie można uznać za zawarte." },
    { sentence: "No habría suscitado tanta polémica de haberse ___ con mayor tacto.", verb: "formular", answer: "formulado", translation: "Nie wywołałoby to tak dużych kontrowersji, gdyby sformułowano to z większym wyczuciem." },
    { sentence: "El texto está redactado de tal manera que apenas ___ margen para la interpretación.", verb: "dejar", answer: "deja", translation: "Tekst jest zredagowany w taki sposób, że pozostawia niewiele miejsca na interpretację." },
    { sentence: "Por lo que ___, las negociaciones han llegado a un punto muerto.", verb: "trascender", answer: "ha trascendido", translation: "Z tego, co wiadomo, negocjacje znalazły się w martwym punkcie." },
    { sentence: "No es cuestión de ___ quién tiene la culpa, sino de encontrar una salida.", verb: "determinar", answer: "determinar", translation: "Nie chodzi o ustalenie, kto jest winny, lecz o znalezienie wyjścia z sytuacji." },

    { sentence: "Por improbable que ___ la hipótesis, merece ser examinada.", verb: "resultar", answer: "resulte", translation: "Choć hipoteza wydaje się mało prawdopodobna, zasługuje na zbadanie." },
    { sentence: "No se puede soslayar el hecho de que las circunstancias ___ cambiado.", verb: "haber", answer: "han", translation: "Nie można pominąć faktu, że okoliczności uległy zmianie." },
    { sentence: "De haber prevalecido el sentido común, no ___ tantas dificultades.", verb: "surgir", answer: "habrían surgido", translation: "Gdyby zwyciężył zdrowy rozsądek, nie pojawiłoby się tyle trudności." },
    { sentence: "No hay por qué ___ las consecuencias de nuestras decisiones.", verb: "eludir", answer: "eludir", translation: "Nie ma powodu, by unikać konsekwencji naszych decyzji." },
    { sentence: "El portavoz se expresó como si ___ en posesión de toda la información.", verb: "estar", answer: "estuviera", translation: "Rzecznik wypowiadał się tak, jakby dysponował wszystkimi informacjami." },
    { sentence: "Por mucho que ___ sus méritos, no podemos pasar por alto sus errores.", verb: "reconocer", answer: "reconozcamos", translation: "Choćbyśmy nie wiem jak doceniali jego zasługi, nie możemy pomijać jego błędów." },
    { sentence: "La medida se adoptó a fin de que no ___ dudas sobre el procedimiento.", verb: "haber", answer: "hubiera", translation: "Środek przyjęto po to, aby nie było wątpliwości co do procedury." },
    { sentence: "No cabe sino ___ que el planteamiento inicial era equivocado.", verb: "admitir", answer: "admitir", translation: "Nie pozostaje nic innego, jak przyznać, że początkowe założenie było błędne." },
    { sentence: "Por si no ___ suficientemente claro, volveré a explicarlo.", verb: "quedar", answer: "ha quedado", translation: "Na wypadek gdyby nie było to wystarczająco jasne, wyjaśnię to ponownie." },
    { sentence: "No es que se ___ de falta de voluntad, sino de recursos.", verb: "tratar", answer: "trate", translation: "Nie chodzi o brak chęci, lecz o brak środków." },

    { sentence: "De haber contado con información fidedigna, la decisión ___ otra.", verb: "ser", answer: "habría sido", translation: "Gdyby dysponowano wiarygodnymi informacjami, decyzja byłaby inna." },
    { sentence: "Por mucho que se ___ en el asunto, no se hallará una respuesta sencilla.", verb: "ahondar", answer: "ahonde", translation: "Choćby nie wiem jak zagłębiać się w tę sprawę, nie znajdzie się prostej odpowiedzi." },
    { sentence: "Es menester que todos los participantes ___ las condiciones establecidas.", verb: "acatar", answer: "acaten", translation: "Konieczne jest, aby wszyscy uczestnicy przestrzegali ustalonych warunków." },
    { sentence: "No habría prosperado la iniciativa de no ___ contado con apoyo suficiente.", verb: "haber", answer: "haber", translation: "Inicjatywa nie odniosłaby sukcesu, gdyby nie miała wystarczającego poparcia." },
    { sentence: "La situación es harto más compleja de lo que inicialmente se ___.", verb: "suponer", answer: "suponía", translation: "Sytuacja jest znacznie bardziej złożona, niż początkowo zakładano." },
    { sentence: "No es de recibo que se ___ semejante trato a los trabajadores.", verb: "dispensar", answer: "dispense", translation: "Nie do przyjęcia jest traktowanie pracowników w taki sposób." },
    { sentence: "Por mucho que se ___ en ello, no se puede alterar lo sucedido.", verb: "insistir", answer: "insista", translation: "Choćby nie wiem jak nalegać, nie można zmienić tego, co się wydarzyło." },
    { sentence: "El resultado no deja lugar a dudas: la estrategia ___ fracasado.", verb: "haber", answer: "ha", translation: "Wynik nie pozostawia wątpliwości: strategia poniosła porażkę." },
    { sentence: "No habría sido necesario intervenir si el conflicto se ___ resuelto a tiempo.", verb: "haber", answer: "hubiera", translation: "Interwencja nie byłaby konieczna, gdyby konflikt rozwiązano na czas." },
    { sentence: "Aun cuando ___ cierto lo que afirma, su conclusión no se sostiene.", verb: "ser", answer: "fuera", translation: "Nawet gdyby to, co twierdzi, było prawdą, jego wniosek nie jest przekonujący." },

    { sentence: "No se trata de que el proyecto ___ inviable, sino de que exige una inversión considerable.", verb: "ser", answer: "sea", translation: "Nie chodzi o to, że projekt jest niewykonalny, lecz o to, że wymaga znacznej inwestycji." },
    { sentence: "De haber actuado con mayor diligencia, se ___ evitado el contratiempo.", verb: "haber", answer: "habría", translation: "Gdyby działano z większą starannością, uniknięto by komplikacji." },
    { sentence: "Por más que se ___ en ocultarlo, la información terminará saliendo a la luz.", verb: "insistir", answer: "insista", translation: "Choćby nie wiem jak usilnie próbowano to ukryć, informacja w końcu wyjdzie na jaw." },
    { sentence: "No es baladí que la decisión ___ sido adoptada sin consulta previa.", verb: "haber", answer: "haya", translation: "Nie jest bez znaczenia, że decyzję podjęto bez wcześniejszych konsultacji." },
    { sentence: "El argumento, lejos de ___ concluyente, plantea nuevas dudas.", verb: "ser", answer: "ser", translation: "Argument, zamiast być rozstrzygający, rodzi nowe wątpliwości." },
    { sentence: "Por si ___ poco, el presupuesto también ha sido reducido.", verb: "ser", answer: "fuera", translation: "Jakby tego było mało, budżet również został ograniczony." },
    { sentence: "No habría reaccionado de ese modo si no se le ___ provocado.", verb: "haber", answer: "hubiera", translation: "Nie zareagowałby w ten sposób, gdyby go nie sprowokowano." },
    { sentence: "Conviene no perder de vista que toda decisión ___ aparejada una responsabilidad.", verb: "llevar", answer: "lleva", translation: "Warto pamiętać, że każda decyzja wiąże się z odpowiedzialnością." },
    { sentence: "No hay argumento que ___ por sí solo semejante conclusión.", verb: "justificar", answer: "justifique", translation: "Nie ma argumentu, który sam w sobie uzasadniałby taki wniosek." },
    { sentence: "De no haber mediado su intervención, el acuerdo no ___ alcanzado.", verb: "haberse", answer: "se habría", translation: "Gdyby nie jego interwencja, porozumienie nie zostałoby osiągnięte." },

    { sentence: "Por mucho que ___ las diferencias, ambas posturas comparten un punto de partida.", verb: "acentuar", answer: "se acentúen", translation: "Choćby różnice były coraz bardziej widoczne, oba stanowiska mają wspólny punkt wyjścia." },
    { sentence: "No se puede dar por sentado que la solución ___ definitiva.", verb: "ser", answer: "sea", translation: "Nie można zakładać, że rozwiązanie jest ostateczne." },
    { sentence: "De haberlo planteado de otra manera, quizá no ___ tanta resistencia.", verb: "encontrar", answer: "habría encontrado", translation: "Gdyby przedstawił to inaczej, być może nie napotkałby tak dużego oporu." },
    { sentence: "El documento fue redactado de modo que no ___ lugar a interpretaciones ambiguas.", verb: "dar", answer: "diera", translation: "Dokument zredagowano w taki sposób, aby nie pozostawiał miejsca na niejednoznaczne interpretacje." },
    { sentence: "No es que ___ de acuerdo con todo, pero reconozco sus méritos.", verb: "estar", answer: "esté", translation: "Nie chodzi o to, że zgadzam się ze wszystkim, ale uznaję jego zasługi." },
    { sentence: "A falta de que se ___ los últimos flecos, el proyecto está prácticamente terminado.", verb: "resolver", answer: "resuelvan", translation: "Pozostaje rozwiązać ostatnie drobne kwestie, a projekt będzie praktycznie ukończony." },
    { sentence: "No habría tenido semejante repercusión si no se ___ difundido ampliamente.", verb: "haber", answer: "hubiera", translation: "Nie miałoby to takiego rozgłosu, gdyby nie zostało szeroko rozpowszechnione." },
    { sentence: "Por más que ___ en la misma dirección, no siempre alcanzaremos el mismo resultado.", verb: "remar", answer: "rememos", translation: "Choćbyśmy wszyscy działali w tym samym kierunku, nie zawsze osiągniemy ten sam wynik." },
    { sentence: "No deja de sorprender que semejante error ___ inadvertido durante tanto tiempo.", verb: "pasar", answer: "haya pasado", translation: "Zaskakujące jest, że tak poważny błąd pozostawał niezauważony przez tak długi czas." },
    { sentence: "Sea cual sea la decisión que finalmente ___, habrá que asumir sus consecuencias.", verb: "adoptar", answer: "se adopte", translation: "Niezależnie od tego, jaka decyzja zostanie ostatecznie podjęta, trzeba będzie ponieść jej konsekwencje." },

    { sentence: "No habría sido posible sin que previamente se ___ las condiciones necesarias.", verb: "establecer", answer: "hubieran establecido", translation: "Nie byłoby to możliwe, gdyby wcześniej nie ustalono niezbędnych warunków." },
    { sentence: "Por mucho que se ___ el mérito de la iniciativa, no debe ignorarse su coste.", verb: "reconocer", answer: "reconozca", translation: "Choćby nie wiem jak doceniać zalety inicjatywy, nie należy ignorować jej kosztów." },
    { sentence: "No es cuestión de que cada cual ___ su propia interpretación.", verb: "imponer", answer: "imponga", translation: "Nie chodzi o to, aby każdy narzucał własną interpretację." },
    { sentence: "El debate habría sido más fructífero de haberse ___ argumentos concretos.", verb: "aportar", answer: "aportado", translation: "Debata byłaby bardziej owocna, gdyby przedstawiono konkretne argumenty." },
    { sentence: "No cabe la menor duda de que el contexto ___ decisivo.", verb: "resultar", answer: "resulta", translation: "Nie ma najmniejszych wątpliwości, że kontekst okazuje się decydujący." },
    { sentence: "Aun cuando ___ matices por aclarar, la propuesta merece consideración.", verb: "quedar", answer: "queden", translation: "Nawet jeśli pozostają niuanse wymagające wyjaśnienia, propozycja zasługuje na rozważenie." },
    { sentence: "De haber conocido las implicaciones, difícilmente ___ semejante compromiso.", verb: "asumir", answer: "habría asumido", translation: "Gdybym znał konsekwencje, raczej nie podjąłbym się takiego zobowiązania." },
    { sentence: "No se trata de buscar culpables, sino de ___ responsabilidades.", verb: "depurar", answer: "depurar", translation: "Nie chodzi o szukanie winnych, lecz o ustalenie odpowiedzialności." },
    { sentence: "Por más que se ___ en sentido contrario, los datos son concluyentes.", verb: "argumentar", answer: "argumente", translation: "Choćby argumentowano na odwrót, dane są jednoznaczne." },
    { sentence: "No habría suscitado tanta desconfianza de haberse ___ con mayor transparencia.", verb: "gestionar", answer: "gestionado", translation: "Nie wzbudziłoby to tak dużej nieufności, gdyby zarządzano tym w sposób bardziej przejrzysty." },

    { sentence: "El problema no estriba en que falten recursos, ___ en que se distribuyen de manera desigual.", verb: "sino", answer: "sino", translation: "Problem nie polega na braku zasobów, lecz na ich nierównym podziale." },
    { sentence: "No por ello ___ que debamos renunciar a cualquier iniciativa.", verb: "significar", answer: "significa", translation: "Nie oznacza to jednak, że powinniśmy rezygnować z każdej inicjatywy." },
    { sentence: "De no haberse producido aquella filtración, el asunto no ___ tanta notoriedad.", verb: "adquirir", answer: "habría adquirido", translation: "Gdyby nie doszło do tamtego wycieku, sprawa nie zyskałaby takiego rozgłosu." },
    { sentence: "Es harto improbable que semejante propuesta ___ aceptada sin modificaciones.", verb: "ser", answer: "sea", translation: "Jest bardzo mało prawdopodobne, aby taka propozycja została przyjęta bez zmian." },
    { sentence: "Por mucho que ___ las circunstancias, debemos mantener la coherencia.", verb: "variar", answer: "varíen", translation: "Niezależnie od tego, jak bardzo zmienią się okoliczności, musimy zachować spójność." },
    { sentence: "No habría tenido sentido que ___ sin haber consultado antes a los expertos.", verb: "actuar", answer: "actuáramos", translation: "Nie miałoby sensu, gdybyśmy działali bez wcześniejszej konsultacji z ekspertami." },
    { sentence: "La conclusión se desprende de los datos, por más que algunos la ___.", verb: "cuestionar", answer: "cuestionen", translation: "Wniosek wynika z danych, choć niektórzy go kwestionują." },
    { sentence: "No es que el planteamiento ___ novedoso, sino que está bien fundamentado.", verb: "ser", answer: "sea", translation: "Nie chodzi o to, że założenie jest nowatorskie, lecz o to, że jest dobrze uzasadnione." },
    { sentence: "De haber sido advertidos, los responsables ___ las medidas oportunas.", verb: "adoptar", answer: "habrían adoptado", translation: "Gdyby osoby odpowiedzialne zostały ostrzeżone, podjęłyby odpowiednie działania." },
    { sentence: "No cabe sino ___ que el desenlace era difícil de prever.", verb: "reconocer", answer: "reconocer", translation: "Nie pozostaje nic innego, jak przyznać, że zakończenie było trudne do przewidzenia." }
],

            
        }
        
    };

    const allQuestions = exercises[language]?.[level];

if (!allQuestions || allQuestions.length === 0) {
    workspace.innerHTML = `
        <div class="surface-card ld-exercise-setup">
            <h2>Ten poziom jest jeszcze w przygotowaniu.</h2>
            <p>Wkrótce dodamy kolejne zadania.</p>
            <button class="secondary-button" onclick="ldExerciseRenderSetup()">Wróć</button>
        </div>
    `;
    return;
}

// Losowanie 10 pytań z całej puli, bez powtórek
const questions = [...allQuestions]
    .sort(() => Math.random() - 0.5)
    .slice(0, 10);

    let current = 0;
    let score = 0;
    let answered = false;

    function normalizeAnswer(value) {
        return value
            .trim()
            .toLocaleLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, " ");
    }

    function renderQuestion() {
        const question = questions[current];
        answered = false;

        const progress = Math.round((current / questions.length) * 100);

        workspace.innerHTML = `
            <div class="ld-exercise-container">

                <div class="ld-exercise-topbar">
                    <button class="ld-exercise-exit" id="ld-exercise-exit">
                        ← Wróć
                    </button>
                    <span class="ld-exercise-language">
                        ${language.toUpperCase()} · ${level}
                    </span>
                </div>

                <div class="ld-exercise-card">

                    <div class="ld-exercise-progress-info">
                        <span>Twoje ćwiczenie</span>
                        <strong>${current + 1} z ${questions.length}</strong>
                    </div>

                    <div class="ld-exercise-progress-track">
                        <div class="ld-exercise-progress-fill"
                             style="width: ${progress}%"></div>
                    </div>

                    <div class="ld-exercise-content">

                        <div class="ld-exercise-step-icon">✎</div>

                        <span class="ld-exercise-eyebrow">
                            UZUPEŁNIANIE LUK
                        </span>

                        <h2>Uzupełnij zdanie</h2>

                        <p class="ld-exercise-instruction">
                            Wpisz brakującą formę lub słowo.
                        </p>

                        <div class="ld-exercise-sentence">
                            ${question.sentence.replace(
                                "___",
                                `<span class="ld-exercise-blank">_____</span>`
                            )}
                        </div>

                        <div class="ld-exercise-verb">
                            Czasownik:
                            <strong>${question.verb}</strong>
                        </div>

                        <div class="ld-exercise-input-area">
                            <input
                                type="text"
                                id="ld-exercise-answer"
                                placeholder="Wpisz swoją odpowiedź..."
                                autocomplete="off"
                                spellcheck="false"
                            >
                        </div>

                        <div id="ld-exercise-feedback"
                             class="ld-exercise-feedback"
                             aria-live="polite"></div>

                        <div id="ld-exercise-translation"
                             class="ld-exercise-translation"></div>

                    </div>

                    <div class="ld-exercise-bottom">

                        <div class="ld-exercise-score">
                            <span>Poprawne odpowiedzi</span>
                            <strong>${score} / ${questions.length}</strong>
                        </div>

                        <button class="primary-button"
                                id="ld-exercise-check">
                            Sprawdź odpowiedź
                            <span>→</span>
                        </button>

                    </div>

                </div>
            </div>
        `;

        const input = document.getElementById("ld-exercise-answer");
        const checkButton = document.getElementById("ld-exercise-check");

        const feedback = document.getElementById("ld-exercise-feedback");
        const translation = document.getElementById("ld-exercise-translation");

        document.getElementById("ld-exercise-exit").addEventListener("click", () => {
            ldExerciseRenderSetup();
        });

        input.focus();

        function checkAnswer() {
            if (answered) return;

            const answer = normalizeAnswer(input.value);
            const correctAnswer = normalizeAnswer(question.answer);

            if (!answer) {
                feedback.textContent = "Najpierw wpisz odpowiedź.";
                feedback.className = "ld-exercise-feedback is-warning";
                return;
            }

            answered = true;
            input.disabled = true;

            if (answer === correctAnswer) {
                score++;

                feedback.innerHTML = `
                    <span class="ld-feedback-icon">✓</span>
                    <div>
                        <strong>Świetnie! Poprawna odpowiedź.</strong>
                        <p>Tak trzymaj!</p>
                    </div>
                `;

                feedback.className = "ld-exercise-feedback is-correct";

            } else {
    feedback.innerHTML = `
        <span class="ld-feedback-icon">✕</span>
        <div>
            <strong>Nie tym razem!</strong>
            <p class="ld-correct-answer">
                Poprawna odpowiedź:
                <b>${question.answer}</b>
            </p>
        </div>
    `;

    feedback.className = "ld-exercise-feedback is-wrong";
}

            translation.innerHTML = `
                <span>Znaczenie zdania</span>
                <strong>${question.translation}</strong>
            `;

            checkButton.innerHTML = current === questions.length - 1
                ? `Zobacz wynik <span>→</span>`
                : `Następne pytanie <span>→</span>`;

            document.querySelector(".ld-exercise-score strong").textContent =
                `${score} / ${questions.length}`;
        }

        checkButton.addEventListener("click", () => {
            if (!answered) {
                checkAnswer();
            } else {
                current++;

                if (current < questions.length) {
                    renderQuestion();
                } else {
                    renderSummary();
                }
            }
        });

        input.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                if (!answered) {
                    checkAnswer();
                } else {
                    checkButton.click();
                }
            }
        });
    }

    function renderSummary() {
    const total = questions.length;
    const wrong = total - score;
    const percentage = Math.round((score / total) * 100);

    let zoneClass = "zone-green";
    let icon = "🏆";
    let title = "Gratulacje! Świetna robota!";
    let message = "Wszystko idzie znakomicie. Tak trzymaj!";

    if (percentage <= 40) {
        zoneClass = "zone-red";
        icon = "💪";
        title = "Nie poddawaj się!";
        message = "Poćwicz jeszcze trochę — za każdym razem będzie coraz lepiej!";
    } else if (percentage < 70) {
        zoneClass = "zone-orange";
        icon = "✨";
        title = "Całkiem nieźle!";
        message = "Jesteś w połowie drogi. Jeszcze trochę powtórek i dasz radę!";
    } else if (percentage === 100) {
        title = "Perfekcyjnie! 100%!";
        message = "Wszystkie odpowiedzi są poprawne. Mistrzostwo!";
    }

    workspace.innerHTML = `
        <div class="ld-summary-wrapper">
            <div class="ld-summary-card ${zoneClass}">
                <div class="ld-summary-trophy">${icon}</div>

                <span class="ld-summary-eyebrow">ĆWICZENIE ZAKOŃCZONE</span>
                <h2 class="ld-summary-title">${title}</h2>
                <p class="ld-summary-message">${message}</p>

                <div class="ld-summary-tiles">
                    <div class="ld-summary-tile">
                        <strong>${total}</strong>
                        <span>Przerobione</span>
                    </div>
                    <div class="ld-summary-tile">
                        <strong>${score}</strong>
                        <span>Poprawne</span>
                    </div>
                    <div class="ld-summary-tile">
                        <strong>${wrong}</strong>
                        <span>Błędne</span>
                    </div>
                </div>

                <div class="ld-summary-progress-box">
                    <div class="ld-summary-progress-header">
                        <span>Twój wynik</span>
                        <span class="ld-summary-percent">${percentage}%</span>
                    </div>
                    <div class="ld-summary-progress-track">
                        <div class="ld-summary-progress-fill" style="width: ${percentage}%;"></div>
                    </div>
                </div>

                <div class="ld-summary-buttons">
                    <button class="ld-summary-btn ld-summary-btn-primary" id="ld-exercise-repeat">
                        Spróbuj ponownie
                    </button>
                    <button class="ld-summary-btn ld-summary-btn-secondary" id="ld-exercise-back">
                        Wróć do wyboru →
                    </button>
                </div>
            </div>
        </div>
    `;

    // Konfetti tylko w strefie zielonej (70–100%)
    if (percentage >= 70) {
        launchSummaryConfetti();
    }

    document.getElementById("ld-exercise-repeat").addEventListener("click", () => {
        ldExerciseStart(language, level);
    });

    document.getElementById("ld-exercise-back").addEventListener("click", () => {
        ldExerciseRenderSetup();
    });
}

function launchSummaryConfetti() {
    const colors = ["#22c55e", "#4ade80", "#facc15", "#60a5fa", "#a78bfa", "#fb923c"];
    const container = document.createElement("div");
    container.className = "ld-confetti-container";
    document.body.appendChild(container);

    for (let i = 0; i < 65; i++) {
        const piece = document.createElement("span");
        piece.className = "ld-confetti-piece";
        piece.style.left = Math.random() * 100 + "vw";
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDuration = (2.2 + Math.random() * 1.8) + "s";
        piece.style.animationDelay = (Math.random() * 0.4) + "s";
        piece.style.transform = `rotate(${Math.random() * 360}deg)`;
        container.appendChild(piece);
    }

    setTimeout(() => container.remove(), 4500);
}

    renderQuestion();
}




ldExercisePrepare();
// ==========================================
// 1. POZIOMY A1–C2 + PRZYCISK ZWIJANIA + AUTO CEL DZIENNY
// ==========================================
(() => {
    let activeLevel = null;
    const GOAL_VALUES = [2, 3, 4, 5];

    function getTodayGoal() {
        const d = new Date();
        const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
        return GOAL_VALUES[seed % GOAL_VALUES.length];
    }

    function replaceGoalSelectWithBadge() {
        const goal = getTodayGoal();
        if (typeof ldDailyGoal !== "undefined") {
            ldDailyGoal = goal;
        }
        document.querySelectorAll("#ld-daily-goal").forEach(select => {
            const badge = document.createElement("span");
            badge.className = "ld-auto-goal-badge";
            badge.textContent = `Cel na dziś: ${goal}`;
            select.replaceWith(badge);
        });
    }

    replaceGoalSelectWithBadge();
    const goalObserver = new MutationObserver(() => {
        if (document.getElementById("ld-daily-goal")) {
            replaceGoalSelectWithBadge();
        }
    });
    goalObserver.observe(document.body, { childList: true, subtree: true });

    function syncLevelCards() {
        document.querySelectorAll("#learning .level-card").forEach(card => {
            const btn = card.querySelector("[data-level]");
            if (!btn) return;

            const level = btn.dataset.level;
            const progress = typeof ldLearnGetLevelProgress === "function"
                ? ldLearnGetLevelProgress(level)
                : 0;

            const fill = card.querySelector(".progress-value");
            if (fill) fill.style.width = `${progress}%`;

            const label = card.querySelector(".level-progress");
            if (label) label.textContent = `${progress}% ukończono`;

            const isSelected = activeLevel === level;
            card.classList.toggle("selected-level", isSelected);
            btn.classList.toggle("primary-button", isSelected);
            btn.classList.toggle("secondary-button", !isSelected);
        });
    }

    function hideLevelPanel() {
        activeLevel = null;
        const details = document.getElementById("level-details");
        if (details) {
            details.classList.add("is-hidden");
            details.style.setProperty("display", "none", "important");
        }
        syncLevelCards();
    }

    function ensureCloseButton() {
        const details = document.getElementById("level-details");
        if (!details) return;

        const existingBar = details.querySelector(".ld-level-collapse-bar");
        if (existingBar) existingBar.remove();

        const bar = document.createElement("div");
        bar.className = "ld-level-collapse-bar";

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.id = "ld-level-collapse-btn";
        closeBtn.className = "ld-level-collapse-btn";
        closeBtn.innerHTML = "Zwiń poziom <span>×</span>";
        closeBtn.addEventListener("click", hideLevelPanel);

        bar.appendChild(closeBtn);
        details.prepend(bar);
    }

    function showLevelPanel(level) {
        const details = document.getElementById("level-details");
        if (!details) return;

        activeLevel = level;
        details.classList.remove("is-hidden");
        details.style.removeProperty("display");

        if (typeof ldLearnRenderLevel === "function") {
            ldLearnRenderLevel(level);
        }

        ensureCloseButton();
        setTimeout(ensureCloseButton, 0);
        syncLevelCards();
        details.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    document.addEventListener("click", (e) => {
        const btn = e.target.closest("#learning [data-level]");
        if (!btn) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        const level = btn.dataset.level;
        if (activeLevel === level) {
            hideLevelPanel();
        } else {
            showLevelPanel(level);
        }
    }, true);

    document.addEventListener("change", (e) => {
        if (!e.target.closest("[data-learn-level][data-learn-topic]")) return;
        setTimeout(() => {
            syncLevelCards();
            ensureCloseButton();
            replaceGoalSelectWithBadge();
        }, 0);
    });

    // Niezawodne działanie przycisku "Zwiń poziom ×"
    document.addEventListener("click", (e) => {
        const collapseBtn = e.target.closest("#ld-level-collapse-btn");
        if (!collapseBtn) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        hideLevelPanel();
    }, true);

    hideLevelPanel();
})();

// ==========================================
// 2. MINIMALISTYCZNA DATA (SKRÓT -> HOVER -> KALENDARZ)
// ==========================================
(() => {
    const SHORT_DAYS = ["nd.", "pn.", "wt.", "śr.", "czw.", "pt.", "sob."];
    const SHORT_MONTHS = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

    function getFormattedDates() {
        const now = new Date();
        const shortText = `${SHORT_DAYS[now.getDay()]} ${now.getDate()} ${SHORT_MONTHS[now.getMonth()]}`;
        const fullText = now.toLocaleDateString("pl-PL", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
        return { shortText, fullText, now };
    }

    function openTodayInCalendar() {
        const calendarNav = Array.from(document.querySelectorAll("nav a, nav button, aside a, aside button, [data-tab], [data-section]"))
            .find(el => {
                const txt = (el.textContent || "").toLowerCase();
                const dt = (el.dataset.tab || el.dataset.section || el.getAttribute("href") || "").toLowerCase();
                return txt.includes("kalendarz") || dt.includes("calendar") || dt.includes("kalendarz");
            });

        if (calendarNav) {
            calendarNav.click();
        } else {
            const calSection = document.getElementById("calendar") || document.getElementById("kalendarz");
            if (calSection) calSection.scrollIntoView({ behavior: "smooth" });
        }

        setTimeout(() => {
            const todayBtn = Array.from(document.querySelectorAll("button, .fc-today-button"))
                .find(b => /dziś|dzisiaj|today/i.test(b.textContent || ""));
            if (todayBtn) todayBtn.click();
        }, 80);
    }

    function initTopbarDate() {
        const header = document.querySelector("header, .topbar, .top-bar, .main-header");
        if (!header) return;

        header.querySelectorAll("span, div, p, time").forEach(el => {
            if (el.children.length > 0) return;
            const text = (el.textContent || "").trim();
            if (/\d{4}/.test(text) && text.length < 40 && !el.dataset.ldDateReady) {
                const { shortText, fullText } = getFormattedDates();
                el.dataset.ldDateReady = "1";
                el.classList.add("ld-date-pill");
                el.textContent = shortText;
                el.title = "Przejdź do kalendarza";

                el.addEventListener("mouseenter", () => {
                    el.textContent = fullText;
                });
                el.addEventListener("mouseleave", () => {
                    el.textContent = shortText;
                });
                el.addEventListener("click", (e) => {
                    e.preventDefault();
                    openTodayInCalendar();
                });
            }
        });
    }

    initTopbarDate();
    setTimeout(initTopbarDate, 100);
})();

// ==========================================
// 3. DYNAMICZNY AKCENT NA PRZYCISKACH I DZISIEJSZEJ DACIE W KALENDARZU
// ==========================================
(() => {
    function applyCalendarAccent() {
        const cal = document.getElementById("calendar") || document.getElementById("kalendarz") || document.body;
        if (!cal) return;

        cal.querySelectorAll("button").forEach(btn => {
            const txt = (btn.textContent || "").trim().toLowerCase();
            if (txt === "przejdź" || txt.includes("dodaj wydarzenie")) {
                btn.classList.add("ld-cal-accent-btn");
            }
        });

        const todayNum = String(new Date().getDate());
        cal.querySelectorAll("span, div").forEach(el => {
            if (el.children.length > 0) return;
            if ((el.textContent || "").trim() !== todayNum) return;
            const bg = getComputedStyle(el).backgroundColor;
            if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" && bg !== "rgb(255, 255, 255)") {
                el.classList.add("ld-cal-today-circle");
            }
        });
    }

    applyCalendarAccent();
    setTimeout(applyCalendarAccent, 150);
    document.addEventListener("click", () => setTimeout(applyCalendarAccent, 60));
})();
// ==========================================
// 4. TYDZIEŃ / MIESIĄC / ROK (PEWNY INLINE) + APPLE WYBÓR ROKU
// ==========================================
(() => {
    const VIEW_LABELS = ["tydzień", "miesiąc", "rok"];
    let activeLabel = "tydzień";

    function paintViewTabs() {
        const buttons = Array.from(document.querySelectorAll("button")).filter(b =>
            VIEW_LABELS.includes((b.textContent || "").trim().toLowerCase())
        );
        if (!buttons.length) return;

        buttons.forEach(btn => {
            const label = (btn.textContent || "").trim().toLowerCase();
            btn.classList.add("ld-cal-view-btn");

            if (label === activeLabel) {
                btn.style.setProperty("background", "color-mix(in srgb, var(--accent, var(--accent-color, var(--primary-color, #7c6cf0))) 16%, transparent)", "important");
                btn.style.setProperty("color", "var(--accent, var(--accent-color, var(--primary-color, #5b50d6)))", "important");
                btn.style.setProperty("font-weight", "600", "important");
                btn.style.setProperty("box-shadow", "0 1px 4px rgba(0, 0, 0, 0.08)", "important");
            } else {
                btn.style.setProperty("background", "transparent", "important");
                btn.style.setProperty("color", "#6e6e73", "important");
                btn.style.setProperty("font-weight", "500", "important");
                btn.style.setProperty("box-shadow", "none", "important");
            }
        });
    }

   function enhanceYearPicker() {
        const inputs = Array.from(document.querySelectorAll('input[type="number"]'));
        inputs.forEach(input => {
            if (input.dataset.ldYearEnhanced) return;
            const currentVal = Number(input.value);
            if (!(currentVal >= 1900 && currentVal <= 2200)) return;
            input.dataset.ldYearEnhanced = "1";
            input.classList.add("ld-year-hidden-input");

            // Szukamy przycisku "Przejdź" obok, żeby klikać go automatycznie po wyborze roku
            const goBtn = Array.from(input.parentElement.parentElement?.querySelectorAll("button") || [])
                .find(b => (b.textContent || "").trim().toLowerCase() === "przejdź");

            const picker = document.createElement("div");
            picker.className = "ld-year-picker";

            const trigger = document.createElement("button");
            trigger.type = "button";
            trigger.className = "ld-year-trigger";
            trigger.innerHTML = `<span class="ld-year-val">${currentVal}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

            const popover = document.createElement("div");
            popover.className = "ld-year-popover";

            let pageStart = Math.floor(currentVal / 12) * 12;

            function renderGrid() {
                const selectedYear = Number(input.value) || currentVal;
                popover.innerHTML = `
                    <div class="ld-year-popover-header">
                        <button type="button" class="ld-year-nav-btn" data-dir="-1">&#8249;</button>
                        <span class="ld-year-range-label">${pageStart} – ${pageStart + 11}</span>
                        <button type="button" class="ld-year-nav-btn" data-dir="1">&#8250;</button>
                    </div>
                    <div class="ld-year-grid">
                        ${Array.from({ length: 12 }, (_, i) => {
                            const y = pageStart + i;
                            return `<button type="button" class="ld-year-option ${y === selectedYear ? "is-selected" : ""}" data-year="${y}">${y}</button>`;
                        }).join("")}
                    </div>
                `;

                popover.querySelectorAll(".ld-year-nav-btn").forEach(btn => {
                    btn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        pageStart += Number(btn.dataset.dir) * 12;
                        renderGrid();
                    });
                });

                popover.querySelectorAll(".ld-year-option").forEach(btn => {
                    btn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        const y = Number(btn.dataset.year);
                        input.value = y;
                        trigger.querySelector(".ld-year-val").textContent = y;
                        input.dispatchEvent(new Event("input", { bubbles: true }));
                        input.dispatchEvent(new Event("change", { bubbles: true }));
                        picker.classList.remove("is-open");
                        if (goBtn) goBtn.click();
                    });
                });
            }

            trigger.addEventListener("click", (e) => {
                e.stopPropagation();
                pageStart = Math.floor((Number(input.value) || currentVal) / 12) * 12;
                renderGrid();
                picker.classList.toggle("is-open");
            });

            document.addEventListener("click", (e) => {
                if (!picker.contains(e.target)) picker.classList.remove("is-open");
            });

            input.parentNode.insertBefore(picker, input);
            picker.appendChild(trigger);
     picker.appendChild(popover);
            picker.appendChild(input);
        });
    }

    document.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (btn) {
            const label = (btn.textContent || "").trim().toLowerCase();
            if (VIEW_LABELS.includes(label)) {
                activeLabel = label;
            }
        }
        setTimeout(() => {
            paintViewTabs();
            enhanceYearPicker();
        }, 30);
    });

    paintViewTabs();
    enhanceYearPicker();
    setTimeout(() => {
        paintViewTabs();
        enhanceYearPicker();
    }, 200);
})(); // <-- TU zamykamy sekcję 4!
// ==========================================
// 5. MENU ROZWIJANE Z AWATARA (U) W GÓRNYM PASKU
// ==========================================
(() => {
    function openSettingsPage() {
        const settingsLink = document.querySelector('.nav-link[data-page="settings"]');
        if (settingsLink) settingsLink.click();
    }

    function openAccountPage() {
        const accountLink = document.querySelector('.nav-link[data-page="account"], .nav-link[data-page="profile"]');
        if (accountLink) {
            accountLink.click();
        } else {
            openSettingsPage();
        }
    }

    function initAvatarMenu() {
        const avatar = document.querySelector(".topbar .avatar");
        if (!avatar || avatar.dataset.ldMenuReady) return;
        avatar.dataset.ldMenuReady = "1";
        avatar.style.cursor = "pointer";

        const wrap = document.createElement("div");
        wrap.className = "ld-avatar-wrap";

        avatar.parentNode.insertBefore(wrap, avatar);
        wrap.appendChild(avatar);

        const menu = document.createElement("div");
        menu.className = "ld-avatar-menu";
        menu.innerHTML = `
            <button type="button" class="ld-avatar-menu-item" data-action="account">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
                Moje konto
            </button>
            <div class="ld-avatar-menu-divider"></div>
            <button type="button" class="ld-avatar-menu-item" data-action="settings">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09c-.658.003-1.25.396-1.51 1z"></path>
                </svg>
                Ustawienia
            </button>
        `;

        wrap.appendChild(menu);

        avatar.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            wrap.classList.toggle("is-open");
        });

        menu.addEventListener("click", (e) => {
            const btn = e.target.closest(".ld-avatar-menu-item");
            if (!btn) return;
            wrap.classList.remove("is-open");

            if (btn.dataset.action === "settings") {
                openSettingsPage();
            } else if (btn.dataset.action === "account") {
                openAccountPage();
            }
        });

        document.addEventListener("click", (e) => {
            if (!wrap.contains(e.target)) wrap.classList.remove("is-open");
        });
    }

    initAvatarMenu();
    setTimeout(initAvatarMenu, 150);
})();

/* 6. PANEL GŁÓWNY: ŻYWE STATYSTYKI + SPÓJNA NAWIGACJA */
(() => {
    // 1. Wszystkie przyciski z [data-go] płynnie przełączają zakładki
    document.querySelectorAll("#dashboard [data-go]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const target = btn.dataset.go;
            if (!target) return;
            e.preventDefault();
            const navLink = document.querySelector(`.nav-link[data-page="${target}"]`);
            if (navLink) navLink.click();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    });

    // 2. Aktualizacja licznika zestawów na dashboardzie na podstawie DOM
    const setsCountEl = document.querySelector("#dashboard .stats-grid .stat-card:nth-child(1) strong");
    const setsCards = document.querySelectorAll("#sets .sets-grid .set-card");
    if (setsCountEl && setsCards.length > 0) {
        setsCountEl.textContent = String(setsCards.length).padStart(2, "0");
    }

    // 3. Pigułka z serią wygranych / zachętą na karcie WordRush
    const wrContent = document.querySelector(".wordrush-promo-content");
    if (wrContent && !wrContent.querySelector(".ld-dash-pill")) {
        const wins = Number(localStorage.getItem("ld_wr_wins") || 0);
        const pill = document.createElement("div");
        pill.className = "ld-dash-pill";
        pill.textContent = wins > 0 ? `Wygrane rundy: ${wins}` : "Gotowy na pierwszą rundę?";
        const btn = wrContent.querySelector(".primary-button");
        wrContent.insertBefore(pill, btn);
    }
})();
/* 7. NOTATKI: WŁASNE KATEGORIE Z KOLORAMI I EDYCJĄ + ZAŁĄCZNIKI + CTRL+V + DRAG&DROP */
(() => {
    const NOTES_KEY = "ld_notes_v6";
    const CATS_KEY = "ld_note_cats_v4";

    localStorage.removeItem("ld_note_cats_v2");
    localStorage.removeItem("ld_notes_v4");
    localStorage.removeItem("ld_note_cats_v3");
    localStorage.removeItem("ld_notes_v5");

    const PALETTE = [
        "#007aff",
        "#7c6cf0",
        "#ff2d55",
        "#ff3b30",
        "#ff9500",
        "#ffcc00",
        "#34c759",
        "#8e8e93"
    ];

    const listEl = document.getElementById("ld-notes-list");
    const searchEl = document.getElementById("ld-notes-search");
    const filterWrap = document.getElementById("ld-notes-filter-pills");
    const catWrap = document.getElementById("ld-note-cat-pills");
    const addCatBtn = document.getElementById("ld-add-cat-btn");
    const catInline = document.getElementById("ld-cat-inline");
    const catInput = document.getElementById("ld-cat-input");
    const catColorsWrap = document.getElementById("ld-cat-colors");
    const catSaveBtn = document.getElementById("ld-cat-save");
    const newBtn = document.getElementById("ld-notes-new");
    const titleEl = document.getElementById("ld-note-title");
    const bodyEl = document.getElementById("ld-note-body");
    const savedEl = document.getElementById("ld-note-saved");
    const delBtn = document.getElementById("ld-note-delete");
    const attachBtn = document.getElementById("ld-note-attach-btn");
    const fileInput = document.getElementById("ld-note-file-input");
    const attachWrap = document.getElementById("ld-note-attachments");
    const dropzone = document.getElementById("ld-notes-dropzone");

    if (!listEl || !titleEl || !bodyEl || !filterWrap || !catWrap) return;

// Przycisk przypinania notatki (📌)
    let pinBtn = document.getElementById("ld-note-pin-btn");
    if (!pinBtn && delBtn?.parentNode) {
        // Ukryj „Zapisano” i wypchnij Przypnij + Załącznik + Usuń na samą prawą stronę
    if (savedEl) savedEl.style.display = "none";
    if (delBtn?.parentNode) {
        const actions = delBtn.parentNode;
        actions.style.display = "flex";
        actions.style.alignItems = "center";
        actions.style.gap = "8px";
        actions.style.marginLeft = "auto";
        if (actions.parentNode) {
            actions.parentNode.style.display = "flex";
            actions.parentNode.style.alignItems = "center";
            actions.parentNode.style.width = "100%";
        }
    }
        pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.id = "ld-note-pin-btn";
        pinBtn.className = "ld-pin-btn";
        pinBtn.title = "Przypnij na górze listy";
        pinBtn.textContent = "📌";
        delBtn.parentNode.insertBefore(pinBtn, attachBtn || delBtn);
    }

    pinBtn?.addEventListener("click", () => {
        const note = getActive();
        if (!note) return;
        note.pinned = !note.pinned;
        persist();
        loadActive();
        renderList();
    });

    // Przycisk usuwania kategorii w trybie edycji (tworzony dynamicznie)
    let catDelBtn = document.getElementById("ld-cat-delete");
    if (!catDelBtn && catInline) {
        catDelBtn = document.createElement("button");
        catDelBtn.type = "button";
        catDelBtn.id = "ld-cat-delete";
        catDelBtn.className = "ld-cat-del-btn";
        catDelBtn.textContent = "Usuń kategorię";
        catDelBtn.hidden = true;
        catInline.appendChild(catDelBtn);
    }

    let categories = [];
    try {
        const parsed = JSON.parse(localStorage.getItem(CATS_KEY) || "[]");
        if (Array.isArray(parsed)) categories = parsed;
    } catch {
        categories = [];
    }

    let notes = [];
    try {
        const parsed = JSON.parse(localStorage.getItem(NOTES_KEY) || "[]");
        if (Array.isArray(parsed)) notes = parsed;
    } catch {
        notes = [];
    }

    if (notes.length === 0) {
        notes = [{
            id: Date.now(),
            title: "Pierwsza notatka",
            category: "",
            body: "Dodaj własną kategorię przyciskiem „+ Kategoria” i wybierz dla niej kolor.",
            attachments: [],
            updated: new Date().toLocaleDateString("pl-PL")
        }];
    }

    let activeId = notes[0]?.id ?? null;
    let activeFilter = "all";
    let selectedNewColor = PALETTE[0];
    let editingCategoryName = null; // null = tworzenie nowej, string = edycja istniejącej
    let saveTimer = null;

    function getCategoryColor(name) {
        if (!name) return "";
        const found = categories.find((c) => c.name === name);
        return found ? found.color : "";
    }

    function persist() {
        try {
            localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
            localStorage.setItem(CATS_KEY, JSON.stringify(categories));
            if (savedEl) savedEl.textContent = "Zapisano";
        } catch {
            if (savedEl) savedEl.textContent = "Za duży plik!";
        }
    }

    function getActive() {
        return notes.find((n) => n.id === activeId) || null;
    }

    function ensureActive() {
        let note = getActive();
        if (!note) {
            note = {
                id: Date.now(),
                title: "",
                category: activeFilter !== "all" ? activeFilter : "",
                body: "",
                attachments: [],
                updated: new Date().toLocaleDateString("pl-PL")
            };
            notes.unshift(note);
            activeId = note.id;
            persist();
        }
        return note;
    }

   function openCatEditor(catToEdit = null) {
        if (!catInline || !catInput) return;

        // Drugie kliknięcie w ✎ tej samej kategorii zamyka edytor
        if (catToEdit && !catInline.hidden && editingCategoryName === catToEdit.name) {
            closeCatEditor();
            return;
        }

        editingCategoryName = catToEdit ? catToEdit.name : null;
        editingCategoryName = catToEdit ? catToEdit.name : null;
        selectedNewColor = catToEdit ? catToEdit.color : PALETTE[0];
        catInput.value = catToEdit ? catToEdit.name : "";
        if (catSaveBtn) catSaveBtn.textContent = catToEdit ? "Zapisz" : "Dodaj";
        if (catDelBtn) catDelBtn.hidden = !catToEdit;
        if (addCatBtn) addCatBtn.hidden = true;
        catInline.hidden = false;
        renderColorPicker();
        catInput.focus();
        catInput.select();
    }

    function closeCatEditor() {
        editingCategoryName = null;
        if (catInput) catInput.value = "";
        if (catSaveBtn) catSaveBtn.textContent = "Dodaj";
        if (catDelBtn) catDelBtn.hidden = true;
        if (catInline) catInline.hidden = true;
        if (addCatBtn) addCatBtn.hidden = false;
    }

    function renderColorPicker() {
        if (!catColorsWrap) return;
        catColorsWrap.innerHTML = "";
        PALETTE.forEach((hex) => {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = "ld-cat-color-dot" + (selectedNewColor === hex ? " active" : "");
            dot.style.setProperty("--sw", hex);
            dot.title = hex;
            dot.addEventListener("click", () => {
                selectedNewColor = hex;
                renderColorPicker();
            });
            catColorsWrap.appendChild(dot);
        });
    }

    function renderCategories() {
        const activeNote = getActive();

        // Filtry po lewej
        filterWrap.innerHTML = "";
        const allBtn = document.createElement("button");
        allBtn.type = "button";
        allBtn.className = "ld-pill" + (activeFilter === "all" ? " active" : "");
        allBtn.textContent = "Wszystkie";
        allBtn.addEventListener("click", () => {
            activeFilter = "all";
            renderCategories();
            renderList();
        });
        filterWrap.appendChild(allBtn);

        categories.forEach((cat) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ld-pill" + (activeFilter === cat.name ? " active" : "");
            btn.style.setProperty("--pill-color", cat.color);
            btn.textContent = cat.name;
            btn.addEventListener("click", () => {
                activeFilter = cat.name;
                renderCategories();
                renderList();
            });
            filterWrap.appendChild(btn);
        });

        // Pigułki kategorii w edytorze + ikonka edycji ✎
        catWrap.innerHTML = "";
        categories.forEach((cat) => {
            const isSelected = activeNote && activeNote.category === cat.name;
            const wrap = document.createElement("span");
            wrap.className = "ld-pill-wrap";

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ld-pill" + (isSelected ? " active" : "");
            btn.style.setProperty("--pill-color", cat.color);
            btn.textContent = cat.name;
            btn.addEventListener("click", () => {
                const note = ensureActive();
                note.category = note.category === cat.name ? "" : cat.name;
                note.updated = new Date().toLocaleDateString("pl-PL");
                persist();
                renderCategories();
                renderList();
            });

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "ld-pill-edit";
            editBtn.title = `Edytuj kategorię „${cat.name}”`;
            editBtn.textContent = "✎";
            editBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                openCatEditor(cat);
            });

            wrap.append(btn, editBtn);
            catWrap.appendChild(wrap);
        });
    }

    function renderAttachments() {
        const note = getActive();
        if (!attachWrap) return;
        attachWrap.innerHTML = "";
        if (!note || !Array.isArray(note.attachments) || note.attachments.length === 0) return;

        note.attachments.forEach((att, idx) => {
            const item = document.createElement("div");
            item.className = "ld-attach-item";
            if ((att.type || "").startsWith("image/")) {
                const img = document.createElement("img");
                img.src = att.data;
                img.alt = att.name;
                item.appendChild(img);
            } else {
                const icon = document.createElement("span");
                icon.textContent = "📄";
                item.appendChild(icon);
            }

            const link = document.createElement("a");
            link.href = att.data;
            link.download = att.name;
            link.textContent = att.name;
            item.appendChild(link);

            const rm = document.createElement("button");
            rm.type = "button";
            rm.className = "ld-attach-remove";
            rm.textContent = "×";
            rm.addEventListener("click", () => {
                note.attachments.splice(idx, 1);
                persist();
                renderAttachments();
                renderList();
            });
            item.appendChild(rm);
            attachWrap.appendChild(item);
        });
    }

    function renderList() {
        const q = (searchEl?.value || "").trim().toLowerCase();
       const filtered = notes
            .filter((n) => {
                const matchCat = activeFilter === "all" || n.category === activeFilter;
                const matchQ =
                    !q ||
                    (n.title || "").toLowerCase().includes(q) ||
                    (n.body || "").toLowerCase().includes(q);
                return matchCat && matchQ;
            })
            .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

        listEl.innerHTML = "";
        if (filtered.length === 0) {
            listEl.innerHTML = `<div style="padding:12px;font-size:13px;opacity:0.6;">Brak notatek</div>`;
            return;
        }

        filtered.forEach((n) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ld-note-item" + (n.id === activeId ? " active" : "");

            const noteColor = getCategoryColor(n.category);
            if (noteColor) {
                btn.style.setProperty("--note-color", noteColor);
            }

            const attCount = n.attachments?.length ? ` · 📎 ${n.attachments.length}` : "";
            const catLabel = n.category ? `${n.category} · ` : "";

            const strong = document.createElement("strong");
            strong.textContent = n.title || "Bez tytułu";
            const meta = document.createElement("span");
            meta.textContent = `${catLabel}${n.updated}${attCount}`;
            if (n.pinned) {
                const pin = document.createElement("span");
                pin.className = "ld-note-pin-badge";
                pin.textContent = "📌";
                btn.appendChild(pin);
            }
            btn.append(strong, meta);
            btn.addEventListener("click", () => {
                activeId = n.id;
                loadActive();
                renderList();
            });
            listEl.appendChild(btn);
        });
    }

    function loadActive() {
        const note = getActive();
        titleEl.value = note ? note.title : "";
        bodyEl.value = note ? note.body : "";
       if (pinBtn) {
            const isPinned = Boolean(note && note.pinned);
            pinBtn.classList.toggle("active", isPinned);
            pinBtn.textContent = "📌";
            pinBtn.title = isPinned ? "Odepnij notatkę" : "Przypnij na górze listy";
        }
        renderAttachments();
        renderCategories();
    }

    function addFile(file) {
        if (!file) return;
        const note = ensureActive();
        if (file.size > 2 * 1024 * 1024) {
            if (savedEl) savedEl.textContent = "Plik > 2 MB (za duży)";
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            note.attachments = note.attachments || [];
            note.attachments.push({
                name: file.name || `zrzut-${Date.now()}.png`,
                type: file.type || "application/octet-stream",
                data: reader.result
            });
            note.updated = new Date().toLocaleDateString("pl-PL");
            persist();
            renderAttachments();
            renderList();
        };
        reader.readAsDataURL(file);
    }

    function scheduleSave() {
        const note = ensureActive();
        if (savedEl) savedEl.textContent = "Zapisywanie...";
        note.title = titleEl.value;
        note.body = bodyEl.value;
        note.updated = new Date().toLocaleDateString("pl-PL");
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            persist();
            renderList();
        }, 180);
    }

    function commitCategory() {
        const name = (catInput?.value || "").trim();
        if (!name) {
            closeCatEditor();
            return;
        }

        if (editingCategoryName) {
            // Tryb edycji istniejącej kategorii
            const target = categories.find((c) => c.name === editingCategoryName);
            if (target) {
                const oldName = target.name;
                target.name = name;
                target.color = selectedNewColor;

                // Aktualizuj nazwę kategorii we wszystkich notatkach i w aktywnym filtrze
                notes.forEach((n) => {
                    if (n.category === oldName) n.category = name;
                });
                if (activeFilter === oldName) activeFilter = name;
            }
        } else {
            // Tryb tworzenia nowej kategorii
            const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
            if (existing) {
                existing.color = selectedNewColor;
            } else {
                categories.push({ name, color: selectedNewColor });
            }
            const note = ensureActive();
            note.category = existing ? existing.name : name;
            note.updated = new Date().toLocaleDateString("pl-PL");
        }

        closeCatEditor();
        persist();
        renderCategories();
        renderList();
    }

    catDelBtn?.addEventListener("click", () => {
        if (!editingCategoryName) return;
        const toDelete = editingCategoryName;
        categories = categories.filter((c) => c.name !== toDelete);
        notes.forEach((n) => {
            if (n.category === toDelete) n.category = "";
        });
        if (activeFilter === toDelete) activeFilter = "all";
        closeCatEditor();
        persist();
        renderCategories();
        renderList();
    });

    addCatBtn?.addEventListener("click", () => openCatEditor(null));
    catSaveBtn?.addEventListener("click", commitCategory);
    catInput?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            commitCategory();
        } else if (e.key === "Escape") {
            closeCatEditor();
        }
    });

    attachBtn?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", (e) => {
        Array.from(e.target.files || []).forEach(addFile);
        e.target.value = "";
    });

    bodyEl.addEventListener("paste", (e) => {
        const items = e.clipboardData?.items || [];
        for (const item of items) {
            if (item.type.startsWith("image/")) {
                addFile(item.getAsFile());
            }
        }
    });

    if (dropzone) {
        dropzone.addEventListener("dragover", (e) => {
            e.preventDefault();
            dropzone.classList.add("is-dragover");
        });
        dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
        dropzone.addEventListener("drop", (e) => {
            e.preventDefault();
            dropzone.classList.remove("is-dragover");
            Array.from(e.dataTransfer?.files || []).forEach(addFile);
        });
    }

    newBtn?.addEventListener("click", () => {
        const note = {
            id: Date.now(),
            title: "Nowa notatka",
            category: activeFilter !== "all" ? activeFilter : "",
            body: "",
            attachments: [],
            updated: new Date().toLocaleDateString("pl-PL")
        };
        notes.unshift(note);
        activeId = note.id;
        persist();
        loadActive();
        renderList();
        titleEl.focus();
        titleEl.select();
    });

    delBtn?.addEventListener("click", () => {
        if (!activeId) return;
        notes = notes.filter((n) => n.id !== activeId);
        activeId = notes[0]?.id ?? null;
        persist();
        loadActive();
        renderList();
    });

    titleEl.addEventListener("input", scheduleSave);
    bodyEl.addEventListener("input", scheduleSave);
    searchEl?.addEventListener("input", renderList);

    renderColorPicker();
    persist();
    loadActive();
    renderList();
})();