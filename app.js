const state = { players: 4, teams: 2, mode: "basic", assignments: [], teamNames: [], history: [] };
const colors = ["#084ca9", "#e34b4b", "#20845b", "#8a4cc2", "#df8b19", "#117c94", "#bd397c", "#58657a"];
const $ = (id) => document.getElementById(id);

function updateSetup() {
  $("playersValue").textContent = state.players;
  $("teamsValue").textContent = state.teams;
  $("startButton").innerHTML = `<span aria-hidden="true">ϟ</span> C'est parti ! (${state.players} Joueurs)`;
  document.querySelector('[data-counter="players"][data-delta="-1"]').disabled = state.players <= 2;
  document.querySelector('[data-counter="players"][data-delta="1"]').disabled = state.players >= 60;
  document.querySelector('[data-counter="teams"][data-delta="-1"]').disabled = state.teams <= 2;
  document.querySelector('[data-counter="teams"][data-delta="1"]').disabled = state.teams >= Math.min(12, state.players);
  updateTeamNameFields();
}

function updateTeamNameFields() {
  if (state.mode !== "expert") return;
  const container = $("teamNameFields");
  const existing = [...container.querySelectorAll("input")].map(input => input.value);
  container.innerHTML = "";
  for (let i = 0; i < state.teams; i++) {
    const input = document.createElement("input");
    input.maxLength = 24;
    input.placeholder = `Équipe ${i + 1}`;
    input.setAttribute("aria-label", `Nom de l'équipe ${i + 1}`);
    input.value = existing[i] ?? state.teamNames[i] ?? "";
    input.addEventListener("input", () => { state.teamNames[i] = input.value; });
    container.append(input);
  }
}

function teamName(index) { return state.teamNames[index]?.trim() || `Équipe ${index + 1}`; }
function switchMode(mode) {
  state.mode = mode;
  $("basicMode").classList.toggle("active", mode === "basic");
  $("expertMode").classList.toggle("active", mode === "expert");
  $("basicMode").setAttribute("aria-selected", String(mode === "basic"));
  $("expertMode").setAttribute("aria-selected", String(mode === "expert"));
  $("expertOptions").hidden = mode !== "expert";
  updateTeamNameFields();
}

function startDraw() {
  state.assignments = Array(state.players).fill(null);
  state.history = [];
  $("setupScreen").hidden = true;
  $("drawScreen").hidden = false;
  $("backButton").hidden = false;
  $("drawActions").hidden = false;
  renderDraw();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function pickTeam() {
  const counts = Array(state.teams).fill(0);
  state.assignments.forEach(team => { if (team !== null) counts[team]++; });
  const lowest = Math.min(...counts);
  const choices = counts.map((count, index) => count === lowest ? index : -1).filter(index => index >= 0);
  return choices[Math.floor(Math.random() * choices.length)];
}

function assignPlayer(index) {
  if (state.assignments[index] !== null) return;
  state.history.push(index);
  state.assignments[index] = pickTeam();
  renderDraw();
}

function renderDraw() {
  const assigned = state.assignments.filter(team => team !== null).length;
  $("drawSummary").innerHTML = `<strong>${state.players} Joueurs - ${state.teams} Équipes</strong><br>${assigned === state.players ? "Tous les joueurs ont rejoint une équipe." : "Chaque joueur doit maintenant appuyer sur un bouton"}`;
  $("progressBar").style.width = `${(assigned / state.players) * 100}%`;
  const grid = $("playerGrid");
  grid.innerHTML = "";
  state.assignments.forEach((team, index) => {
    const button = document.createElement("button");
    button.className = `player-card${team === null ? "" : " assigned"}`;
    button.setAttribute("aria-label", team === null ? `Joueur ${index + 1}, appuyer pour tirer au sort` : `Joueur ${index + 1}, ${teamName(team)}`);
    if (team !== null) {
      button.style.setProperty("--team-color", colors[team % colors.length]);
      button.innerHTML = `<span class="player-name">${escapeHtml(teamName(team))}</span>`;
      button.disabled = true;
    } else {
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M3.5 21c.5-5 3.5-8 8.5-8s8 3 8.5 8z"/></svg><span>Appuyez ici</span>`;
      button.addEventListener("click", () => assignPlayer(index));
    }
    grid.append(button);
  });
  $("results").hidden = assigned !== state.players;
  if (assigned === state.players) renderResults();
  $("undoButton").disabled = state.history.length === 0;
}

function renderResults() {
  const container = $("teamResults");
  container.innerHTML = "";
  for (let i = 0; i < state.teams; i++) {
    const count = state.assignments.filter(team => team === i).length;
    const card = document.createElement("article");
    card.className = "team-result";
    card.style.setProperty("--team-color", colors[i % colors.length]);
    card.innerHTML = `<h3>${escapeHtml(teamName(i))} · ${count}</h3><p>${Array.from({ length: count }, (_, j) => `Joueur ${state.assignments.map((team, n) => team === i ? n + 1 : null).filter(Boolean)[j]}`).join(" · ") || "—"}</p>`;
    container.append(card);
  }
}

function escapeHtml(value) { return String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]); }
function backToSetup() {
  $("drawScreen").hidden = true;
  $("setupScreen").hidden = false;
  $("backButton").hidden = true;
  $("drawActions").hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-counter]").forEach(button => button.addEventListener("click", () => {
  const key = button.dataset.counter;
  const delta = Number(button.dataset.delta);
  state[key] += delta;
  if (key === "players" && state.teams > state.players) state.teams = state.players;
  updateSetup();
}));
$("basicMode").addEventListener("click", () => switchMode("basic"));
$("expertMode").addEventListener("click", () => switchMode("expert"));
$("startButton").addEventListener("click", startDraw);
$("backButton").addEventListener("click", backToSetup);
$("restartButton").addEventListener("click", startDraw);
$("undoButton").addEventListener("click", () => {
  const index = state.history.pop();
  if (index !== undefined) { state.assignments[index] = null; renderDraw(); }
});
updateSetup();
