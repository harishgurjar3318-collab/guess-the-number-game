
const $ = (id) => document.getElementById(id);

const levels = {
  easy:   { max: 50, attempts: 10, time: 60 },
  medium: { max: 100, attempts: 7, time: 45 },
  hard:   { max: 200, attempts: 5, time: 30 }
};

const RECORDS_KEY = "numberQuestRecords";
const BEST_KEY = "numberQuestBest";

let selectedLevel = "easy";
let secretNumber = 0;
let attemptsLeft = 0;
let timeLeft = 0;
let timerId = null;
let player = "";
let gameActive = false;
let gameFinished = false;
let hintUsed = false;
let guessCount = 0;
let sourceFiles = {};

function getRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(RECORDS_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function getBestScores() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveRecord(record) {
  try {
    const records = getRecords();
    records.unshift(record);
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    return true;
  } catch {
    alert("Record save nahi ho paya. Browser storage check karein.");
    return false;
  }
}

function saveBestScore() {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(bestScores));
  } catch {
    // The current game can still continue if storage is unavailable.
  }
}

let bestScores = getBestScores();

function updateBestDisplay() {
  $("bestScore").textContent = bestScores[selectedLevel] || 0;
}

function updateStats() {
  $("attempts").textContent = attemptsLeft;
  $("timer").textContent = timeLeft + "s";
  $("timer").style.color = timeLeft <= 10 ? "#fda4af" : "";
}

function setMessage(text, type = "") {
  $("message").textContent = text;
  $("message").className = "message " + type;
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();

  timerId = setInterval(() => {
    if (!gameActive) return;

    timeLeft--;
    updateStats();

    if (timeLeft <= 0) {
      finishGame(false, "Time is up! You Lose!");
    }
  }, 1000);
}

function hidePanels() {
  ["recordsPanel", "howPanel", "codePanel"].forEach(id => {
    $(id).classList.add("hidden");
  });
}

function startGame() {
  const name = $("playerName").value.trim();

  if (!name) {
    $("setupError").textContent = "Please enter your name first!";
    $("playerName").focus();
    return;
  }

  if (name.length > 30) {
    $("setupError").textContent = "Name must be 30 characters or less.";
    return;
  }

  $("setupError").textContent = "";
  player = name;
  hidePanels();

  const config = levels[selectedLevel];

  secretNumber = Math.floor(Math.random() * config.max) + 1;
  attemptsLeft = config.attempts;
  timeLeft = config.time;
  guessCount = 0;
  hintUsed = false;
  gameActive = true;
  gameFinished = false;

  $("welcome").textContent = player;
  $("levelBadge").textContent = selectedLevel.toUpperCase();
  $("range").textContent = `1 — ${config.max}`;
  $("guessInput").min = 1;
  $("guessInput").max = config.max;
  $("guessInput").value = "";
  $("guessInput").disabled = false;
  $("guessInput").placeholder = `Enter 1 to ${config.max}`;
  $("guessInput").focus();

  $("setup").classList.add("hidden");
  $("game").classList.remove("hidden");

  $("guessForm").querySelector('button[type="submit"]').disabled = false;
  $("hintBtn").disabled = false;

  $("hintBtn").textContent = "💡 Get Hint";
  $("restartBtn").textContent = "↻ New Game";

  $("question")?.remove();
  setMessage("Game started! Make your first guess.");
  updateStats();
  updateBestDisplay();
  startTimer();
}

function finishGame(won, message) {
  if (gameFinished) return;

  gameFinished = true;
  gameActive = false;
  stopTimer();

  $("guessInput").disabled = true;
  $("guessForm").querySelector('button[type="submit"]').disabled = true;
  $("hintBtn").disabled = true;

  setMessage(message, won ? "win" : "lose");

  const score = won
    ? Math.max(100, (attemptsLeft + 1) * 100 + timeLeft * 10)
    : 0;

  if (won && score > (bestScores[selectedLevel] || 0)) {
    bestScores[selectedLevel] = score;
    saveBestScore();
    updateBestDisplay();
  }

  saveRecord({
    name: player,
    level: selectedLevel,
    result: won ? "Win" : "Lose",
    score: score,
    attemptsUsed: guessCount,
    timeUsed: levels[selectedLevel].time - timeLeft,
    date: new Date().toLocaleString()
  });

  $("recordsBtn").textContent = "🏆 Records";
}

function makeGuess(event) {
  event.preventDefault();

  if (!gameActive) return;

  const input = $("guessInput");
  const guess = input.value.trim();
  const number = Number(guess);
  const max = levels[selectedLevel].max;

  if (guess === "" || !Number.isInteger(number) ||
      number < 1 || number > max) {
    setMessage(`Enter a whole number from 1 to ${max}.`);
    input.focus();
    return;
  }

  attemptsLeft--;
  guessCount++;
  updateStats();

  if (number === secretNumber) {
    finishGame(true, `🎉 You Win, ${player}! The number was ${secretNumber}.`);
    return;
  }

  if (attemptsLeft <= 0) {
    finishGame(false, `😢 You Lose! The number was ${secretNumber}.`);
    return;
  }

  if (number < secretNumber) {
    setMessage("📈 Too low! Try a bigger number.");
  } else {
    setMessage("📉 Too high! Try a smaller number.");
  }

  input.value = "";
  input.focus();
}

function giveHint() {
  if (!gameActive || hintUsed) return;

  if (attemptsLeft <= 1) {
    setMessage("Keep your last attempt! Guess carefully.");
    return;
  }

  hintUsed = true;
  attemptsLeft--;
  $("hintBtn").disabled = true;
  $("hintBtn").textContent = "💡 Hint Used";
  updateStats();

  const parity = secretNumber % 2 === 0 ? "even" : "odd";
  const lower = Math.max(1, secretNumber - 10);
  const upper = Math.min(levels[selectedLevel].max, secretNumber + 10);

  setMessage(`Hint: The number is ${parity}, between ${lower} and ${upper}.`);

  if (attemptsLeft <= 0) {
    finishGame(false, `😢 You Lose! The number was ${secretNumber}.`);
  }
}

function showRecords() {
  const panel = $("recordsPanel");
  panel.classList.remove("hidden");
  $("howPanel").classList.add("hidden");
  $("codePanel").classList.add("hidden");

  const records = getRecords();
  const list = $("recordsList");

  if (!records.length) {
    list.innerHTML = '<p class="empty">No records yet. Play a game first!</p>';
    return;
  }

  const table = document.createElement("table");
  table.className = "record-table";

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  ["Name", "Level", "Result", "Score", "Attempts", "Time"].forEach(label => {
    const th = document.createElement("th");
    th.textContent = label;
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  records.forEach(record => {
    const tr = document.createElement("tr");
    const values = [
      record.name,
      record.level,
      record.result,
      record.score,
      record.attemptsUsed,
      `${record.timeUsed}s`
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = String(value ?? "");
      tr.appendChild(td);
    });

    tr.title = record.date || "";
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  list.replaceChildren(table);
}

async function loadSourceFile(file) {
  const status = $("codeStatus");
  const output = $("codeOutput");

  if (sourceFiles[file]) {
    output.textContent = sourceFiles[file];
    status.textContent = file;
    return;
  }

  status.textContent = `Loading ${file}...`;
  output.textContent = "";

  try {
    const response = await fetch(file, { cache: "no-store" });

    if (!response.ok) {
      throw new Error("File could not be loaded.");
    }

    sourceFiles[file] = await response.text();
    output.textContent = sourceFiles[file];
    status.textContent = `${file} — complete source`;
  } catch {
    status.textContent =
      "Could not load this file. Run the project using VS Code Live Server.";
    output.textContent = "";
  }
}

function showCode() {
  hidePanels();
  $("codePanel").classList.remove("hidden");

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.file === "index.html");
  });

  loadSourceFile("index.html");
}

document.querySelectorAll(".level").forEach(button => {
  button.addEventListener("click", () => {
    selectedLevel = button.dataset.level;

    document.querySelectorAll(".level").forEach(level => {
      level.classList.toggle("selected", level === button);
    });

    updateBestDisplay();
  });
});

$("startBtn").addEventListener("click", startGame);
$("guessForm").addEventListener("submit", makeGuess);
$("hintBtn").addEventListener("click", giveHint);

$("restartBtn").addEventListener("click", () => {
  $("game").classList.add("hidden");
  $("setup").classList.remove("hidden");
  stopTimer();
  gameActive = false;
  gameFinished = false;
  $("playerName").value = player;
  $("setupError").textContent = "";
});

$("recordsBtn").addEventListener("click", showRecords);

$("closeRecords").addEventListener("click", () => {
  $("recordsPanel").classList.add("hidden");
});

$("clearRecords").addEventListener("click", () => {
  if (!confirm("Are you sure you want to delete all game records?")) return;

  try {
    localStorage.removeItem(RECORDS_KEY);
    localStorage.removeItem(BEST_KEY);
    bestScores = {};
    updateBestDisplay();
    showRecords();
  } catch {
    alert("Could not clear records. Check browser storage settings.");
  }
});

$("howBtn").addEventListener("click", () => {
  $("howPanel").classList.toggle("hidden");
  $("recordsPanel").classList.add("hidden");
  $("codePanel").classList.add("hidden");
});

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    $(button.dataset.close).classList.add("hidden");
  });
});

$("codeBtn").addEventListener("click", showCode);

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    loadSourceFile(button.dataset.file);
  });
});

$("copyCode").addEventListener("click", async () => {
  const code = $("codeOutput").textContent;

  if (!code) {
    $("codeStatus").textContent = "No code loaded to copy.";
    return;
  }

  try {
    await navigator.clipboard.writeText(code);
    $("codeStatus").textContent = "Code copied successfully!";
  } catch {
    $("codeStatus").textContent =
      "Copy failed. Select the code and press Ctrl+C.";
  }
});

updateBestDisplay();
