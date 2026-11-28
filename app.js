const state = {
  players: 4,
  teams: 2,
  mode: "basic",
  assignments: [],
  teamNames: [],
  teamSizes: [2, 2],
  playerEmojiSets: [],
};

const colors = ["#9A64FF", "#35C8B1", "#FF6B8A", "#FFB84D", "#62A8FF", "#D989FF", "#A5D95C", "#FF8664", "#6DD6E7", "#E8D45C", "#7786FF", "#E782C6"];
const emojiPool = ["🍋", "🪩", "🫧", "🍒", "🌙", "⚡️", "🪐", "🌈", "🦋", "🍀", "🧿", "🧡", "🌼", "🛼", "🍄", "🪻", "🧩", "🐬", "🍉", "🪷", "🎲", "🦩", "🥝", "🪁", "🐙", "🧸", "🪄", "🧶", "🌶️", "🥏", "🐝", "🎈", "🦚", "☀️", "🪸", "🦄"];
const $ = (id) => document.getElementById(id);

function balancedSizes(players = state.players, teams = state.teams) {
  const base = Math.floor(players / teams);
  const remainder = players % teams;
  return Array.from({ length: teams }, (_, i) => base + (i < remainder ? 1 : 0));
}

function resetTargets() {
  state.teamSizes = balancedSizes();
}

function updateSetup() {
  $("playersValue").textContent = state.players;
  $("teamsValue").textContent = state.teams;
  document.querySelector('[data-counter="players"][data-delta="-1"]').disabled = state.players <= 2;
  document.querySelector('[data-counter="players"][data-delta="1"]').disabled = state.players >= 60;
  document.querySelector('[data-counter="teams"][data-delta="-1"]').disabled = state.teams <= 2;
  document.querySelector('[data-counter="teams"][data-delta="1"]').disabled = state.teams >= Math.min(12, state.players);
  updateTeamFields();
  updateStartButton();
}

function updateTeamFields() {
  if (state.mode !== "expert") return;
  const container = $("teamNameFields");
  const names = [...container.querySelectorAll(".team-name")].map(input => input.value);
  container.innerHTML = "";
  for (let i = 0; i < state.teams; i++) {
    const card = document.createElement("article");
    card.className = "expert-team-card";
    card.style.setProperty("--team-color", colors[i % colors.length]);

    const heading = document.createElement("div");
    heading.className = "expert-team-heading";
    const marker = document.createElement("span");
    marker.className = "team-marker";
    marker.textContent = String(i + 1).padStart(2, "0");
    const name = document.createElement("input");
    name.className = "team-name";
    name.maxLength = 24;
    name.placeholder = `Команда ${i + 1}`;
    name.setAttribute("aria-label", `Название команды ${i + 1}`);
    name.value = names[i] ?? state.teamNames[i] ?? "";
    name.addEventListener("input", () => { state.teamNames[i] = name.value; });
    heading.append(marker, name);

    const sizeLabel = document.createElement("label");
    sizeLabel.className = "size-field";
    sizeLabel.innerHTML = `<span>Игроков</span>`;
    const size = document.createElement("input");
    size.className = "team-size";
    size.type = "number";
    size.inputMode = "numeric";
    size.min = "0";
    size.max = String(state.players);
    size.step = "1";
    size.value = state.teamSizes[i] ?? 0;
    size.setAttribute("aria-label", `Количество игроков в команде ${i + 1}`);
    size.addEventListener("input", () => {
      const value = size.value === "" ? 0 : Math.max(0, Math.min(state.players, Number(size.value) || 0));
      state.teamSizes[i] = value;
      updateStartButton();
    });
    sizeLabel.append(size);
    card.append(heading, sizeLabel);
    container.append(card);
  }
}

function teamName(index) {
  return state.mode === "expert" && state.teamNames[index]?.trim()
    ? state.teamNames[index].trim()
    : `Команда ${index + 1}`;
}

function playerWord(count) {
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return "игроков";
  const last = count % 10;
  if (last === 1) return "игрок";
  if (last >= 2 && last <= 4) return "игрока";
  return "игроков";
}

function switchMode(mode) {
  state.mode = mode;
  $("basicMode").classList.toggle("active", mode === "basic");
  $("expertMode").classList.toggle("active", mode === "expert");
  $("basicMode").setAttribute("aria-selected", String(mode === "basic"));
  $("expertMode").setAttribute("aria-selected", String(mode === "expert"));
  $("expertOptions").hidden = mode !== "expert";
  updateTeamFields();
  updateStartButton();
}

function updateStartButton() {
  $("startCount").textContent = `${state.players} ${playerWord(state.players)}`;
  if (state.mode !== "expert") {
    $("startButton").disabled = false;
    $("allocationHint").textContent = "Сумма игроков в командах должна совпадать с общим числом.";
    $("allocationHint").classList.remove("invalid");
    return;
  }
  const total = state.teamSizes.slice(0, state.teams).reduce((sum, count) => sum + count, 0);
  const difference = state.players - total;
  const matches = difference === 0;
  $("startButton").disabled = !matches;
  $("allocationHint").textContent = matches
    ? `Всего ${total} из ${state.players} игроков — всё сходится.`
    : difference > 0
      ? `Распределено ${total} из ${state.players}. Добавьте ещё ${difference}.`
      : `Распределено ${total} из ${state.players}. Уберите ${Math.abs(difference)}.`;
  $("allocationHint").classList.toggle("invalid", !matches);
}

function makeEmojiSets() {
  state.playerEmojiSets = Array.from({ length: state.players }, () => {
    const pool = [...emojiPool];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);
  });
}

function startDraw() {
  if (state.mode === "expert" && state.teamSizes.slice(0, state.teams).reduce((sum, count) => sum + count, 0) !== state.players) return;
  state.assignments = Array(state.players).fill(null);
  makeEmojiSets();
  $("setupScreen").hidden = true;
  $("drawScreen").hidden = false;
  $("restartButton").hidden = false;
  clearAssignmentToast();
  renderDraw();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function returnToSetup() {
  clearAssignmentToast();
  $("drawScreen").hidden = true;
  $("setupScreen").hidden = false;
  $("restartButton").hidden = true;
  updateSetup();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function capacityForTeam(index) {
  return state.mode === "expert" ? (state.teamSizes[index] ?? 0) : null;
}

function pickTeam() {
  const counts = Array(state.teams).fill(0);
  state.assignments.forEach(team => { if (team !== null) counts[team]++; });
  if (state.mode === "expert") {
    const available = counts.map((count, index) => count < capacityForTeam(index) ? index : -1).filter(index => index >= 0);
    return available[Math.floor(Math.random() * available.length)];
  }
  const lowest = Math.min(...counts);
  const choices = counts.map((count, index) => count === lowest ? index : -1).filter(index => index >= 0);
  return choices[Math.floor(Math.random() * choices.length)];
}

let toastTimer;
function showAssignmentToast(team) {
  const toast = $("assignmentToast");
  clearTimeout(toastTimer);
  toast.style.setProperty("--team-color", colors[team % colors.length]);
  $("toastNumber").textContent = String(team + 1);
  toast.hidden = false;
  toast.classList.remove("show");
  requestAnimationFrame(() => toast.classList.add("show"));
  toastTimer = window.setTimeout(clearAssignmentToast, 1050);
}

function clearAssignmentToast() {
  clearTimeout(toastTimer);
  const toast = $("assignmentToast");
  if (!toast) return;
  toast.classList.remove("show");
  toast.hidden = true;
}

function assignPlayer(index) {
  if (state.assignments[index] !== null) return;
  const team = pickTeam();
  if (team === undefined) return;
  state.assignments[index] = team;
  showAssignmentToast(team);
  renderDraw();
}

function renderDraw() {
  const assigned = state.assignments.filter(team => team !== null).length;
  $("drawCount").textContent = `${assigned} / ${state.players}`;
  $("progressBar").style.width = `${(assigned / state.players) * 100}%`;
  $("drawPrompt").textContent = assigned === state.players
    ? "Распределение завершено. Команды готовы."
    : "Передайте телефон игрокам. Каждый выбирает одну карточку.";
  const grid = $("playerGrid");
  grid.innerHTML = "";
  state.assignments.forEach((team, index) => {
    const button = document.createElement("button");
    button.className = `player-card${team === null ? "" : " assigned"}`;
    button.setAttribute("aria-label", team === null
      ? `Игрок ${index + 1}, нажмите для распределения`
      : `Игрок ${index + 1}, ${teamName(team)}, команда ${team + 1}`);
    button.innerHTML = `<span class="player-number">${String(index + 1).padStart(2, "0")}</span>`;
    const emojis = state.playerEmojiSets[index].map(emoji => `<span>${emoji}</span>`).join("");
    if (team !== null) {
      button.style.setProperty("--team-color", colors[team % colors.length]);
      button.innerHTML += `<span class="team-emojis" aria-hidden="true">${emojis}</span><span class="assigned-team-number">${team + 1}</span>`;
      button.disabled = true;
    } else {
      button.innerHTML += `<span class="team-emojis" aria-hidden="true">${emojis}</span>`;
      button.addEventListener("click", () => assignPlayer(index));
    }
    grid.append(button);
  });
  $("results").hidden = assigned !== state.players;
  if (assigned === state.players) renderResults();
}

function renderResults() {
  const container = $("teamResults");
  container.innerHTML = "";
  for (let i = 0; i < state.teams; i++) {
    const players = state.assignments.map((team, n) => team === i ? n + 1 : null).filter(Boolean);
    const card = document.createElement("article");
    card.className = "team-result";
    card.style.setProperty("--team-color", colors[i % colors.length]);
    card.innerHTML = `<div class="result-top"><span class="result-number">КОМАНДА ${i + 1}</span></div><h3>${escapeHtml(teamName(i))}<span>${players.length} ${playerWord(players.length)}</span></h3><p>${players.map(n => `№ ${n}`).join("　·　") || "—"}</p>`;
    container.append(card);
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

document.querySelectorAll("[data-counter]").forEach(button => button.addEventListener("click", () => {
  const key = button.dataset.counter;
  const delta = Number(button.dataset.delta);
  state[key] += delta;
  if (key === "players" && state.teams > state.players) state.teams = state.players;
  resetTargets();
  updateSetup();
}));

$("basicMode").addEventListener("click", () => switchMode("basic"));
$("expertMode").addEventListener("click", () => switchMode("expert"));
$("startButton").addEventListener("click", startDraw);
$("homeButton").addEventListener("click", returnToSetup);
$("homeMarkButton").addEventListener("click", returnToSetup);
$("restartButton").addEventListener("click", () => {
  state.assignments = Array(state.players).fill(null);
  makeEmojiSets();
  clearAssignmentToast();
  renderDraw();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Prevent iOS Safari from treating rapid taps as a request to zoom.
document.addEventListener("gesturestart", event => event.preventDefault(), { passive: false });
document.addEventListener("gesturechange", event => event.preventDefault(), { passive: false });
document.addEventListener("gestureend", event => event.preventDefault(), { passive: false });

resetTargets();
updateSetup();
