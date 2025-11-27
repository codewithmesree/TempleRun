#include "head.h"
#include <iostream>

int main() {
    // setup terminal for POSIX
  #ifndef _WIN32
    set_conio_terminal_mode();
    atexit(reset_terminal_mode);
  #endif

    srand((unsigned)time(nullptr));
    Game game;

    const int FRAME_MS = 120; // base frame duration; lower = smoother & harder

    while (game.isRunning()) {
        auto frameStart = std::chrono::steady_clock::now();

        // input (non-blocking)
        if (kbhit_wrap()) {
            int c = getch_wrap();
            game.processInput((char)c);
        }

        // update game state
        game.update();

        // render
        game.render();

        // if dead, wait for restart or quit
        if (!game.isRunning()) {
            game.waitForRestartOrQuit();
            if (!game.isRunning()) break;
        }

        // frame timing
        auto frameEnd = std::chrono::steady_clock::now();
        auto elapsed = std::chrono::duration_cast<std::chrono::milliseconds>(frameEnd - frameStart).count();
        int toSleep = FRAME_MS - (int)elapsed;
        if (toSleep > 0) sleep_ms(toSleep);
    }

    std::cout << "Thanks for playing! Final goodbye.\n";
    return 0;
}
