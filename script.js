// ======================================
// 1. CONSTANTS
// ======================================

const STORAGE_KEY = "habitlyData";
const THEME_KEY = "habitlyTheme";
const DEFAULT_EMOJI = "💧";
const MESSAGE_TIMEOUT = 2500;

const FALLBACK_QUOTES = [
    "Small steps every day lead to big results.",
    "Success starts with self-discipline.",
    "Stay consistent and never give up.",
    "Great things take time.",
    "Build good habits, build a better life."
];


// ======================================
// 2. STATE
// ======================================

let habits = [];
let selectedEmoji = DEFAULT_EMOJI;
let activeFilter = "all";
let messageTimer = null;


// ======================================
// 3. DOM REFERENCES
// ======================================

const habitGrid = document.getElementById("habitGrid");
const habitForm = document.getElementById("habitForm");
const habitInput = document.getElementById("habitInput");
const messageEl = document.getElementById("message");

const doneCountEl = document.getElementById("doneCount");
const bestStreakEl = document.getElementById("bestStreak");
const weekProgressEl = document.getElementById("weekProgress");

const currentDateEl = document.getElementById("currentDate");
const dailyQuoteEl = document.getElementById("dailyQuote");

const weeklyChart = document.getElementById("weeklyChart");
const themeToggle = document.getElementById("themeToggle");

const emojiButtons = document.querySelectorAll(".emoji-btn");
const filterButtons = document.querySelectorAll(".filter-btn");


// ======================================
// 4. DARK MODE / LIGHT MODE
// ======================================

function applyTheme(theme) {

    document.documentElement.dataset.theme = theme;

    const isDark = theme === "dark";

    themeToggle.textContent = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );
}


function initializeTheme() {

    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedTheme === "dark" || savedTheme === "light") {

        applyTheme(savedTheme);

    } else {

        const systemPrefersDark = window.matchMedia(
            "(prefers-color-scheme: dark)"
        ).matches;

        applyTheme(systemPrefersDark ? "dark" : "light");

    }
}


function toggleTheme() {

    const currentTheme =
        document.documentElement.dataset.theme;

    const newTheme =
        currentTheme === "dark" ? "light" : "dark";

    applyTheme(newTheme);

    try {
        localStorage.setItem(THEME_KEY, newTheme);
    } catch (error) {
        console.error("Unable to save theme:", error);
        showMessage("Theme preference could not be saved.", "error");
    }
}


themeToggle.addEventListener("click", toggleTheme);


// ======================================
// 5. DATE HELPERS
// ======================================

function getTodayDate() {

    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function getDateDaysAgo(daysAgo) {

    const date = new Date();

    date.setDate(date.getDate() - daysAgo);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// ======================================
// 6. HELPER FUNCTIONS
// ======================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[ch]));

}


function showMessage(text, type = "success") {

    clearTimeout(messageTimer);

    messageEl.textContent = text;
    messageEl.className = type;

    if (text) {

        messageTimer = setTimeout(() => {
            clearMessage();
        }, MESSAGE_TIMEOUT);

    }
}


function clearMessage() {

    clearTimeout(messageTimer);

    messageEl.textContent = "";
    messageEl.className = "";

}


// ======================================
// 7. STREAK COUNTER
// ======================================

function calculateCurrentStreak(habit) {

    const completedDates = new Set(habit.completedDates);

    let streak = 0;

    let startDay = completedDates.has(getTodayDate()) ? 0 : 1;

    for (let i = startDay; ; i++) {

        const date = getDateDaysAgo(i);

        if (completedDates.has(date)) {
            streak++;
        } else {
            break;
        }

    }

    return streak;
}


function calculateBestStreak(habit) {

    const dates = [...new Set(habit.completedDates)].sort();

    let best = 0;
    let current = 0;
    let previousDate = null;

    dates.forEach(date => {

        if (previousDate === null) {

            current = 1;

        } else {

            const previous = new Date(previousDate + "T00:00:00Z");
            const currentDate = new Date(date + "T00:00:00Z");

            const difference = Math.round(
                (currentDate - previous) / 86400000
            );

            if (difference === 1) {
                current++;
            } else {
                current = 1;
            }

        }

        best = Math.max(best, current);

        previousDate = date;

    });

    return best;
}


function getOverallBestStreak() {

    if (habits.length === 0) return 0;

    return Math.max(
        ...habits.map(habit => calculateBestStreak(habit))
    );

}


// ======================================
// 8. HABIT CARD
// ======================================

function createHabitCard(habit, options = {}) {

    const today = getTodayDate();

    const isCompleted = habit.completedDates.includes(today);

    const dayCount = habit.completedDates.length;

    const currentStreak = calculateCurrentStreak(habit);

    const dayLabel = dayCount === 1 ? "day" : "days";

    const shouldPop = options.animateStreak === true;

    const shouldPopButton =
        options.popId === habit.id && isCompleted;

    return `
        <div class="habit-card">

            <h3>
                ${escapeHTML(habit.emoji)}
                ${escapeHTML(habit.name)}
            </h3>

            <p>
                ${dayCount} ${dayLabel} completed
            </p>

            <div class="streak ${shouldPop ? "bump" : ""}">
                🔥 ${currentStreak} day streak
            </div>

            <br>

            <button
                type="button"
                class="complete-btn
                    ${isCompleted ? "completed" : ""}
                    ${shouldPopButton ? "pop" : ""}"
                data-action="complete"
                data-id="${habit.id}"
                aria-label="${isCompleted ? "Undo completion" : "Complete"} ${escapeHTML(habit.name)}"
                aria-pressed="${isCompleted}"
            >
                ${isCompleted ? "Completed ✓" : "Complete"}
            </button>

            <button
                type="button"
                class="delete-btn"
                data-action="delete"
                data-id="${habit.id}"
                aria-label="Delete ${escapeHTML(habit.name)}"
            >
                Delete
            </button>

        </div>
    `;

}


// ======================================
// 9. EMPTY STATE
// ======================================

function renderEmptyState(message = "No habits yet! 🌱") {

    habitGrid.innerHTML = `
        <div class="empty-state">
            <h3>${message}</h3>
            <p>Add your first habit above to get started.</p>
        </div>
    `;

}


// ======================================
// 10. FILTER HABITS
// ======================================

function getFilteredHabits() {

    const today = getTodayDate();

    if (activeFilter === "done") {

        return habits.filter(habit =>
            habit.completedDates.includes(today)
        );

    }

    if (activeFilter === "pending") {

        return habits.filter(habit =>
            !habit.completedDates.includes(today)
        );

    }

    return habits;
}


function renderHabits(options = {}) {

    const filteredHabits = getFilteredHabits();

    if (filteredHabits.length === 0) {

        if (habits.length === 0) {
            renderEmptyState();
        } else {
            renderEmptyState("No habits found!");
        }

        return;

    }

    habitGrid.innerHTML = filteredHabits
        .map(habit => createHabitCard(habit, options))
        .join("");

}


// ======================================
// 11. LIVE SUMMARY STATS
// ======================================

function updateSummary() {

    const today = getTodayDate();

    const completedToday = habits.filter(habit =>
        habit.completedDates.includes(today)
    ).length;

    doneCountEl.textContent =
        `${completedToday}/${habits.length}`;


    const bestStreak = getOverallBestStreak();

    bestStreakEl.textContent =
        `${bestStreak} days`;


    if (habits.length === 0) {

        weekProgressEl.textContent = "0%";
        return;

    }

    let totalCompleted = 0;

    for (let i = 0; i < 7; i++) {

        const date = getDateDaysAgo(i);

        habits.forEach(habit => {

            if (habit.completedDates.includes(date)) {
                totalCompleted++;
            }

        });

    }

    const totalPossible = habits.length * 7;

    const percentage = Math.round(
        (totalCompleted / totalPossible) * 100
    );

    weekProgressEl.textContent = `${percentage}%`;

}


// ======================================
// 12. WEEKLY BAR CHART
// ======================================

function renderWeeklyChart() {

    weeklyChart.innerHTML = "";

    const maximum = Math.max(habits.length, 1);

    for (let i = 6; i >= 0; i--) {

        const date = getDateDaysAgo(i);

        const completedCount = habits.filter(habit =>
            habit.completedDates.includes(date)
        ).length;

        const height = (completedCount / maximum) * 100;

        const dayName = new Date(
            date + "T00:00:00"
        ).toLocaleDateString("en-IN", {
            weekday: "short"
        });

        weeklyChart.innerHTML += `

            <div class="chart-day">

                <span class="chart-value">
                    ${completedCount}
                </span>

                <div class="bar-wrapper">

                    <div
                        class="chart-bar"
                        style="height: ${height}%"
                        title="${completedCount} habits completed"
                        role="img"
                        aria-label="${dayName}: ${completedCount} habits completed"
                    ></div>

                </div>

                <span class="chart-label">
                    ${dayName}
                </span>

            </div>

        `;

    }

}


// ======================================
// 13. MAIN RENDER FUNCTION
// ======================================

function renderAll(options = {}) {

    renderHabits(options);

    updateSummary();

    renderWeeklyChart();

}


// ======================================
// 14. LOCAL STORAGE
// ======================================

function saveHabits() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(habits)
        );

    } catch (error) {

        console.error("Unable to save habits:", error);

        showMessage(
            "Unable to save data. Check browser storage.",
            "error"
        );

    }

}


function isValidHabit(habit) {

    return (
        habit &&
        Number.isSafeInteger(habit.id) &&
        typeof habit.name === "string" &&
        habit.name.trim() !== "" &&
        typeof habit.emoji === "string" &&
        Array.isArray(habit.completedDates) &&
        habit.completedDates.every(date =>
            typeof date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(date)
        )
    );

}


function loadHabits() {

    try {

        const raw = localStorage.getItem(STORAGE_KEY);

        if (raw === null) return;

        const parsed = JSON.parse(raw);

        if (
            Array.isArray(parsed) &&
            parsed.every(isValidHabit)
        ) {

            habits = parsed;

        } else {

            console.error("Invalid habit data found.");

        }

    } catch (error) {

        console.error("Unable to load habits:", error);

        showMessage(
            "Unable to load saved data.",
            "error"
        );

    }

}


// ======================================
// 15. ADD HABIT
// ======================================

function addHabit() {

    const name = habitInput.value.trim();

    if (!name) {

        showMessage(
            "Please enter a habit name.",
            "error"
        );

        habitInput.focus();
        return;

    }

    const isDuplicate = habits.some(habit =>
        habit.name.toLowerCase() === name.toLowerCase()
    );

    if (isDuplicate) {

        showMessage(
            "This habit already exists.",
            "error"
        );

        habitInput.focus();
        return;

    }

    habits.push({

        id: Date.now(),

        name: name,

        emoji: selectedEmoji,

        completedDates: []

    });

    saveHabits();

    renderAll();

    habitInput.value = "";

    resetEmojiPicker();

    showMessage(
        "Habit added successfully!",
        "success"
    );

    habitInput.focus();

}


// ======================================
// 16. COMPLETE HABIT
// ======================================

function toggleComplete(id) {

    const habit = habits.find(habit =>
        habit.id === id
    );

    if (!habit) return;

    const today = getTodayDate();

    const isCompleted =
        habit.completedDates.includes(today);

    if (isCompleted) {

        habit.completedDates =
            habit.completedDates.filter(date =>
                date !== today
            );

    } else {

        habit.completedDates.push(today);

    }

    saveHabits();

    renderAll({
        animateStreak: true,
        popId: id
    });

}


// ======================================
// 17. DELETE HABIT
// ======================================

function deleteHabit(id) {

    const habit = habits.find(habit =>
        habit.id === id
    );

    if (!habit) return;

    if (!confirm(`Delete "${habit.name}"?`)) {
        return;
    }

    habits = habits.filter(habit =>
        habit.id !== id
    );

    saveHabits();

    renderAll();

    showMessage(
        "Habit deleted.",
        "success"
    );

}


// ======================================
// 18. EMOJI PICKER
// ======================================

function setSelectedEmoji(emoji) {

    selectedEmoji = emoji;

    emojiButtons.forEach(button => {

        const isSelected =
            button.dataset.emoji === emoji;

        button.classList.toggle(
            "selected",
            isSelected
        );

        button.setAttribute(
            "aria-pressed",
            isSelected
        );

    });

}


function resetEmojiPicker() {

    setSelectedEmoji(DEFAULT_EMOJI);

}


emojiButtons.forEach(button => {

    button.addEventListener("click", () => {

        setSelectedEmoji(button.dataset.emoji);

    });

});


// ======================================
// 19. FILTER BUTTON EVENTS
// ======================================

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        activeFilter = button.dataset.filter;

        filterButtons.forEach(btn => {

            const isActive = btn === button;

            btn.classList.toggle(
                "active",
                isActive
            );

            btn.setAttribute(
                "aria-pressed",
                isActive
            );

        });

        renderHabits();

    });

});


// ======================================
// 20. FORM EVENTS
// ======================================

habitForm.addEventListener("submit", event => {

    event.preventDefault();

    addHabit();

});


habitInput.addEventListener("input", () => {

    if (messageEl.textContent) {
        clearMessage();
    }

});


// ======================================
// 21. HABIT CARD EVENTS
// ======================================

habitGrid.addEventListener("click", event => {

    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) return;

    const id = Number(button.dataset.id);

    if (button.dataset.action === "complete") {

        toggleComplete(id);

    }

    else if (button.dataset.action === "delete") {

        deleteHabit(id);

    }

});


// ======================================
// 22. DATE DISPLAY
// ======================================

function displayDate() {

    currentDateEl.textContent =
        new Date().toLocaleDateString("en-IN", {

            weekday: "long",

            day: "numeric",

            month: "long",

            year: "numeric"

        });

}


// ======================================
// 23. DAILY QUOTE API
// ======================================

async function loadDailyQuote() {

    dailyQuoteEl.textContent = "Loading...";

    try {

        const response = await fetch(
            "https://dummyjson.com/quotes/random"
        );

        if (!response.ok) {
            throw new Error("Quote API error");
        }

        const data = await response.json();

        if (
            typeof data.quote !== "string" ||
            !data.quote.trim()
        ) {

            throw new Error("Invalid quote received");

        }

        const author = data.author
            ? ` — ${data.author}`
            : "";

        dailyQuoteEl.textContent =
            `"${data.quote.trim()}"${author}`;

    } catch (error) {

        console.error("Quote API error:", error);

        const random = FALLBACK_QUOTES[
            Math.floor(Math.random() * FALLBACK_QUOTES.length)
        ];

        dailyQuoteEl.textContent = `"${random}"`;

    }

}


// ======================================
// 24. INITIALIZE APP
// ======================================

function init() {

    initializeTheme();

    displayDate();

    loadHabits();

    resetEmojiPicker();

    renderAll();

    loadDailyQuote();

}


init();