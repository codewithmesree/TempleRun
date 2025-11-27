import { useState, useEffect, useRef, useCallback } from 'react';

// Game Constants
const NUM_LANES = 3;
const TRACK_LENGTH = 20;
const PLAYER_ROW = TRACK_LENGTH - 2;
const INITIAL_SPAWN_INTERVAL_MS = 900;
const MIN_SPAWN_INTERVAL_MS = 300;
const SPEEDUP_EVERY_MS = 10000;
const JUMP_HEIGHT = 2;
const FRAME_MS = 100; // ~10 FPS for retro feel, or lower for smoother

export const OBSTACLE_TYPES = {
  ROCK: 'ROCK',
  PIT: 'PIT',
  NONE: 'NONE',
};

export const useGameLogic = () => {
  // State
  const [grid, setGrid] = useState([]);
  const [player, setPlayer] = useState({
    lane: 1, // 0, 1, 2
    score: 0,
    alive: true,
    jumpRemaining: 0,
  });
  const [obstacles, setObstacles] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [highScore, setHighScore] = useState(0);

  // Refs for mutable state in game loop to avoid closure staleness
  const stateRef = useRef({
    player: { lane: 1, score: 0, alive: true, jumpRemaining: 0 },
    obstacles: [],
    lastSpawn: 0,
    lastSpeedup: 0,
    spawnIntervalMs: INITIAL_SPAWN_INTERVAL_MS,
    isRunning: false,
    startTime: 0,
  });

  // Initialize Grid
  useEffect(() => {
    const initialGrid = Array(TRACK_LENGTH).fill(null).map(() => Array(NUM_LANES).fill(null));
    setGrid(initialGrid);
  }, []);

  const startGame = useCallback(() => {
    stateRef.current = {
      player: { lane: 1, score: 0, alive: true, jumpRemaining: 0 },
      obstacles: [],
      lastSpawn: Date.now(),
      lastSpeedup: Date.now(),
      spawnIntervalMs: INITIAL_SPAWN_INTERVAL_MS,
      isRunning: true,
      startTime: Date.now(),
    };
    setPlayer(stateRef.current.player);
    setObstacles([]);
    setIsRunning(true);
  }, []);

  const moveLeft = useCallback(() => {
    if (!stateRef.current.isRunning) return;
    if (stateRef.current.player.lane > 0) {
      stateRef.current.player.lane--;
      setPlayer({ ...stateRef.current.player });
    }
  }, []);

  const moveRight = useCallback(() => {
    if (!stateRef.current.isRunning) return;
    if (stateRef.current.player.lane < NUM_LANES - 1) {
      stateRef.current.player.lane++;
      setPlayer({ ...stateRef.current.player });
    }
  }, []);

  const jump = useCallback(() => {
    if (!stateRef.current.isRunning) return;
    if (stateRef.current.player.jumpRemaining === 0) {
      stateRef.current.player.jumpRemaining = JUMP_HEIGHT;
      setPlayer({ ...stateRef.current.player });
    }
  }, []);

  // Game Loop
  useEffect(() => {
    let animationFrameId;
    let lastFrameTime = 0;

    const gameLoop = (timestamp) => {
      if (!stateRef.current.isRunning) return;

      if (timestamp - lastFrameTime < FRAME_MS) {
        animationFrameId = requestAnimationFrame(gameLoop);
        return;
      }
      lastFrameTime = timestamp;

      const now = Date.now();
      const state = stateRef.current;

      // 1. Spawn Obstacles
      if (now - state.lastSpawn >= state.spawnIntervalMs) {
        const lane = Math.floor(Math.random() * NUM_LANES);
        const type = Math.random() < 0.75 ? OBSTACLE_TYPES.ROCK : OBSTACLE_TYPES.PIT;
        state.obstacles.push({ row: 0, lane, type });
        state.lastSpawn = now;
      }

      // 2. Speed Up
      if (now - state.lastSpeedup >= SPEEDUP_EVERY_MS) {
        state.spawnIntervalMs = Math.max(MIN_SPAWN_INTERVAL_MS, state.spawnIntervalMs - 100);
        state.lastSpeedup = now;
      }

      // 3. Advance Obstacles
      state.obstacles.forEach(ob => ob.row++);
      // Remove obstacles off-screen
      state.obstacles = state.obstacles.filter(ob => ob.row < TRACK_LENGTH);

      // 4. Update Jump
      if (state.player.jumpRemaining > 0) {
        state.player.jumpRemaining--;
      }

      // 5. Collision Detection
      let hit = false;
      let scoreIncrement = 1; // Survival point

      // Check for collision with any obstacle at player's position
      // We need to handle the case where multiple obstacles might be at the same row/lane (rare but possible with logic)
      // Actually, obstacles are at specific rows. Player is at PLAYER_ROW.
      
      const playerObstacles = state.obstacles.filter(ob => ob.row === PLAYER_ROW && ob.lane === state.player.lane);

      if (playerObstacles.length > 0) {
        for (const ob of playerObstacles) {
          if (ob.type === OBSTACLE_TYPES.ROCK) {
            if (state.player.jumpRemaining === 0) {
              hit = true; // Hit rock on ground
            } else {
              scoreIncrement += 10; // Jumped over rock
              // Remove obstacle visually to indicate success? Or just pass through?
              // In original C++, we removed it. Let's remove it to avoid double counting if logic runs fast.
              ob.row = TRACK_LENGTH + 1; // Move off screen
            }
          } else if (ob.type === OBSTACLE_TYPES.PIT) {
            if (state.player.jumpRemaining === 0) {
              hit = true; // Fell in pit
            } else {
              scoreIncrement += 15; // Jumped over pit
              ob.row = TRACK_LENGTH + 1;
            }
          }
        }
      }

      if (hit) {
        state.isRunning = false;
        state.player.alive = false;
        setIsRunning(false);
        setPlayer({ ...state.player });
        setHighScore(prev => Math.max(prev, state.player.score));
      } else {
        state.player.score += scoreIncrement;
        setPlayer({ ...state.player });
        setObstacles([...state.obstacles]); // Trigger render
      }

      if (state.isRunning) {
        animationFrameId = requestAnimationFrame(gameLoop);
      }
    };

    if (isRunning) {
      animationFrameId = requestAnimationFrame(gameLoop);
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [isRunning]);

  return {
    grid,
    player,
    obstacles,
    isRunning,
    startGame,
    moveLeft,
    moveRight,
    jump,
    highScore,
    TRACK_LENGTH,
    NUM_LANES,
    PLAYER_ROW
  };
};
