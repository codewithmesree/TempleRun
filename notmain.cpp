#include "head.h"
#include <thread>
#include <mutex>
#include <atomic>
#include <cstdlib>
#include <ctime>
#include <functional>
#include <fcntl.h>
#include <unistd.h>

#ifdef _WIN32
  #include <conio.h>
  #include <windows.h>
#else
  #include <termios.h>
#endif

// ---------------------------
// Cross-platform kbhit/getch
// ---------------------------
#ifdef _WIN32
bool kbhit_wrap() { return _kbhit(); }
int getch_wrap() { return _getch(); }
void sleep_ms(int ms) { Sleep(ms); }
void reset_terminal_mode() {}
void set_conio_terminal_mode() {}
#else
// POSIX implementation
static struct termios orig_termios;
void reset_terminal_mode() {
    tcsetattr(0, TCSANOW, &orig_termios);
}
void set_conio_terminal_mode() {
    struct termios new_termios;
    tcgetattr(0, &orig_termios);
    new_termios = orig_termios;
    new_termios.c_lflag &= ~(ICANON | ECHO); // disable buffering and echo
    tcsetattr(0, TCSANOW, &new_termios);
}
bool kbhit_wrap() {
    timeval tv = {0, 0};
    fd_set fds;
    FD_ZERO(&fds);
    FD_SET(0, &fds);
    return select(1, &fds, NULL, NULL, &tv) > 0;
}
int getch_wrap() {
    int r = getchar();
    return r;
}
void sleep_ms(int ms) { std::this_thread::sleep_for(std::chrono::milliseconds(ms)); }
#endif
