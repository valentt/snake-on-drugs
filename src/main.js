import {
  GRID_SIZE,
  TICK_MS,
  advanceState,
  createInitialState,
  getCellType,
  queueDirection,
  togglePause
} from "./gameLogic.js";

const boardElement = document.querySelector("[data-board]");
const scoreElement = document.querySelector("[data-score]");
const bestElement = document.querySelector("[data-best]");
const statusElement = document.querySelector("[data-status]");
const overlayElement = document.querySelector("[data-overlay]");
const startOverlayElement = document.querySelector("[data-start-overlay]");
const overlayTitleElement = document.querySelector("[data-overlay-title]");
const restartButton = document.querySelector("[data-action='restart']");
const restartOverlayButton = document.querySelector("[data-action='restart-overlay']");
const startButton = document.querySelector("[data-action='start']");
const doseButtons = document.querySelectorAll("[data-dose]");
const pauseButton = document.querySelector("[data-action='pause']");
const directionButtons = document.querySelectorAll("[data-direction]");

const storageKey = "snake-feel-best-score";
const bestScore = Number(window.localStorage.getItem(storageKey) || 0);

let state = createInitialState();
let timerId = null;
let liveBestScore = bestScore;
let visualTick = 0;
let tripTicksRemaining = 0;
let tripDurationTicks = 0;
let tripCooldownTicks = 10;
let mirrorMode = "none";
let hasStarted = false;
let doseLevel = 0.25;
let tripPhase = 0;

function updateTripState() {
  if (state.status === "paused" || state.status === "game-over") {
    return;
  }

  if (tripTicksRemaining > 0) {
    tripTicksRemaining -= 1;
    tripPhase += 0.12 + doseLevel * 0.18;

    if (tripTicksRemaining === 0) {
      const cooldownBase = 44 - Math.round(doseLevel * 18);
      tripCooldownTicks = cooldownBase + Math.floor(Math.random() * (24 - Math.round(doseLevel * 8)));
      mirrorMode = "none";
      tripPhase = 0;
    }
    return;
  }

  if (tripCooldownTicks > 0) {
    tripCooldownTicks -= 1;
    return;
  }

  const tripBase = 8 + Math.round(doseLevel * 6);
  const tripRange = 8 + Math.round(doseLevel * 10);
  tripDurationTicks = tripBase + Math.floor(Math.random() * tripRange);
  tripTicksRemaining = tripDurationTicks;
  tripPhase = 0;
  mirrorMode = Math.random() < (0.18 + doseLevel * 0.42)
    ? (Math.random() < 0.5 ? "x" : "y")
    : "none";
}

function getSegmentAt(x, y) {
  return state.snake.findIndex((segment) => segment.x === x && segment.y === y);
}

function getLinkClass(previousSegment, nextSegment) {
  const vertical = previousSegment && nextSegment && previousSegment.x === nextSegment.x;
  const horizontal = previousSegment && nextSegment && previousSegment.y === nextSegment.y;

  if (vertical) {
    return "cell--flow-v";
  }

  if (horizontal) {
    return "cell--flow-h";
  }

  return "cell--flow-turn";
}

function getHeadDirection() {
  const head = state.snake[0];
  const neck = state.snake[1];

  if (!head || !neck) {
    return state.direction;
  }

  if (head.x > neck.x) {
    return "right";
  }

  if (head.x < neck.x) {
    return "left";
  }

  if (head.y > neck.y) {
    return "down";
  }

  return "up";
}

function renderBoard() {
  const isTripping = tripTicksRemaining > 0;
  const tripProgress = isTripping
    ? Math.sin(((tripDurationTicks - tripTicksRemaining) / Math.max(tripDurationTicks, 1)) * Math.PI)
    : 0;
  const doseFactor = 0.8 + doseLevel * 0.9;
  const ambientSpin = Math.sin(visualTick / 5) * Math.min(1.4 + state.score * 0.14, 5);
  const ambientZoom = 1 + Math.sin(visualTick / 4) * 0.014;
  const ambientDrift = Math.cos(visualTick / 6) * 1.5;
  const ambientHue = Math.sin(visualTick / (5.8 - doseLevel * 1.6)) * (10 + doseLevel * 18);
  const tripSpin = isTripping
    ? Math.sin(tripPhase) * Math.min((12 + state.score * 0.3) * doseFactor, 30)
    : 0;
  const tripZoom = isTripping
    ? tripProgress * Math.min((0.08 + state.score * 0.003) * doseFactor, 0.24)
    : 0;
  const tripDrift = isTripping
    ? Math.sin(tripPhase * 1.15) * ((3 + state.score * 0.1) * doseFactor)
    : 0;
  const tripWarp = isTripping ? 0.35 + tripProgress * (0.45 + doseLevel * 0.95) : 0;
  const tripHue = isTripping ? Math.sin(tripPhase * 1.35) * ((24 + state.score * 0.8) * doseFactor) : 0;
  const glowPulse = 1 + Math.abs(Math.sin(visualTick / (4.8 - doseLevel * 1.4))) * (0.08 + doseLevel * 0.18) + tripProgress * (0.18 + doseLevel * 0.5);
  const mirrorStrength = isTripping ? tripProgress : 0;
  const mirrorScaleX = mirrorMode === "x" ? 1 - mirrorStrength * 2 : 1;
  const mirrorScaleY = mirrorMode === "y" ? 1 - mirrorStrength * 2 : 1;

  boardElement.innerHTML = "";
  boardElement.style.setProperty("--grid-size", String(GRID_SIZE));
  boardElement.dataset.status = state.status;
  boardElement.dataset.trip = isTripping ? "active" : "idle";
  boardElement.style.setProperty("--pulse", String(ambientZoom + tripZoom + state.score * 0.003));
  boardElement.style.setProperty("--tilt-x", `${((state.snake[0]?.y ?? 0) - GRID_SIZE / 2) * 0.6}deg`);
  boardElement.style.setProperty("--tilt-y", `${((state.snake[0]?.x ?? 0) - GRID_SIZE / 2) * -0.6}deg`);
  boardElement.style.setProperty("--hue", String(((state.score * 23) + ambientHue + tripHue + 360) % 360));
  boardElement.style.setProperty("--spin", `${ambientSpin + tripSpin}deg`);
  boardElement.style.setProperty("--drift", `${ambientDrift + tripDrift}px`);
  boardElement.style.setProperty("--warp", String(tripWarp));
  boardElement.style.setProperty("--mirror-x", String(mirrorScaleX));
  boardElement.style.setProperty("--mirror-y", String(mirrorScaleY));
  boardElement.style.setProperty("--glow", String(glowPulse));
  boardElement.style.setProperty("--dose", String(doseLevel));

  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const cell = document.createElement("div");
      const cellType = getCellType(state, x, y);
      cell.className = `cell cell--${cellType}`;
      cell.style.setProperty("--distance", String(Math.abs(x - state.snake[0].x) + Math.abs(y - state.snake[0].y)));

      if (cellType === "head") {
        cell.classList.add(`cell--facing-${getHeadDirection()}`);
      }

      if (cellType === "snake") {
        const index = getSegmentAt(x, y);
        const previousSegment = state.snake[index - 1];
        const nextSegment = state.snake[index + 1];
        cell.classList.add(getLinkClass(previousSegment, nextSegment));
        cell.style.setProperty("--segment-index", String(index));
      }

      boardElement.appendChild(cell);
    }
  }
}

function updateHud() {
  liveBestScore = Math.max(liveBestScore, state.score);
  window.localStorage.setItem(storageKey, String(liveBestScore));

  scoreElement.textContent = String(state.score);
  bestElement.textContent = String(liveBestScore);
  statusElement.textContent = formatStatus(state.status);
  startOverlayElement.hidden = hasStarted;

  if (state.status === "game-over") {
    overlayElement.hidden = false;
    overlayTitleElement.textContent = `Reality folded at ${state.score}`;
  } else {
    overlayElement.hidden = true;
  }

  if (pauseButton) {
    pauseButton.textContent = state.status === "paused" ? "Resume" : "Pause";
  }
}

function formatStatus(status) {
  if (status === "game-over") {
    return "Overload";
  }

  if (status === "paused") {
    return "Suspended";
  }

  if (status === "running") {
    return "Seeing";
  }

  return hasStarted ? "Sober" : "Ready";
}

function tick() {
  visualTick += 1;
  updateTripState();
  state = advanceState(state);
  renderBoard();
  updateHud();
}

function startLoop() {
  if (timerId !== null) {
    window.clearInterval(timerId);
  }

  timerId = window.setInterval(tick, TICK_MS);
}

function stopLoop() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function startGame() {
  if (hasStarted) {
    return;
  }

  hasStarted = true;
  state = {
    ...state,
    status: "running"
  };
  updateHud();
  startLoop();
}

function restartGame() {
  visualTick = 0;
  tripTicksRemaining = 0;
  tripDurationTicks = 0;
  tripCooldownTicks = 10;
  tripPhase = 0;
  mirrorMode = "none";
  hasStarted = true;
  state = createInitialState();
  state = {
    ...state,
    status: "running"
  };
  renderBoard();
  updateHud();
  startLoop();
}

function returnToStart() {
  stopLoop();
  visualTick = 0;
  tripTicksRemaining = 0;
  tripDurationTicks = 0;
  tripCooldownTicks = 10;
  tripPhase = 0;
  mirrorMode = "none";
  hasStarted = false;
  state = createInitialState();
  renderBoard();
  updateHud();
}

function handleDirection(direction) {
  state = queueDirection(state, direction);
}

function handleKeydown(event) {
  const keyMap = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    W: "up",
    s: "down",
    S: "down",
    a: "left",
    A: "left",
    d: "right",
    D: "right"
  };

  if (event.key === " ") {
    event.preventDefault();
    state = togglePause(state);
    updateHud();
    return;
  }

  const direction = keyMap[event.key];
  if (direction) {
    event.preventDefault();
    handleDirection(direction);
  }
}

if (restartButton) {
  restartButton.addEventListener("click", returnToStart);
}

if (restartOverlayButton) {
  restartOverlayButton.addEventListener("click", restartGame);
}

if (startButton) {
  startButton.addEventListener("click", startGame);
}

doseButtons.forEach((button) => {
  button.addEventListener("click", () => {
    doseLevel = Number(button.dataset.dose || 0.25);
    doseButtons.forEach((candidate) => {
      const isSelected = candidate === button;
      candidate.classList.toggle("is-selected", isSelected);
      candidate.dataset.selected = isSelected ? "true" : "false";
      candidate.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
    renderBoard();
    updateHud();
  });
});

if (overlayElement) {
  overlayElement.addEventListener("click", restartGame);
}

if (pauseButton) {
  pauseButton.addEventListener("click", () => {
    state = togglePause(state);
    updateHud();
  });
}

directionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    handleDirection(button.dataset.direction);
  });
});

window.addEventListener("keydown", handleKeydown);

renderBoard();
updateHud();
