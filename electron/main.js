import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import isDev from 'electron-is-dev';
import url from 'url';

// ES6 equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import the NFC handler
let ElectronNFCHandler;
try {
  const nfcModule = await import('./nfc-handler.js');
  ElectronNFCHandler = nfcModule.default;
} catch (error) {
  console.error('NFC Handler not found, will load without NFC functionality');
}

let mainWindow;
let nfcHandler;

const createWindow = () => {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.cjs')
    }
  });

  // Load the app
 mainWindow.loadURL(
  isDev
    ? 'http://localhost:3000'
    : url.format({
        pathname: path.join(__dirname, '../build/index.html'),
        protocol: 'file:',
        slashes: true
      })
);
  // Open DevTools in development
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
};

// This method will be called when Electron has finished initialization
app.whenReady().then(async () => {
  createWindow();
  
  // Initialize NFC handler if available
  if (ElectronNFCHandler) {
    try {
      nfcHandler = new ElectronNFCHandler();
      console.log('✅ NFC Handler initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize NFC Handler:', error.message);
      console.log('💡 Make sure nfc-pcsc is installed: npm install nfc-pcsc');
    }
  } else {
    console.log('📝 Running without NFC functionality');
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (nfcHandler) {
      nfcHandler.shutdown();
    }
    app.quit();
  }
});

app.on('before-quit', () => {
  if (nfcHandler) {
    nfcHandler.shutdown();
  }
});

// Handle app activation (macOS)
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // Someone tried to run a second instance, focus our window instead
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}