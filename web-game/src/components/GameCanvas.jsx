import React from 'react';
import { OBSTACLE_TYPES } from '../hooks/useGameLogic';

const GameCanvas = ({ grid, player, obstacles, TRACK_LENGTH, NUM_LANES, PLAYER_ROW }) => {
    // Helper to get obstacle at specific cell
    const getObstacleAt = (row, lane) => {
        return obstacles.find(ob => ob.row === row && ob.lane === lane);
    };

    return (
        <div className="game-perspective-container">
            <div className="game-grid">
                {Array.from({ length: TRACK_LENGTH }).map((_, rowIndex) => {
                    // Calculate distance for perspective effect (0 is far, TRACK_LENGTH-1 is near)
                    const isPlayerRow = rowIndex === PLAYER_ROW;

                    return (
                        <div key={rowIndex} className={`grid-row ${isPlayerRow ? 'player-row-guide' : ''}`}>
                            {Array.from({ length: NUM_LANES }).map((_, laneIndex) => {
                                const obstacle = getObstacleAt(rowIndex, laneIndex);
                                const isPlayerHere = isPlayerRow && player.lane === laneIndex;

                                return (
                                    <div key={`${rowIndex}-${laneIndex}`} className="grid-cell">
                                        {/* Track Floor */}
                                        <div className="track-floor"></div>

                                        {/* Obstacles */}
                                        {obstacle && (
                                            <div className={`obstacle ${obstacle.type.toLowerCase()}`}>
                                                {obstacle.type === OBSTACLE_TYPES.ROCK && '🕷️'}
                                                {obstacle.type === OBSTACLE_TYPES.PIT && '🌫️'}
                                            </div>
                                        )}

                                        {/* Player */}
                                        {isPlayerHere && (
                                            <div className={`player ${player.jumpRemaining > 0 ? 'jumping' : ''}`}>
                                                🧙‍♂️
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default GameCanvas;
