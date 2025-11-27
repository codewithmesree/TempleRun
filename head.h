#ifndef HEAD_H
#define HEAD_H

#include <vector>
#include <deque>
#include <string>
#include <random>
#include <chrono>
#include <algorithm>
#include <iostream>
#include <ctime>

// Game config
constexpr int NUM_LANES = 3;
constexpr int TRACK_LENGTH = 20;     // how many rows are shown (distance)
constexpr int PLAYER_ROW = TRACK_LENGTH - 2; // player's row index
constexpr int INITIAL_SPAWN_INTERVAL_MS = 900;
constexpr int MIN_SPAWN_INTERVAL_MS = 300;
constexpr int SPEEDUP_EVERY_MS = 10000; // every 10s speed up
constexpr int JUMP_HEIGHT = 2; // how many rows the jump covers

// Function declarations
bool kbhit_wrap();
int getch_wrap();
void sleep_ms(int ms);
void reset_terminal_mode();
void set_conio_terminal_mode();

// Simple struct for coordinates
struct Pos {
    int row;
    int lane;
};

enum class ObstacleType {
    ROCK,
    PIT,
    NONE
};

// Classes
class Obstacle {
public:
    Pos pos;
    ObstacleType type;
    Obstacle(int row, int lane, ObstacleType t) : pos{row, lane}, type(t) {}
    char drawChar() const {
        switch(type) {
            case ObstacleType::ROCK: return 'O';
            case ObstacleType::PIT:  return '_';
            default: return '?';
        }
    }
};

class Player {
public:
    Pos pos;
    int score;
    bool alive;
    int jump_remaining; // frames remaining in jump (0 = on ground)
    Player() {
        pos.row = PLAYER_ROW;
        pos.lane = 1; // center lane by default (0/1/2)
        score = 0;
        alive = true;
        jump_remaining = 0;
    }

    void moveLeft() {
        if (pos.lane > 0) pos.lane--;
    }
    void moveRight() {
        if (pos.lane < NUM_LANES - 1) pos.lane++;
    }
    void jump() {
        if (jump_remaining == 0) jump_remaining = JUMP_HEIGHT;
    }
    bool isJumping() const { return jump_remaining > 0; }

    void updateJump() {
        if (jump_remaining > 0) --jump_remaining;
    }
};

class Track {
public:
    // using deque to represent rows from front (0) to back (TRACK_LENGTH-1)
    std::deque<std::vector<char>> grid; // char for each lane per row
    std::vector<Obstacle> obstacles;

    Track() {
        resetGrid();
    }

    void resetGrid() {
        grid.clear();
        for (int r = 0; r < TRACK_LENGTH; ++r) {
            std::vector<char> row(NUM_LANES, ' ');
            grid.push_back(row);
        }
        obstacles.clear();
    }

    void spawnObstacle(ObstacleType type) {
        int lane = rand() % NUM_LANES;
        obstacles.emplace_back(0, lane, type); // spawn at row 0 (far away)
    }

    void advanceObstacles() {
        for (auto &ob : obstacles) {
            ob.pos.row += 1;
        }
        // remove obstacles that passed beyond track
        obstacles.erase(std::remove_if(obstacles.begin(), obstacles.end(),
            [](const Obstacle &o){ return o.pos.row >= TRACK_LENGTH; }), obstacles.end());
    }

    void renderToGrid() {
        // clear grid
        for (int r = 0; r < TRACK_LENGTH; ++r)
            for (int l = 0; l < NUM_LANES; ++l)
                grid[r][l] = ' ';

        // put obstacles
        for (auto &o : obstacles) {
            if (o.pos.row >= 0 && o.pos.row < TRACK_LENGTH && o.pos.lane >= 0 && o.pos.lane < NUM_LANES) {
                grid[o.pos.row][o.pos.lane] = o.drawChar();
            }
        }
    }

    // return pointer to obstacle at pos or nullptr
    Obstacle* obstacleAt(int row, int lane) {
        for (auto &o : obstacles) {
            if (o.pos.row == row && o.pos.lane == lane) return &o;
        }
        return nullptr;
    }
};

class Game {
private:
    Player player;
    Track track;
    std::mt19937 rng;
    std::chrono::steady_clock::time_point lastSpawn;
    std::chrono::steady_clock::time_point startTime;
    std::chrono::steady_clock::time_point lastSpeedup;
    int spawnIntervalMs;
    bool running;

public:
    Game() : rng((unsigned)std::time(nullptr)) {
        spawnIntervalMs = INITIAL_SPAWN_INTERVAL_MS;
        lastSpawn = std::chrono::steady_clock::now();
        startTime = lastSpawn;
        lastSpeedup = lastSpawn;
        running = true;
    }

    void reset() {
        player = Player();
        track.resetGrid();
        spawnIntervalMs = INITIAL_SPAWN_INTERVAL_MS;
        lastSpawn = std::chrono::steady_clock::now();
        startTime = lastSpawn;
        lastSpeedup = lastSpawn;
        running = true;
    }

    void processInput(char c) {
        if (c == 'a' || c == 'A') player.moveLeft();
        else if (c == 'd' || c == 'D') player.moveRight();
        else if (c == 'w' || c == 'W' || c == ' ') player.jump();
        else if (c == 'q' || c == 'Q') running = false;
    }

    bool isRunning() const { return running && player.alive; }

    void update() {
        // spawn obstacles at intervals (randomly choose type)
        auto now = std::chrono::steady_clock::now();
        auto sinceSpawn = std::chrono::duration_cast<std::chrono::milliseconds>(now - lastSpawn).count();
        if (sinceSpawn >= spawnIntervalMs) {
            // decide type (weighted): mostly rocks, sometimes pits
            int r = rng() % 100;
            if (r < 75) track.spawnObstacle(ObstacleType::ROCK);
            else track.spawnObstacle(ObstacleType::PIT);
            lastSpawn = now;
        }

        // speed up every SPEEDUP_EVERY_MS
        auto sinceStart = std::chrono::duration_cast<std::chrono::milliseconds>(now - lastSpeedup).count();
        if (sinceStart >= SPEEDUP_EVERY_MS) {
            spawnIntervalMs = std::max(MIN_SPAWN_INTERVAL_MS, spawnIntervalMs - 100);
            lastSpeedup = now;
        }

        // advance obstacles
        track.advanceObstacles();

        // player jump update
        player.updateJump();

        // render grid and check collisions
        track.renderToGrid();

        // collision check: obstacle at player row/lane
        Obstacle* ob = track.obstacleAt(player.pos.row, player.pos.lane);
        if (ob) {
            if (ob->type == ObstacleType::ROCK) {
                if (!player.isJumping()) {
                    // hit rock -> death
                    player.alive = false;
                } else {
                    // jumped over rock -> safe, award points
                    player.score += 10;
                    // remove this obstacle
                    // find by pointer and remove
                    auto &vec = track.obstacles;
                    vec.erase(std::remove_if(vec.begin(), vec.end(),
                        [&](const Obstacle &o){
                            return (&o == ob) || (o.pos.row==ob->pos.row && o.pos.lane==ob->pos.lane);
                        }), vec.end());
                }
            } else if (ob->type == ObstacleType::PIT) {
                // to avoid pit, player must be NOT on the ground? simulate need to jump
                if (!player.isJumping()) {
                    player.alive = false;
                } else {
                    player.score += 15;
                    auto &vec = track.obstacles;
                    vec.erase(std::remove_if(vec.begin(), vec.end(),
                        [&](const Obstacle &o){
                            return (&o == ob) || (o.pos.row==ob->pos.row && o.pos.lane==ob->pos.lane);
                        }), vec.end());
                }
            }
        } else {
            // safe step forward for score
            player.score += 1;
        }
    }

    void render() {
        // clear screen (cross-platform)
    #ifdef _WIN32
        system("cls");
    #else
        system("clear");
    #endif

        // header
        std::cout << "=== Temple Run (Console) ===    Score: " << player.score << "\n";
        std::cout << "Controls: A-left D-right W-jump  Q-quit\n\n";

        // render rows 0..TRACK_LENGTH-1 (0 at top, player at PLAYER_ROW)
        for (int r = 0; r < TRACK_LENGTH; ++r) {
            // row label near player to indicate distance
            int dist = TRACK_LENGTH - r - 1;
            std::cout << (dist < 10 ? " " : "") << dist << " | ";
            for (int l = 0; l < NUM_LANES; ++l) {
                char ch = track.grid[r][l];
                if (r == player.pos.row && l == player.pos.lane) {
                    // show player differently if jumping
                    if (player.isJumping()) std::cout << '^';
                    else std::cout << 'P';
                } else {
                    std::cout << ch;
                }
                if (l != NUM_LANES-1) std::cout << ' ';
            }
            std::cout << "\n";
        }

        if (!player.alive) {
            std::cout << "\n*** YOU DIED! Final Score: " << player.score << " ***\n";
            std::cout << "Press R to restart or Q to quit.\n";
        }
    }

    void waitForRestartOrQuit() {
        while (true) {
            if (kbhit_wrap()) {
                int c = getch_wrap();
                if (c == 'r' || c == 'R') {
                    reset();
                    return;
                } else if (c == 'q' || c == 'Q') {
                    running = false;
                    return;
                }
            }
            sleep_ms(50);
        }
    }
};

#endif // HEAD_H
