import { useEffect, useRef, useState } from "react";

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const BASE_STEP_MS = 200; // starting (slower) speed
const MIN_STEP_MS = 70;   // max speed cap
const SPEED_INCREMENT = 5; // speed up per food

const INITIAL_SNAKE = [
  { x: 8, y: 10 },
  { x: 7, y: 10 },
];
const INITIAL_DIRECTION = { x: 1, y: 0 };

export default function SnakeGame() {
  const canvasRef = useRef(null);
  const snakeRef = useRef([...INITIAL_SNAKE]);
  const foodRef = useRef(randomFood(INITIAL_SNAKE));
  const directionRef = useRef(INITIAL_DIRECTION);
  const lastStepRef = useRef(0);
  const stepMsRef = useRef(BASE_STEP_MS);
  const rafRef = useRef(null);
  const pausedRef = useRef(false);
  const [, forceRender] = useState(0);

  const [gameOver, setGameOver] = useState(false);
  const [mode, setMode] = useState("wall"); // 'wall' | 'pass'
  const [score, setScore] = useState(0);

  function randomFood(snake) {
    let food;
    do {
      food = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (snake.some(s => s.x === food.x && s.y === food.y));
    return food;
  }

  // Keyboard controls (Arrows + WASD + Space to pause)
  useEffect(() => {
    function onKey(e) {
      if (e.code === "Space") {
        e.preventDefault();
        pausedRef.current = !pausedRef.current;
        forceRender(v => v + 1); // update UI
        return;
      }

      const d = directionRef.current;
      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          if (d.y === 0) directionRef.current = { x: 0, y: -1 };
          break;
        case "ArrowDown":
        case "s":
        case "S":
          if (d.y === 0) directionRef.current = { x: 0, y: 1 };
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          if (d.x === 0) directionRef.current = { x: -1, y: 0 };
          break;
        case "ArrowRight":
        case "d":
        case "D":
          if (d.x === 0) directionRef.current = { x: 1, y: 0 };
          break;
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Game loop (RAF)
  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");

    function step(time) {
      if (!lastStepRef.current) lastStepRef.current = time;
      const delta = time - lastStepRef.current;

      if (delta >= stepMsRef.current && !gameOver && !pausedRef.current) {
        lastStepRef.current = time;
        updateGame();
      }

      draw(ctx);
      rafRef.current = requestAnimationFrame(step);
    }

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [gameOver, mode]);

  function updateGame() {
    const snake = snakeRef.current;
    const d = directionRef.current;
    const head = snake[0];

    let newX = head.x + d.x;
    let newY = head.y + d.y;

    if (mode === "pass") {
      newX = (newX + GRID_SIZE) % GRID_SIZE;
      newY = (newY + GRID_SIZE) % GRID_SIZE;
    } else {
      if (newX < 0 || newY < 0 || newX >= GRID_SIZE || newY >= GRID_SIZE) {
        setGameOver(true);
        return;
      }
    }

    const newHead = { x: newX, y: newY };

    if (snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
      setGameOver(true);
      return;
    }

    snake.unshift(newHead);

    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      foodRef.current = randomFood(snake);
      setScore(s => s + 10);
      stepMsRef.current = Math.max(
        MIN_STEP_MS,
        stepMsRef.current - SPEED_INCREMENT
      );
    } else {
      snake.pop();
    }
  }

  function draw(ctx) {
    ctx.clearRect(0, 0, GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE);

    // Background
    ctx.fillStyle = "#0b1f14";
    ctx.fillRect(0, 0, GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE);

    // Canvas wall border
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE);

    // Grid lines
    ctx.strokeStyle = "#14532d";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, GRID_SIZE * CELL_SIZE);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(GRID_SIZE * CELL_SIZE, i * CELL_SIZE);
      ctx.stroke();
    }

    // Food (round)
    const cx = foodRef.current.x * CELL_SIZE + CELL_SIZE / 2;
    const cy = foodRef.current.y * CELL_SIZE + CELL_SIZE / 2;
    const r = CELL_SIZE / 2 - 2;

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Snake
    ctx.fillStyle = "#22c55e";
    snakeRef.current.forEach(seg => {
      ctx.fillRect(
        seg.x * CELL_SIZE,
        seg.y * CELL_SIZE,
        CELL_SIZE,
        CELL_SIZE
      );
    });
  }

  function resetGame() {
    pausedRef.current = false;
    snakeRef.current = [...INITIAL_SNAKE];
    foodRef.current = randomFood(snakeRef.current);
    directionRef.current = INITIAL_DIRECTION;
    lastStepRef.current = 0;
    stepMsRef.current = BASE_STEP_MS;
    setScore(0);
    setGameOver(false);
  }

  return (
    <div className="flex flex-col items-center gap-4 p-6">
      <h1 className="text-3xl font-extrabold text-green-500">🐍 Snake Game</h1>

      <p className="text-2xl font-bold text-yellow-400">Score: {score}</p>

      <div className="flex gap-2">
        <button
          onClick={() => setMode("wall")}
          className={`px-3 py-1 rounded ${mode === "wall" ? "bg-green-500 text-white" : "bg-neutral-200"}`}
        >
          Wall Mode
        </button>
        <button
          onClick={() => setMode("pass")}
          className={`px-3 py-1 rounded ${mode === "pass" ? "bg-green-500 text-white" : "bg-neutral-200"}`}
        >
          Pass-through Mode
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={GRID_SIZE * CELL_SIZE}
        height={GRID_SIZE * CELL_SIZE}
        className="rounded-2xl shadow-lg"
      />

      {pausedRef.current && !gameOver && (
        <p className="text-green-400 font-semibold">Paused (Space)</p>
      )}

      {gameOver && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-red-600 font-semibold">Game Over</p>
          <button
            onClick={resetGame}
            className="px-4 py-2 rounded-xl bg-green-500 text-white"
          >
            Restart
          </button>
        </div>
      )}

      <p className="text-sm text-neutral-500">
        Mode: {mode === "wall" ? "Wall collision" : "Pass-through edges"}
      </p>
    </div>
  );
}
