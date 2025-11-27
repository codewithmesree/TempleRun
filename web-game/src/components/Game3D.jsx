import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, Text, Float } from '@react-three/drei';
import * as THREE from 'three';
import { OBSTACLE_TYPES } from '../hooks/useGameLogic';

// Constants for 3D positioning
const LANE_WIDTH = 2;
const ROW_DEPTH = 2;

// --- Sub-components ---

const Ground = ({ trackLength }) => {
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, -trackLength * ROW_DEPTH / 2 + ROW_DEPTH * 2]}>
            <planeGeometry args={[LANE_WIDTH * 3 + 4, trackLength * ROW_DEPTH + 20]} />
            <meshStandardMaterial color="#0a1f0a" roughness={0.8} />
        </mesh>
    );
};

const Player3D = ({ lane, isJumping }) => {
    const targetX = (lane - 1) * LANE_WIDTH;
    const targetY = isJumping ? 2 : 0.5;

    // Simple interpolation could be added here, but for now direct mapping
    // We can use useFrame for smooth animation if we had previous state, 
    // but let's keep it reactive for simplicity first.

    return (
        <group position={[targetX, targetY, 0]}>
            <mesh castShadow>
                <capsuleGeometry args={[0.3, 1, 4, 8]} />
                <meshStandardMaterial color="#d4af37" emissive="#d4af37" emissiveIntensity={0.5} />
            </mesh>
            {/* Wizard Hat */}
            <mesh position={[0, 0.8, 0]}>
                <coneGeometry args={[0.4, 0.8, 32]} />
                <meshStandardMaterial color="#4a2e7a" />
            </mesh>
            <pointLight position={[0, 1, 0]} distance={5} intensity={2} color="#d4af37" />
        </group>
    );
};

const Obstacle3D = ({ type, row, lane, playerRow }) => {
    const x = (lane - 1) * LANE_WIDTH;
    // Calculate Z based on row relative to player
    // Player is at z=0 (which is row = playerRow)
    // Row 0 is far away (negative Z)
    // Actually, let's map row directly to Z and move the camera/player?
    // Or keep player at 0 and move obstacles?
    // The logic moves obstacles: row increases.
    // So row 0 is far, row 20 is near.
    // Let's say Player is at Z=0.
    // If row == playerRow, Z=0.
    // If row < playerRow, Z is negative (far).
    // If row > playerRow, Z is positive (passed).

    const z = (row - playerRow) * ROW_DEPTH;

    if (type === OBSTACLE_TYPES.ROCK) {
        // Spider / Rock
        return (
            <group position={[x, 0.5, z]}>
                <mesh castShadow>
                    <dodecahedronGeometry args={[0.5]} />
                    <meshStandardMaterial color="#222" roughness={0.9} />
                </mesh>
                {/* Spider Legs hint */}
                <mesh position={[0.4, -0.2, 0]} rotation={[0, 0, -0.5]}>
                    <boxGeometry args={[0.6, 0.1, 0.1]} />
                    <meshStandardMaterial color="#111" />
                </mesh>
                <mesh position={[-0.4, -0.2, 0]} rotation={[0, 0, 0.5]}>
                    <boxGeometry args={[0.6, 0.1, 0.1]} />
                    <meshStandardMaterial color="#111" />
                </mesh>
            </group>
        );
    } else if (type === OBSTACLE_TYPES.PIT) {
        // Dementor / Pit
        return (
            <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
                <group position={[x, 1.5, z]}>
                    <mesh>
                        <sphereGeometry args={[0.6, 16, 16]} />
                        <meshStandardMaterial color="#111" transparent opacity={0.8} />
                    </mesh>
                    <mesh position={[0, -0.8, 0]}>
                        <coneGeometry args={[0.4, 1.5, 16]} />
                        <meshStandardMaterial color="#000" transparent opacity={0.6} />
                    </mesh>
                </group>
            </Float>
        );
    }
    return null;
};

const Scene = ({ player, obstacles, TRACK_LENGTH, PLAYER_ROW }) => {
    return (
        <>
            {/* Background Color */}
            <color attach="background" args={['#05100e']} />

            <ambientLight intensity={0.8} color="#ffffff" />
            <spotLight position={[10, 20, 10]} angle={0.5} penumbra={1} intensity={2} castShadow />
            <pointLight position={[-10, 10, -10]} intensity={1} color="#4a2e7a" />

            <fog attach="fog" args={['#05100e', 5, 40]} />

            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

            <Ground trackLength={TRACK_LENGTH} />

            <Player3D lane={player.lane} isJumping={player.jumpRemaining > 0} />

            {obstacles.map((ob, i) => (
                <Obstacle3D
                    key={`${ob.row}-${ob.lane}-${i}`}
                    type={ob.type}
                    row={ob.row}
                    lane={ob.lane}
                    playerRow={PLAYER_ROW}
                />
            ))}

            {/* Decorative Trees on sides */}
            {Array.from({ length: 10 }).map((_, i) => (
                <group key={`tree-left-${i}`} position={[-4, 0, -i * 5]}>
                    <mesh position={[0, 2, 0]}>
                        <cylinderGeometry args={[0.5, 1, 4]} />
                        <meshStandardMaterial color="#1a0f0a" />
                    </mesh>
                    <mesh position={[0, 4, 0]}>
                        <coneGeometry args={[2, 4, 8]} />
                        <meshStandardMaterial color="#0d1a0d" />
                    </mesh>
                </group>
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
                <group key={`tree-right-${i}`} position={[4, 0, -i * 5]}>
                    <mesh position={[0, 2, 0]}>
                        <cylinderGeometry args={[0.5, 1, 4]} />
                        <meshStandardMaterial color="#1a0f0a" />
                    </mesh>
                    <mesh position={[0, 4, 0]}>
                        <coneGeometry args={[2, 4, 8]} />
                        <meshStandardMaterial color="#0d1a0d" />
                    </mesh>
                </group>
            ))}
        </>
    );
};

const Game3D = ({ player, obstacles, TRACK_LENGTH, PLAYER_ROW }) => {
    return (
        <div className="game-3d-container" style={{ width: '100%', height: '100%' }}>
            <Canvas shadows camera={{ position: [0, 5, 8], fov: 50 }}>
                <Scene
                    player={player}
                    obstacles={obstacles}
                    TRACK_LENGTH={TRACK_LENGTH}
                    PLAYER_ROW={PLAYER_ROW}
                />
                {/* <OrbitControls /> */}
            </Canvas>
        </div>
    );
};

export default Game3D;
