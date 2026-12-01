const { app, BrowserWindow, globalShortcut, screen } = require('electron');
const path = require('path');

let windows = [];
let allowQuit = false; // Blocks Alt+F4 unless triggered by secret shortcut

function createWindows() {
  const displays = screen.getAllDisplays();
  const primaryDisplay = screen.getPrimaryDisplay();

  displays.forEach((display) => {
    const isPrimary = display.id === primaryDisplay.id;

    const win = new BrowserWindow({
      x: display.bounds.x,
      y: display.bounds.y,
      width: display.bounds.width,
      height: display.bounds.height,
      kiosk: true,
      fullscreen: true,
      frame: false,
      closable: false, // Prevents standard OS close actions
      autoHideMenuBar: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      focusable: isPrimary,
      backgroundColor: '#000000',
      icon: path.join(__dirname, 'assets/icon.ico')
    });

    win.setAlwaysOnTop(true, 'screen-saver');
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    win.removeMenu();

    // Intercept Alt+F4 and block closing unless allowQuit is true
    win.on('close', (e) => {
      if (!allowQuit) {
        e.preventDefault();
      }
    });

    if (isPrimary) {
      win.loadFile('index.html');
    } else {
      win.loadURL('data:text/html,<body style="background:#000;margin:0;overflow:hidden;cursor:none;"></body>');
    }

    windows.push(win);
  });

  // Re-assert top layer & focus if Alt+Tab or Win key is pressed
  const keepAllOnTop = () => {
    windows.forEach((win, index) => {
      if (!win.isDestroyed()) {
        win.setAlwaysOnTop(true, 'screen-saver');
        win.moveTop();
        if (index === 0) win.focus();
      }
    });
  };

  const topInterval = setInterval(keepAllOnTop, 100);

  app.on('will-quit', () => {
    clearInterval(topInterval);
    globalShortcut.unregisterAll();
  });
}

app.whenReady().then(() => {
  createWindows();

  // Secret exit shortcut: Ctrl + Shift + Q
  globalShortcut.register('CommandOrControl+Shift+Q', () => {
    allowQuit = true;
    windows.forEach((win) => {
      if (!win.isDestroyed()) {
        win.setClosable(true);
        win.close();
      }
    });
    app.quit();
  });
});

app.on('window-all-closed', () => {
  if (allowQuit) {
    app.quit();
  }
});