export const GRID_SIZE = 14;
export const INITIAL_DIRECTION = "right";
export const TICK_MS = 150;

export const DIRECTION_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

const OPPOSITE_DIRECTIONS = {
  up: "down",
  down: "up",
  left: "right",
  right: "left"
};

export function createInitialState(random = Math.random) {
  const snake = [
    { x: 4, y: 7 },
    { x: 3, y: 7 },
    { x: 2, y: 7 }
  ];

  return {
    cols: GRID_SIZE,
    rows: GRID_SIZE,
    snake,
    direction: INITIAL_DIRECTION,
    nextDirection: INITIAL_DIRECTION,
    food: placeFood(snake, GRID_SIZE, GRID_SIZE, random),
    score: 0,
    status: "ready"
  };
}

export function queueDirection(state, requestedDirection) {
  if (!(requestedDirection in DIRECTION_VECTORS)) {
    return state;
  }

  if (requestedDirection === OPPOSITE_DIRECTIONS[state.direction] && state.snake.length > 1) {
    return state;
  }

  return {
    ...state,
    nextDirection: requestedDirection
  };
}

export function togglePause(state) {
  if (state.status === "game-over") {
    return state;
  }

  if (state.status === "paused") {
    return { ...state, status: "running" };
  }

  return { ...state, status: "paused" };
}

export function advanceState(state, random = Math.random) {
  if (state.status === "paused" || state.status === "game-over") {
    return state;
  }

  const direction = state.nextDirection;
  const head = state.snake[0];
  const vector = DIRECTION_VECTORS[direction];
  const nextHead = {
    x: head.x + vector.x,
    y: head.y + vector.y
  };

  const willEat = nextHead.x === state.food.x && nextHead.y === state.food.y;
  const bodyToCheck = willEat ? state.snake : state.snake.slice(0, -1);
  const hitWall =
    nextHead.x < 0 ||
    nextHead.x >= state.cols ||
    nextHead.y < 0 ||
    nextHead.y >= state.rows;
  const hitSelf = bodyToCheck.some((segment) => segment.x === nextHead.x && segment.y === nextHead.y);

  if (hitWall || hitSelf) {
    return {
      ...state,
      direction,
      status: "game-over"
    };
  }

  const nextSnake = [nextHead, ...state.snake];
  if (!willEat) {
    nextSnake.pop();
  }

  return {
    ...state,
    snake: nextSnake,
    direction,
    nextDirection: direction,
    food: willEat ? placeFood(nextSnake, state.cols, state.rows, random) : state.food,
    score: willEat ? state.score + 1 : state.score,
    status: "running"
  };
}

export function placeFood(snake, cols, rows, random = Math.random) {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const availableCells = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) {
        availableCells.push({ x, y });
      }
    }
  }

  if (availableCells.length === 0) {
    return null;
  }

  const index = Math.floor(random() * availableCells.length);
  return availableCells[index];
}

export function getCellType(state, x, y) {
  if (state.food && state.food.x === x && state.food.y === y) {
    return "food";
  }

  const snakeIndex = state.snake.findIndex((segment) => segment.x === x && segment.y === y);
  if (snakeIndex === 0) {
    return "head";
  }

  if (snakeIndex > 0) {
    return "snake";
  }

  return "empty";
}