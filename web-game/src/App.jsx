import React, { useEffect } from 'react';
import { useGameLogic } from './hooks/useGameLogic';
import GameCanvas from './components/GameCanvas';
import './App.css';

function App() {
  const {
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
  } = useGameLogic();

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isRunning) return;
      switch (e.key) {
        case 'a':
        case 'A':
        case 'ArrowLeft':
          moveLeft();
          break;
        case 'd':
        case 'D':
        case 'ArrowRight':
          moveRight();
          break;
        case 'w':
        case 'W':
        case 'ArrowUp':
          case ' ':
          jump();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRunning, moveLeft, moveRight, jump]);

  return (
    <div className="app-container">
      <header className="game-header">
        <h1>FORBIDDEN <span className="neon-text">FOREST</span></h1>
        <div className="stats">
          <div className="score-box">
            <span className="label">HOUSE POINTS</span>
            <span className="value">{player.score}</span>
          </div>
          <div className="score-box">
            <span className="label">BEST RUN</span>
            <span className="value">{highScore}</span>
          </div>
        </div>
      </header>

      <main className="game-area">
        <GameCanvas
          grid={grid}
          player={player}
          obstacles={obstacles}
          TRACK_LENGTH={TRACK_LENGTH}
          NUM_LANES={NUM_LANES}
          PLAYER_ROW={PLAYER_ROW}
        />

        {!isRunning && (
          <div className="overlay">
            <div className="modal">
              <h2>{player.score > 0 ? 'MISCHIEF MANAGED' : 'LUMOS!'}</h2>
              <p>{player.score > 0 ? `Points Earned: ${player.score}` : 'Escape the spiders and Dementors!'}</p>
              <button className="start-btn" onClick={startGame}>
                {player.score > 0 ? 'AGAIN' : 'ENTER FOREST'}
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="controls-hint">
        <div className="key-hint"><span>A</span> / <span>←</span> Left</div>
        <div className="key-hint"><span>W</span> / <span>SPACE</span> Jump</div>
        <div className="key-hint"><span>D</span> / <span>→</span> Right</div>
      </footer>

      {/* Mobile Controls */}
      <div className="mobile-controls">
        <button onPointerDown={moveLeft}>←</button>
        <button onPointerDown={jump} className="jump-btn">JUMP</button>
        <button onPointerDown={moveRight}>→</button>
      </div>
    </div>
  );
}

export default App;
