import test from "node:test";
import assert from "node:assert/strict";

import {
  advanceState,
  createInitialState,
  placeFood,
  queueDirection,
  togglePause
} from "../src/gameLogic.js";

test("moves the snake forward using queued direction", () => {
  let state = createInitialState(() => 0);
  state = queueDirection(state, "up");
  state = advanceState(state, () => 0);

  assert.deepEqual(state.snake[0], { x: 4, y: 6 });
  assert.equal(state.direction, "up");
  assert.equal(state.status, "running");
});

test("ignores direct reversal into the snake body", () => {
  let state = createInitialState(() => 0);
  state = queueDirection(state, "left");
  state = advanceState(state, () => 0);

  assert.deepEqual(state.snake[0], { x: 5, y: 7 });
  assert.equal(state.direction, "right");
});

test("grows and increases score when food is eaten", () => {
  const state = {
    ...createInitialState(() => 0),
    snake: [
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 0, y: 2 }
    ],
    food: { x: 3, y: 2 },
    direction: "right",
    nextDirection: "right",
    status: "running"
  };

  const nextState = advanceState(state, () => 0);

  assert.equal(nextState.score, 1);
  assert.equal(nextState.snake.length, 4);
  assert.deepEqual(nextState.snake[0], { x: 3, y: 2 });
  assert.notDeepEqual(nextState.food, { x: 3, y: 2 });
});

test("marks game over on wall collision", () => {
  const state = {
    ...createInitialState(() => 0),
    snake: [{ x: 13, y: 1 }],
    direction: "right",
    nextDirection: "right",
    food: { x: 0, y: 0 },
    status: "running"
  };

  const nextState = advanceState(state, () => 0);
  assert.equal(nextState.status, "game-over");
});

test("placeFood never chooses an occupied snake cell", () => {
  const snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 }
  ];

  const food = placeFood(snake, 4, 2, () => 0);
  assert.deepEqual(food, { x: 3, y: 0 });
});

test("togglePause switches between paused and running but not after game over", () => {
  const paused = togglePause({
    ...createInitialState(() => 0),
    status: "running"
  });

  assert.equal(paused.status, "paused");
  assert.equal(togglePause(paused).status, "running");
  assert.equal(
    togglePause({
      ...paused,
      status: "game-over"
    }).status,
    "game-over"
  );
});