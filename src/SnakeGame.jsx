import React, { useState, useEffect, useCallback, useRef } from 'react';

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SNAKE = [[10, 10]];
const INITIAL_DIRECTION = { x: 1, y: 0 };
const INITIAL_FOOD = { pos: [15, 15], type: 'normal' };
const BASE_SPEED = 150;
const SPEED_INCREMENT = 5;

const FOOD_TYPES = {
  normal: { color: '#ef4444', glow: '#dc2626', points: 10, effect: 'speed' },
  bonus: { color: '#fbbf24', glow: '#f59e0b', points: 30, effect: 'none' },
  slow: { color: '#3b82f6', glow: '#2563eb', points: 5, effect: 'slow' },
  speedup: { color: '#10b981', glow: '#059669', points: 10, effect: 'speedup' }
};

export default function SnakeGame() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState(INITIAL_FOOD);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [wallMode, setWallMode] = useState(true);
  const [gameSpeed, setGameSpeed] = useState(BASE_SPEED);
  const [particles, setParticles] = useState([]);
  
  const directionRef = useRef(direction);
  const gameOverRef = useRef(false);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    gameOverRef.current = gameOver;
  }, [gameOver]);

  const generateFood = useCallback(() => {
    let newPos;
    do {
      newPos = [
        Math.floor(Math.random() * GRID_SIZE),
        Math.floor(Math.random() * GRID_SIZE)
      ];
    } while (snake.some(segment => segment[0] === newPos[0] && segment[1] === newPos[1]));
    
    const types = ['normal', 'normal', 'normal', 'bonus', 'slow', 'speedup'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    return { pos: newPos, type };
  }, [snake]);

  const createParticles = (x, y, color) => {
    const newParticles = [];
    for (let i = 0; i < 8; i++) {
      newParticles.push({
        id: Date.now() + i,
        x: x * CELL_SIZE + CELL_SIZE / 2,
        y: y * CELL_SIZE + CELL_SIZE / 2,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        color,
        life: 1
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setParticles(prev => 
        prev
          .map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            life: p.life - 0.05
          }))
          .filter(p => p.life > 0)
      );
    }, 30);
    return () => clearInterval(interval);
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setFood(INITIAL_FOOD);
    setGameOver(false);
    gameOverRef.current = false;
    setScore(0);
    setIsPaused(false);
    setGameSpeed(BASE_SPEED);
    setParticles([]);
  };

  const moveSnake = useCallback(() => {
    if (gameOverRef.current || isPaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const dir = directionRef.current;
      let newHead = [head[0] + dir.x, head[1] + dir.y];

      if (wallMode) {
        if (
          newHead[0] < 0 ||
          newHead[0] > GRID_SIZE - 1 ||
          newHead[1] < 0 ||
          newHead[1] > GRID_SIZE - 1
        ) {
          setGameOver(true);
          gameOverRef.current = true;
          return prevSnake;
        }
      } else {
        if (newHead[0] < 0) newHead[0] = GRID_SIZE - 1;
        if (newHead[0] >= GRID_SIZE) newHead[0] = 0;
        if (newHead[1] < 0) newHead[1] = GRID_SIZE - 1;
        if (newHead[1] >= GRID_SIZE) newHead[1] = 0;
      }

      if (prevSnake.some(segment => segment[0] === newHead[0] && segment[1] === newHead[1])) {
        setGameOver(true);
        gameOverRef.current = true;
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      if (newHead[0] === food.pos[0] && newHead[1] === food.pos[1]) {
        const foodConfig = FOOD_TYPES[food.type];
        createParticles(newHead[0], newHead[1], foodConfig.color);
        
        setScore(s => s + foodConfig.points);
        
        if (foodConfig.effect === 'speed') {
          setGameSpeed(s => Math.max(50, s - SPEED_INCREMENT));
        } else if (foodConfig.effect === 'speedup') {
          setGameSpeed(s => Math.max(50, s - 20));
        } else if (foodConfig.effect === 'slow') {
          setGameSpeed(s => Math.min(200, s + 30));
        }
        
        setFood(generateFood());
        return newSnake;
      }

      newSnake.pop();
      return newSnake;
    });
  }, [food, isPaused, wallMode, generateFood]);

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === ' ') {
        e.preventDefault();
        if (gameOver) {
          resetGame();
        } else {
          setIsPaused(p => !p);
        }
        return;
      }

      if (gameOver) return;

      const key = e.key.toLowerCase();
      const currentDir = directionRef.current;
      
      if (key === 'arrowup' || key === 'w') {
        if (currentDir.y === 0) setDirection({ x: 0, y: -1 });
      } else if (key === 'arrowdown' || key === 's') {
        if (currentDir.y === 0) setDirection({ x: 0, y: 1 });
      } else if (key === 'arrowleft' || key === 'a') {
        if (currentDir.x === 0) setDirection({ x: -1, y: 0 });
      } else if (key === 'arrowright' || key === 'd') {
        if (currentDir.x === 0) setDirection({ x: 1, y: 0 });
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver || isPaused) return;
    
    const interval = setInterval(moveSnake, gameSpeed);
    return () => clearInterval(interval);
  }, [moveSnake, gameOver, isPaused, gameSpeed]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-4">
      <style>{`
        @keyframes slow-pulse {
          0%, 100% { 
            transform: scale(1);
            filter: drop-shadow(0 0 8px currentColor);
          }
          50% { 
            transform: scale(1.15);
            filter: drop-shadow(0 0 15px currentColor);
          }
        }
        .food-glow {
          animation: slow-pulse 2s ease-in-out infinite;
        }
      `}</style>
      
      <div className="mb-4 text-center">
        <h1 className="text-4xl font-bold text-green-400 mb-2">Snake Game</h1>
        <p className="text-xl text-white mb-2">Score: {score} | Speed: {Math.round((BASE_SPEED - gameSpeed) / SPEED_INCREMENT)}</p>
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => {
              setWallMode(true);
              resetGame();
            }}
            className={`px-4 py-2 rounded ${wallMode ? 'bg-green-500 text-white' : 'bg-gray-600 text-gray-300'}`}
          >
            Wall Mode
          </button>
          <button
            onClick={() => {
              setWallMode(false);
              resetGame();
            }}
            className={`px-4 py-2 rounded ${!wallMode ? 'bg-green-500 text-white' : 'bg-gray-600 text-gray-300'}`}
          >
            Pass-Through Mode
          </button>
        </div>
      </div>

      <div 
        className="relative bg-gray-800 overflow-hidden"
        style={{ 
          width: GRID_SIZE * CELL_SIZE, 
          height: GRID_SIZE * CELL_SIZE,
          border: '4px solid rgb(34, 197, 94)',
          boxSizing: 'content-box',
          backgroundImage: `
            linear-gradient(rgba(75, 85, 99, 0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(75, 85, 99, 0.5) 1px, transparent 1px)
          `,
          backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`,
          backgroundPosition: '0 0'
        }}
      >
        {snake
          .filter(segment => {
            if (wallMode) {
              return segment[0] >= 0 && segment[0] < GRID_SIZE && 
                     segment[1] >= 0 && segment[1] < GRID_SIZE;
            }
            return true;
          })
          .map((segment, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: segment[0] * CELL_SIZE,
                top: segment[1] * CELL_SIZE,
                width: CELL_SIZE,
                height: CELL_SIZE,
                backgroundColor: i === 0 ? '#22c55e' : '#16a34a',
              }}
            />
          ))}
        
        <div
          className="food-glow"
          style={{
            position: 'absolute',
            left: food.pos[0] * CELL_SIZE,
            top: food.pos[1] * CELL_SIZE,
            width: CELL_SIZE,
            height: CELL_SIZE,
            backgroundColor: FOOD_TYPES[food.type].color,
            borderRadius: '50%',
            boxShadow: `0 0 15px ${FOOD_TYPES[food.type].glow}, 0 0 25px ${FOOD_TYPES[food.type].glow}`,
          }}
        />

        {particles.map(p => (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              width: 4,
              height: 4,
              backgroundColor: p.color,
              borderRadius: '50%',
              opacity: p.life,
              boxShadow: `0 0 5px ${p.color}`,
              pointerEvents: 'none',
            }}
          />
        ))}

        {gameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
            <div className="text-center">
              <p className="text-3xl font-bold text-red-500 mb-4">Game Over!</p>
              <p className="text-xl text-white mb-4">Final Score: {score}</p>
              <button
                onClick={resetGame}
                className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600"
              >
                Play Again
              </button>
            </div>
          </div>
        )}

        {isPaused && !gameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
            <p className="text-3xl font-bold text-yellow-400">PAUSED</p>
          </div>
        )}
      </div>

      <div className="mt-4 text-center text-gray-300">
        <p className="mb-2">Use Arrow Keys or WASD to move</p>
        <p className="mb-2">Press Space to pause/resume or restart</p>
        <div className="flex gap-4 justify-center mt-3 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{backgroundColor: '#ef4444'}}></div>
            <span>Normal (+10)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{backgroundColor: '#fbbf24'}}></div>
            <span>Bonus (+30)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{backgroundColor: '#3b82f6'}}></div>
            <span>Slow Down (+5)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{backgroundColor: '#10b981'}}></div>
            <span>Speed Boost (+10)</span>
          </div>
        </div>
        <p className="text-sm text-gray-400 mt-2">
          {wallMode ? '🧱 Wall Mode: Hit walls = Game Over' : '🚪 Pass-Through Mode: Go through walls'}
        </p>
      </div>
    </div>
  );
}