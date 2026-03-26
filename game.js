const state = {
  score: 0,
  best: Number(localStorage.getItem("fusion-best") || 0),
  level: 1,
  combo: 1,
  heat: 0,
  stability: 100,
  energy: 0,
  alive: true,
  time: 0,
  lastInjectAt: 0
};

const els = {
  score: document.getElementById("score"),
  best: document.getElementById("best"),
  level: document.getElementById("level"),
  combo: document.getElementById("combo"),
  heatText: document.getElementById("heatText"),
  stabilityText: document.getElementById("stabilityText"),
  energyText: document.getElementById("energyText"),
  heatBar: document.getElementById("heatBar"),
  stabilityBar: document.getElementById("stabilityBar"),
  energyBar: document.getElementById("energyBar"),
  injectBtn: document.getElementById("injectBtn"),
  ventBtn: document.getElementById("ventBtn"),
  restartBtn: document.getElementById("restartBtn"),
  status: document.getElementById("status"),
  reactorCore: document.getElementById("reactorCore")
};

els.best.textContent = state.best;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function updateUI() {
  els.score.textContent = Math.floor(state.score);
  els.best.textContent = Math.floor(state.best);
  els.level.textContent = state.level;
  els.combo.textContent = "x" + state.combo.toFixed(1);

  els.heatText.textContent = Math.round(state.heat) + "%";
  els.stabilityText.textContent = Math.round(state.stability) + "%";
  els.energyText.textContent = Math.round(state.energy) + "%";

  els.heatBar.style.width = state.heat + "%";
  els.stabilityBar.style.width = state.stability + "%";
  els.energyBar.style.width = state.energy + "%";

  const glow = 1 + state.energy / 140;
  const scale = 1 + state.energy / 500;
  els.reactorCore.style.transform = "scale(" + scale + ")";
  els.reactorCore.style.filter = "brightness(" + glow + ") saturate(" + (1 + state.combo / 8) + ")";

  document.body.classList.toggle("warning", state.heat > 80 || state.stability < 25);
  document.body.classList.toggle("game-over", !state.alive);
}

function setStatus(text) {
  els.status.textContent = text;
}

function inject() {
  if (!state.alive) return;

  const now = performance.now();
  const delta = now - state.lastInjectAt;
  state.lastInjectAt = now;

  if (delta > 250 && delta < 1100) {
    state.combo = clamp(state.combo + 0.1, 1, 4);
  } else {
    state.combo = clamp(state.combo - 0.15, 1, 4);
  }

  const heatGain = 10 + state.level * 1.8;
  const energyGain = 14 + state.level * 1.4;
  const scoreGain = (8 + state.level * 2) * state.combo;

  state.heat = clamp(state.heat + heatGain, 0, 100);
  state.energy = clamp(state.energy + energyGain, 0, 100);
  state.score += scoreGain;

  if (state.heat > 92) {
    state.stability = clamp(state.stability - 9, 0, 100);
    setStatus("Critical heat spike! Magnetic containment slipping.");
  } else if (state.combo >= 2.5) {
    setStatus("Clean ignition rhythm. Plasma stream stabilized.");
  } else {
    setStatus("Plasma injected.");
  }

  updateUI();
  checkGameOver();
}

function vent() {
  if (!state.alive) return;

  state.heat = clamp(state.heat - 28, 0, 100);
  state.energy = clamp(state.energy - 14, 0, 100);
  state.stability = clamp(state.stability - 6, 0, 100);
  state.combo = clamp(state.combo - 0.5, 1, 4);

  setStatus("Emergency vent triggered. Heat reduced, stability impacted.");
  updateUI();
  checkGameOver();
}

function tick() {
  if (!state.alive) return;

  state.time += 1 / 30;

  const difficulty = 1 + state.time / 24;
  state.level = Math.max(1, Math.floor(difficulty));

  const passiveHeat = 1.2 + state.level * 0.18;
  const passiveEnergyLoss = 2.8 + state.level * 0.15;
  const passiveStabilityLoss =
    (state.heat > 70 ? (state.heat - 70) * 0.05 : 0) +
    (state.energy < 18 ? 0.55 : 0.1) +
    state.level * 0.04;

  state.heat = clamp(state.heat - 1.6 + passiveHeat, 0, 100);
  state.energy = clamp(state.energy - passiveEnergyLoss, 0, 100);
  state.stability = clamp(state.stability - passiveStabilityLoss, 0, 100);

  if (state.energy > 45 && state.heat < 78) {
    state.score += 0.6 * state.combo;
  }

  if (state.heat < 35 && state.energy > 30) {
    state.stability = clamp(state.stability + 0.18, 0, 100);
  }

  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem("fusion-best", String(Math.floor(state.best)));
  }

  if (state.heat > 85) {
    setStatus("Warning: reactor temperature approaching unsafe levels.");
  } else if (state.stability < 20) {
    setStatus("Warning: stability collapsing.");
  } else if (state.energy < 10) {
    setStatus("Reactor output weak. Inject plasma to sustain the core.");
  }

  updateUI();
  checkGameOver();
}

function checkGameOver() {
  if (state.heat >= 100) {
    endGame("Meltdown. The reactor core overheated.");
  } else if (state.stability <= 0) {
    endGame("Containment failure. The plasma stream destabilized.");
  }
}

function endGame(message) {
  state.alive = false;
  setStatus(message + " Final score: " + Math.floor(state.score));
  els.restartBtn.classList.remove("hidden");
  updateUI();
}

function restart() {
  state.score = 0;
  state.level = 1;
  state.combo = 1;
  state.heat = 0;
  state.stability = 100;
  state.energy = 0;
  state.alive = true;
  state.time = 0;
  state.lastInjectAt = 0;

  setStatus("Reactor online.");
  els.restartBtn.classList.add("hidden");
  updateUI();
}

els.injectBtn.addEventListener("click", inject);
els.ventBtn.addEventListener("click", vent);
els.restartBtn.addEventListener("click", restart);

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    inject();
  }
  if (e.key && e.key.toLowerCase() === "v") {
    vent();
  }
  if (e.key && e.key.toLowerCase() === "r" && !state.alive) {
    restart();
  }
});

updateUI();
setStatus("Reactor online.");
setInterval(tick, 1000 / 30);
