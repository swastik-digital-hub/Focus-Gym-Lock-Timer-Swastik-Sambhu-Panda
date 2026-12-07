// --- STATE & STORAGE ---
const DEFAULT_PASS = "1234";
let currentMode = "study";
let selectedSeconds = 600; // Default 10 min
let remainingSeconds = 600;
let timerInterval = null;
let quoteInterval = null;
let isPaused = false;
let isSessionRunning = false;
let currentAddContext = ""; // "study" | "gym-subtab" | "gym-chip"

const QUOTES = [
  "Discipline is choosing between what you want now and what you want most.",
  "Every rep and every solved problem compounds into the person you want to become.",
  "Don't stop when you're tired. Stop when you're done.",
  "Focus is saying no to a hundred distractions so you can say yes to your goal.",
  "Consistency beats intensity when intensity fades."
];

// Default + Saved Lists
let studyChips = JSON.parse(localStorage.getItem("studyChips")) || [
  { name: "Physics", goal: "Physics - Rotational Motion" },
  { name: "Chemistry", goal: "Chemistry - Chemical Bonding" },
  { name: "Mathematics", goal: "Mathematics - Calculus Practice" },
  { name: "Computer Science", goal: "Python - Strings & Lists" },
  { name: "Mock Revision", goal: "Full Syllabus Revision" }
];

let gymSubtabs = JSON.parse(localStorage.getItem("gymSubtabs")) || [
  "Strength Training",
  "Cardio",
  "Core & Abs"
];

let gymChips = JSON.parse(localStorage.getItem("gymChips")) || [
  { name: "Back & Chest", goal: "Back & Chest Hypertrophy" },
  { name: "Biceps & Triceps", goal: "Arms Pump - 4 Sets x 20 Reps" },
  { name: "Shoulders & Legs", goal: "Shoulders & Legs Conditioning" },
  { name: "HIIT / Treadmill", goal: "Climber Cycle & Battle Ropes" }
];

let customTimers = JSON.parse(localStorage.getItem("customTimers")) || [];

let activeStudyChip = studyChips[0].name;
let activeGymSubtab = gymSubtabs[0];
let activeGymChip = gymChips[0].name;

// --- DOM ELEMENTS ---
const lockScreen = document.getElementById("lock-screen");
const dashboardScreen = document.getElementById("dashboard-screen");
const focusScreen = document.getElementById("focus-screen");
const previewTimeEl = document.getElementById("preview-time");
const countdownEl = document.getElementById("countdown-display");

// --- 1. PASSWORD LOGIC ---
function getPasscode() {
  return localStorage.getItem("focus_passcode") || DEFAULT_PASS;
}

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const entered = document.getElementById("passcode-input").value;
  if (entered === getPasscode()) {
    document.getElementById("login-error").textContent = "";
    document.getElementById("passcode-input").value = "";
    switchScreen(dashboardScreen);
  } else {
    document.getElementById("login-error").textContent = "Incorrect passcode. Try again.";
  }
});

document.getElementById("save-pass-btn").addEventListener("click", () => {
  const oldP = document.getElementById("old-pass").value;
  const newP = document.getElementById("new-pass").value.trim();
  const msg = document.getElementById("pass-msg");
  if (oldP !== getPasscode()) {
    msg.style.color = "#ef4444";
    msg.textContent = "Current passcode is wrong.";
    return;
  }
  if (newP.length < 3) {
    msg.style.color = "#ef4444";
    msg.textContent = "New passcode must be at least 3 characters.";
    return;
  }
  localStorage.setItem("focus_passcode", newP);
  msg.style.color = "#22c55e";
  msg.textContent = "Passcode updated!";
  document.getElementById("old-pass").value = "";
  document.getElementById("new-pass").value = "";
});

document.getElementById("lock-now-btn").addEventListener("click", () => {
  switchScreen(lockScreen);
});

function switchScreen(target) {
  [lockScreen, dashboardScreen, focusScreen].forEach((s) => s.classList.remove("active"));
  target.classList.add("active");
}

// --- 2. MODE & DYNAMIC TABS RENDERING ---
document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentMode = btn.dataset.mode;
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    document.getElementById("study-panel").classList.toggle("active", currentMode === "study");
    document.getElementById("gym-panel").classList.toggle("active", currentMode === "gym");
  });
});

function renderChips() {
  // Render Study Chips
  const studyContainer = document.getElementById("study-chips");
  studyContainer.innerHTML = "";
  studyChips.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-btn" + (item.name === activeStudyChip ? " active" : "");
    btn.textContent = item.name;
    btn.onclick = () => {
      activeStudyChip = item.name;
      document.getElementById("study-input").value = item.goal || item.name;
      renderChips();
    };
    if (idx >= 5) {
      const del = document.createElement("span");
      del.className = "del-x";
      del.textContent = "×";
      del.onclick = (e) => {
        e.stopPropagation();
        studyChips.splice(idx, 1);
        localStorage.setItem("studyChips", JSON.stringify(studyChips));
        activeStudyChip = studyChips[0].name;
        renderChips();
      };
      btn.appendChild(del);
    }
    studyContainer.appendChild(btn);
  });
  studyContainer.appendChild(createPlusBtn("study"));

  // Render Gym Subtabs
  const subtabContainer = document.getElementById("gym-subtabs");
  subtabContainer.innerHTML = "";
  gymSubtabs.forEach((tab, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "subtab-btn" + (tab === activeGymSubtab ? " active" : "");
    btn.textContent = tab;
    btn.onclick = () => {
      activeGymSubtab = tab;
      renderChips();
    };
    if (idx >= 3) {
      const del = document.createElement("span");
      del.className = "del-x";
      del.textContent = "×";
      del.onclick = (e) => {
        e.stopPropagation();
        gymSubtabs.splice(idx, 1);
        localStorage.setItem("gymSubtabs", JSON.stringify(gymSubtabs));
        activeGymSubtab = gymSubtabs[0];
        renderChips();
      };
      btn.appendChild(del);
    }
    subtabContainer.appendChild(btn);
  });
  subtabContainer.appendChild(createPlusBtn("gym-subtab"));

  // Render Gym Split Chips
  const gymContainer = document.getElementById("gym-chips");
  gymContainer.innerHTML = "";
  gymChips.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-btn" + (item.name === activeGymChip ? " active" : "");
    btn.textContent = item.name;
    btn.onclick = () => {
      activeGymChip = item.name;
      document.getElementById("gym-input").value = item.goal || item.name;
      renderChips();
    };
    if (idx >= 4) {
      const del = document.createElement("span");
      del.className = "del-x";
      del.textContent = "×";
      del.onclick = (e) => {
        e.stopPropagation();
        gymChips.splice(idx, 1);
        localStorage.setItem("gymChips", JSON.stringify(gymChips));
        activeGymChip = gymChips[0].name;
        renderChips();
      };
      btn.appendChild(del);
    }
    gymContainer.appendChild(btn);
  });
  gymContainer.appendChild(createPlusBtn("gym-chip"));
}

function createPlusBtn(context) {
  const plus = document.createElement("button");
  plus.type = "button";
  plus.className = "add-chip-btn";
  plus.textContent = "+";
  plus.title = "Add custom tab";
  plus.onclick = () => openAddTabModal(context);
  return plus;
}

// --- 3. ADD CUSTOM TAB MODAL ---
const addTabModal = document.getElementById("add-tab-modal");

function openAddTabModal(context) {
  currentAddContext = context;
  const goalInput = document.getElementById("custom-tab-goal");
  document.getElementById("custom-tab-name").value = "";
  goalInput.value = "";
  goalInput.style.display = context === "gym-subtab" ? "none" : "block";
  addTabModal.classList.remove("hidden");
  document.getElementById("custom-tab-name").focus();
}

document.getElementById("cancel-custom-tab-btn").onclick = () => {
  addTabModal.classList.add("hidden");
};

document.getElementById("save-custom-tab-btn").onclick = () => {
  const name = document.getElementById("custom-tab-name").value.trim();
  const goal = document.getElementById("custom-tab-goal").value.trim();
  if (!name) return;

  if (currentAddContext === "study") {
    studyChips.push({ name, goal: goal || name });
    localStorage.setItem("studyChips", JSON.stringify(studyChips));
    activeStudyChip = name;
    document.getElementById("study-input").value = goal || name;
  } else if (currentAddContext === "gym-subtab") {
    gymSubtabs.push(name);
    localStorage.setItem("gymSubtabs", JSON.stringify(gymSubtabs));
    activeGymSubtab = name;
  } else if (currentAddContext === "gym-chip") {
    gymChips.push({ name, goal: goal || name });
    localStorage.setItem("gymChips", JSON.stringify(gymChips));
    activeGymChip = name;
    document.getElementById("gym-input").value = goal || name;
  }

  addTabModal.classList.add("hidden");
  renderChips();
};

// --- 4. PRESET TIMERS & WINDOWS-STYLE "ADD NEW TIMER" MODAL ---
const BASE_PRESETS = [
  { label: "5 min", seconds: 300 },
  { label: "10 min", seconds: 600 },
  { label: "15 min", seconds: 900 },
  { label: "20 min", seconds: 1200 },
  { label: "25 min", seconds: 1500 },
  { label: "30 min", seconds: 1800 }
];

function renderPresets() {
  const grid = document.getElementById("preset-grid");
  grid.innerHTML = "";

  const allPresets = [...BASE_PRESETS, ...customTimers];

  allPresets.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-btn" + (selectedSeconds === p.seconds ? " active" : "");
    btn.innerHTML = `<span>${p.label}</span>${p.name ? `<small>${p.name}</small>` : ""}`;
    btn.onclick = () => {
      selectedSeconds = p.seconds;
      updatePreview();
      renderPresets();
    };
    grid.appendChild(btn);
  });

  // "+" Card to open Windows-style timer creator
  const addCard = document.createElement("button");
  addCard.type = "button";
  addCard.className = "preset-btn preset-add-btn";
  addCard.textContent = "+";
  addCard.title = "Add new custom timer";
  addCard.onclick = openAddTimerModal;
  grid.appendChild(addCard);
}

const addTimerModal = document.getElementById("add-timer-modal");
const pickH = document.getElementById("pick-h");
const pickM = document.getElementById("pick-m");
const pickS = document.getElementById("pick-s");

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, "0");
}

function openAddTimerModal() {
  pickH.value = "00";
  pickM.value = "00";
  pickS.value = "00";
  document.getElementById("new-timer-name").value = `Timer (${customTimers.length + 1})`;
  addTimerModal.classList.remove("hidden");
}

document.querySelectorAll(".arrow-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const unit = btn.dataset.unit;
    const dir = parseInt(btn.dataset.dir, 10);
    const input = unit === "h" ? pickH : unit === "m" ? pickM : pickS;
    const max = unit === "h" ? 23 : 59;
    let val = (parseInt(input.value, 10) || 0) + dir;
    if (val > max) val = 0;
    if (val < 0) val = max;
    input.value = pad2(val);
  });
});

[pickH, pickM, pickS].forEach((inp) => {
  inp.addEventListener("blur", () => {
    const max = inp === pickH ? 23 : 59;
    let val = Math.min(max, Math.max(0, parseInt(inp.value, 10) || 0));
    inp.value = pad2(val);
  });
});

document.getElementById("cancel-new-timer-btn").onclick = () => {
  addTimerModal.classList.add("hidden");
};

document.getElementById("save-new-timer-btn").onclick = () => {
  const h = parseInt(pickH.value, 10) || 0;
  const m = parseInt(pickM.value, 10) || 0;
  const s = parseInt(pickS.value, 10) || 0;
  const totalSec = h * 3600 + m * 60 + s;
  if (totalSec <= 0) return;

  const timerName = document.getElementById("new-timer-name").value.trim() || "Custom Timer";
  const label = formatTime(totalSec);

  customTimers.push({ label, name: timerName, seconds: totalSec });
  localStorage.setItem("customTimers", JSON.stringify(customTimers));

  selectedSeconds = totalSec;
  updatePreview();
  renderPresets();
  addTimerModal.classList.add("hidden");
};

// Extend Time Buttons (+1m, +5m, +10m)
document.querySelectorAll(".extend-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedSeconds += parseInt(btn.dataset.add, 10);
    updatePreview();
    renderPresets();
  });
});

document.querySelectorAll(".focus-add-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    remainingSeconds += parseInt(btn.dataset.add, 10);
    countdownEl.textContent = formatTime(remainingSeconds);
  });
});

function formatTime(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

function updatePreview() {
  previewTimeEl.textContent = formatTime(selectedSeconds);
}

// --- 5. FULLSCREEN FOCUS, DISTRACTION GUARD & VIBRATION ---
function enterFullscreen() {
  const el = document.documentElement;
  if (el.requestFullscreen) {
    el.requestFullscreen().catch(() => {});
  }
}

function triggerAlarmAndVibration(isComplete = false) {
  // Multi-pulse vibration on mobile
  if ("vibrate" in navigator) {
    navigator.vibrate(isComplete ? [500, 200, 500, 200, 800] : [300, 150, 300]);
  }
  // Web Audio Beep
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isComplete ? "triangle" : "sawtooth";
    osc.frequency.value = isComplete ? 660 : 320;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (isComplete ? 1.2 : 0.6));
    osc.stop(ctx.currentTime + (isComplete ? 1.2 : 0.6));
  } catch (e) {}
}

document.getElementById("start-focus-btn").addEventListener("click", () => {
  const isStudy = currentMode === "study";
  const title = isStudy
    ? document.getElementById("study-input").value.trim() || activeStudyChip
    : document.getElementById("gym-input").value.trim() || activeGymChip;

  document.getElementById("active-mode-badge").textContent = isStudy ? "STUDY" : "GYM";
  document.getElementById("active-sub-badge").textContent = isStudy ? activeStudyChip : activeGymSubtab;
  document.getElementById("active-title").textContent = title;

  remainingSeconds = selectedSeconds;
  countdownEl.textContent = formatTime(remainingSeconds);
  isPaused = false;
  isSessionRunning = true;
  document.getElementById("pause-resume-btn").textContent = "Pause";
  document.getElementById("distraction-overlay").classList.add("hidden");
  document.getElementById("complete-overlay").classList.add("hidden");

  switchScreen(focusScreen);
  enterFullscreen();
  startCountdown();
});

function startCountdown() {
  clearInterval(timerInterval);
  clearInterval(quoteInterval);

  let qIdx = 0;
  quoteInterval = setInterval(() => {
    qIdx = (qIdx + 1) % QUOTES.length;
    document.getElementById("quote-text").textContent = `"${QUOTES[qIdx]}"`;
  }, 12000);

  timerInterval = setInterval(() => {
    if (isPaused) return;
    remainingSeconds--;
    countdownEl.textContent = formatTime(Math.max(0, remainingSeconds));

    if (remainingSeconds <= 0) {
      finishSession();
    }
  }, 1000);
}

function finishSession() {
  isSessionRunning = false;
  clearInterval(timerInterval);
  clearInterval(quoteInterval);
  triggerAlarmAndVibration(true);
  document.getElementById("complete-summary").textContent =
    `Completed ${document.getElementById("active-title").textContent}!`;
  document.getElementById("complete-overlay").classList.remove("hidden");
}

document.getElementById("pause-resume-btn").addEventListener("click", (e) => {
  isPaused = !isPaused;
  e.target.textContent = isPaused ? "Resume" : "Pause";
});

document.getElementById("stop-focus-btn").addEventListener("click", exitFocusSession);
document.getElementById("done-btn").addEventListener("click", exitFocusSession);

function exitFocusSession() {
  isSessionRunning = false;
  clearInterval(timerInterval);
  clearInterval(quoteInterval);
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
  switchScreen(dashboardScreen);
}

// Detect Tab Switch or Fullscreen Exit
document.addEventListener("visibilitychange", () => {
  if (document.hidden && isSessionRunning) {
    triggerAlarmAndVibration(false);
    document.getElementById("distraction-overlay").classList.remove("hidden");
  }
});

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && isSessionRunning) {
    triggerAlarmAndVibration(false);
    document.getElementById("distraction-overlay").classList.remove("hidden");
  }
});

document.getElementById("return-fullscreen-btn").addEventListener("click", () => {
  document.getElementById("distraction-overlay").classList.add("hidden");
  enterFullscreen();
});

// Initialize UI
renderChips();
renderPresets();
updatePreview();
