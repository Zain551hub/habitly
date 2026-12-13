// ======================================
// 1. CONSTANTS
// ======================================

const STORAGE_KEY = "habitlyData";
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
let messageTimer = null;


// ======================================
// 3. DOM REFERENCES
// ======================================

const habitGrid     = document.getElementById("habitGrid");
const habitForm     = document.getElementById("habitForm");
const habitInput    = document.getElementById("habitInput");
const messageEl     = document.getElementById("message");
const doneCountEl   = document.getElementById("doneCount");
const currentDateEl = document.getElementById("currentDate");
const dailyQuoteEl  = document.getElementById("dailyQuote");
const emojiButtons  = document.querySelectorAll(".emoji-btn");


// ======================================
// 4. HELPERS
// ======================================

function getTodayDate() {
    // YYYY-MM-DD in local time (avoids UTC midnight bug)
    return new Date().toLocaleDateString("en-CA");
}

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
    messageEl.className = type === "error" ? "error" : "success";

    if (text) {
        messageTimer = setTimeout(() => {
            messageEl.textContent = "";
            messageEl.className = "";
        }, MESSAGE_TIMEOUT);
    }
}

function clearMessage() {
    clearTimeout(messageTimer);
    messageEl.textContent = "";
    messageEl.className = "";
}


// ======================================
// 5. RENDER
// ======================================

function createHabitCard(habit) {
    const isCompleted = habit.completedDates.includes(getTodayDate());
    const dayCount = habit.completedDates.length;
    const dayLabel = dayCount === 1 ? "day" : "days";

    return `
        <div class="habit-card">
            <h3>${escapeHTML(habit.emoji)} ${escapeHTML(habit.name)}</h3>
            <p>${dayCount} ${dayLabel} completed</p>

            <button
                class="complete-btn ${isCompleted ? "completed" : ""}"
                data-action="complete"
                data-id="${habit.id}"
            >
                ${isCompleted ? "Completed ✓" : "Complete"}
            </button>

            <button
                class="delete-btn"
                data-action="delete"
                data-id="${habit.id}"
            >
                Delete
            </button>
        </div>
    `;
}

function renderEmptyState() {
    habitGrid.innerHTML = `
        <div class="empty-state">
            <h3>No habits yet! 🌱</h3>
            <p>Add your first habit above to get started.</p>
        </div>
    `;
}

function renderHabits(habitList) {
    if (habitList.length === 0) {
        renderEmptyState();
    } else {
        habitGrid.innerHTML = habitList.map(createHabitCard).join("");
    }
    updateSummary(habitList);
}

function updateSummary(habitList) {
    const today = getTodayDate();
    const completedCount = habitList.filter(h =>
        h.completedDates.includes(today)
    ).length;

    doneCountEl.textContent = `${completedCount}/${habitList.length}`;
}


// ======================================
// 6. PERSISTENCE (localStorage)
// ======================================

function saveHabits() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch (error) {
        console.error("Unable to save habits:", error);
        showMessage("Unable to save data. Check browser storage.", "error");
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
        habit.completedDates.every(d => typeof d === "string")
    );
}

function loadHabits() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === null) return;

        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed) && parsed.every(isValidHabit)) {
            habits = parsed;
        } else {
            console.error("Invalid habit data found. Starting fresh.");
        }
    } catch (error) {
        console.error("Unable to load habits:", error);
        showMessage("Unable to load saved data.", "error");
    }
}


// ======================================
// 7. CRUD
// ======================================

function addHabit() {
    const name = habitInput.value.trim();

    if (!name) {
        showMessage("Please enter a habit name.", "error");
        habitInput.focus();
        return;
    }

    const isDuplicate = habits.some(h =>
        h.name.toLowerCase() === name.toLowerCase()
    );

    if (isDuplicate) {
        showMessage("This habit already exists.", "error");
        habitInput.focus();
        return;
    }

    habits.push({
        id: Date.now(),
        name,
        emoji: selectedEmoji,
        completedDates: []
    });

    saveHabits();
    renderHabits(habits);

    habitInput.value = "";
    resetEmojiPicker();
    showMessage("Habit added successfully!", "success");
    habitInput.focus();
}

function toggleComplete(id) {
    const habit = habits.find(h => h.id === id);
    if (!habit) return;

    const today = getTodayDate();

    if (habit.completedDates.includes(today)) {
        habit.completedDates = habit.completedDates.filter(d => d !== today);
    } else {
        habit.completedDates.push(today);
    }

    saveHabits();
    renderHabits(habits);
}

function deleteHabit(id) {
    const habit = habits.find(h => h.id === id);
    if (!habit) return;

    if (!confirm(`Delete "${habit.name}"?`)) return;

    habits = habits.filter(h => h.id !== id);
    saveHabits();
    renderHabits(habits);
    showMessage("Habit deleted.", "success");
}


// ======================================
// 8. EMOJI PICKER
// ======================================

function setSelectedEmoji(emoji) {
    selectedEmoji = emoji;
    emojiButtons.forEach(btn => {
        btn.classList.toggle("selected", btn.dataset.emoji === emoji);
    });
}

function resetEmojiPicker() {
    setSelectedEmoji(DEFAULT_EMOJI);
}

emojiButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        setSelectedEmoji(btn.dataset.emoji);
    });
});


// ======================================
// 9. EVENT WIRING
// ======================================

habitForm.addEventListener("submit", event => {
    event.preventDefault();
    addHabit();
});

habitInput.addEventListener("input", () => {
    if (messageEl.textContent) clearMessage();
});

// Event delegation on grid
habitGrid.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);

    if (button.dataset.action === "complete") toggleComplete(id);
    else if (button.dataset.action === "delete") deleteHabit(id);
});


// ======================================
// 10. DATE DISPLAY
// ======================================

function displayDate() {
    currentDateEl.textContent = new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long"
    });
}


// ======================================
// 11. DAILY QUOTE (API + fallback)
// ======================================

async function loadDailyQuote() {
    dailyQuoteEl.textContent = "Loading...";

    try {
        const response = await fetch("https://dummyjson.com/quotes/random");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();

        if (typeof data.quote !== "string" || !data.quote.trim()) {
            throw new Error("Invalid quote received");
        }

        const author = data.author ? ` — ${data.author}` : "";
        dailyQuoteEl.textContent = `"${data.quote.trim()}"${author}`;
    } catch (error) {
        console.error("Quote API error:", error);
        const random = FALLBACK_QUOTES[
            Math.floor(Math.random() * FALLBACK_QUOTES.length)
        ];
        dailyQuoteEl.textContent = `"${random}"`;
    }
}


// ======================================
// 12. INIT
// ======================================

function init() {
    displayDate();
    loadHabits();
    renderHabits(habits);
    resetEmojiPicker();
    loadDailyQuote();
}

init();