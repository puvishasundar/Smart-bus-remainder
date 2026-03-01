/* ======================================================
   SMARTBUS – ROYAL GOLD INTELLIGENT BUS REMINDER SYSTEM
   Competition-Level JavaScript Logic
   Pure JavaScript + LocalStorage
====================================================== */

/* ===============================
   GLOBAL VARIABLES
================================ */

let reminders = JSON.parse(localStorage.getItem("smartbus_reminders")) || [];
let editModeIndex = null;
let statisticsChart = null;

/* ===============================
   DOM ELEMENTS
================================ */

const reminderContainer = document.getElementById("reminderContainer");
const reminderForm = document.getElementById("reminderForm");
const modal = document.getElementById("reminderModal");
const addReminderBtn = document.getElementById("addReminderBtn");
const closeModal = document.getElementById("closeModal");
const searchInput = document.getElementById("searchInput");
const filterDate = document.getElementById("filterDate");
const alertSound = document.getElementById("alertSound");

const totalReminders = document.getElementById("totalReminders");
const upcomingCount = document.getElementById("upcomingCount");
const completedCount = document.getElementById("completedCount");
const nextBusDisplay = document.getElementById("nextBusDisplay");

const darkModeToggle = document.getElementById("darkModeToggle");

/* ===============================
   INITIALIZATION
================================ */

document.addEventListener("DOMContentLoaded", () => {
    requestNotificationPermission();
    renderReminders();
    updateDashboard();
    initChart();
    startCountdownUpdater();
});

/* ===============================
   MODAL CONTROL
================================ */

addReminderBtn.onclick = () => {
    openModal();
};

closeModal.onclick = () => {
    closeModalWindow();
};

function openModal() {
    modal.style.display = "flex";
}

function closeModalWindow() {
    modal.style.display = "none";
    reminderForm.reset();
    editModeIndex = null;
}

/* ===============================
   SAVE TO LOCALSTORAGE
================================ */

function saveToStorage() {
    localStorage.setItem("smartbus_reminders", JSON.stringify(reminders));
}

/* ===============================
   ADD / EDIT REMINDER
================================ */

reminderForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const reminderData = {
        passenger: passengerName.value,
        bus: busNumber.value,
        seat: seatNumber.value,
        from: fromLocation.value,
        to: toLocation.value,
        date: travelDate.value,
        time: travelTime.value,
        reminderBefore: parseInt(reminderBefore.value),
        notified: false
    };

    if (editModeIndex !== null) {
        reminders[editModeIndex] = reminderData;
    } else {
        reminders.push(reminderData);
    }

    saveToStorage();
    renderReminders();
    updateDashboard();
    updateChart();
    closeModalWindow();
});

/* ===============================
   DELETE REMINDER
================================ */

function deleteReminder(index) {
    reminders.splice(index, 1);
    saveToStorage();
    renderReminders();
    updateDashboard();
    updateChart();
}

/* ===============================
   EDIT REMINDER
================================ */

function editReminder(index) {
    const r = reminders[index];

    passengerName.value = r.passenger;
    busNumber.value = r.bus;
    seatNumber.value = r.seat;
    fromLocation.value = r.from;
    toLocation.value = r.to;
    travelDate.value = r.date;
    travelTime.value = r.time;
    reminderBefore.value = r.reminderBefore;

    editModeIndex = index;
    openModal();
}

/* ===============================
   RENDER REMINDERS
================================ */

function renderReminders() {
    reminderContainer.innerHTML = "";

    reminders.forEach((r, index) => {
        const card = document.createElement("div");
        card.className = "reminder-card";

        const busDateTime = new Date(`${r.date}T${r.time}`);
        const now = new Date();
        const diff = busDateTime - now;

        let status = "Upcoming";
        let badgeClass = "status-upcoming";

        if (diff <= 0) {
            status = "Completed";
            badgeClass = "status-completed";
        }

        card.innerHTML = `
            <span class="status-badge ${badgeClass}">${status}</span>
            <h4>Bus ${r.bus}</h4>
            <div class="reminder-info">Passenger: ${r.passenger}</div>
            <div class="reminder-info">Seat: ${r.seat}</div>
            <div class="reminder-info">${r.from} ➜ ${r.to}</div>
            <div class="reminder-info">${r.date} | ${r.time}</div>
            <div class="countdown" id="countdown-${index}"></div>
            <div style="margin-top:10px;">
                <button onclick="editReminder(${index})" class="gold-btn" style="padding:6px 10px;">Edit</button>
                <button onclick="deleteReminder(${index})" class="gold-btn" style="padding:6px 10px; background:crimson;">Delete</button>
            </div>
        `;

        reminderContainer.appendChild(card);
    });

    highlightNextBus();
}

/* ===============================
   COUNTDOWN SYSTEM
================================ */

function startCountdownUpdater() {
    setInterval(() => {
        reminders.forEach((r, index) => {
            const countdownEl = document.getElementById(`countdown-${index}`);
            if (!countdownEl) return;

            const busDateTime = new Date(`${r.date}T${r.time}`);
            const now = new Date();
            const diff = busDateTime - now;

            if (diff > 0) {
                const hours = Math.floor(diff / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                countdownEl.innerText = `${hours}h ${minutes}m remaining`;

                checkReminderTrigger(r, busDateTime);
            } else {
                countdownEl.innerText = "Bus Arrived";
            }
        });
    }, 60000);
}

/* ===============================
   NOTIFICATION SYSTEM
================================ */

function requestNotificationPermission() {
    if ("Notification" in window) {
        Notification.requestPermission();
    }
}

function checkReminderTrigger(reminder, busDateTime) {
    const now = new Date();
    const reminderTime = new Date(busDateTime.getTime() - reminder.reminderBefore * 60000);

    if (now >= reminderTime && !reminder.notified) {
        showNotification(reminder);
        reminder.notified = true;
        saveToStorage();
    }
}

function showNotification(reminder) {
    if (Notification.permission === "granted") {
        new Notification("SmartBus Reminder 🚍", {
            body: `Bus ${reminder.bus} from ${reminder.from} is arriving soon!`,
        });
    }

    alertSound.play();
}

/* ===============================
   DASHBOARD UPDATE
================================ */

function updateDashboard() {
    totalReminders.innerText = reminders.length;

    const upcoming = reminders.filter(r => new Date(`${r.date}T${r.time}`) > new Date());
    const completed = reminders.filter(r => new Date(`${r.date}T${r.time}`) <= new Date());

    upcomingCount.innerText = upcoming.length;
    completedCount.innerText = completed.length;

    if (upcoming.length > 0) {
        const next = upcoming.sort((a, b) =>
            new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`)
        )[0];

        nextBusDisplay.innerText = `Bus ${next.bus} at ${next.time}`;
    } else {
        nextBusDisplay.innerText = "No Upcoming Bus";
    }
}

/* ===============================
   HIGHLIGHT NEXT BUS
================================ */

function highlightNextBus() {
    const cards = document.querySelectorAll(".reminder-card");
    let upcomingIndexes = reminders
        .map((r, i) => ({ index: i, time: new Date(`${r.date}T${r.time}`) }))
        .filter(r => r.time > new Date())
        .sort((a, b) => a.time - b.time);

    cards.forEach(card => card.style.border = "none");

    if (upcomingIndexes.length > 0) {
        cards[upcomingIndexes[0].index].style.border = "2px solid #D4AF37";
    }
}

/* ===============================
   SEARCH SYSTEM
================================ */

searchInput.addEventListener("input", () => {
    const value = searchInput.value.toLowerCase();

    document.querySelectorAll(".reminder-card").forEach(card => {
        card.style.display = card.innerText.toLowerCase().includes(value)
            ? "block"
            : "none";
    });
});

/* ===============================
   FILTER BY DATE
================================ */

filterDate.addEventListener("change", () => {
    const value = filterDate.value;

    reminders.forEach((r, index) => {
        const card = document.querySelectorAll(".reminder-card")[index];
        if (!value || r.date === value) {
            card.style.display = "block";
        } else {
            card.style.display = "none";
        }
    });
});

/* ===============================
   DARK MODE TOGGLE
================================ */

darkModeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
});

/* ===============================
   CHART.JS STATISTICS
================================ */

function initChart() {
    const ctx = document.getElementById("statisticsChart");

    statisticsChart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Upcoming", "Completed"],
            datasets: [{
                data: [0, 0],
                backgroundColor: ["#D4AF37", "#1C1C1C"]
            }]
        },
        options: {
            responsive: true
        }
    });

    updateChart();
}

function updateChart() {
    const upcoming = reminders.filter(r => new Date(`${r.date}T${r.time}`) > new Date()).length;
    const completed = reminders.filter(r => new Date(`${r.date}T${r.time}`) <= new Date()).length;

    statisticsChart.data.datasets[0].data = [upcoming, completed];
    statisticsChart.update();
}