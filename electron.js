const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    icon: path.join(__dirname, 'icon.png')
  });

  // Use Vite dev server in development; load built index in production
  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
  mainWindow.webContents.openDevTools(); // Remove in production

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// File System Operations
ipcMain.handle('create-folder', async (event, folderPath) => {
  try {
    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }
    return { success: true, path: folderPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('save-file', async (event, filePath, data) => {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Handle base64 data
    if (typeof data === 'string' && data.startsWith('data:')) {
      const base64Data = data.split(',')[1];
      fs.writeFileSync(filePath, base64Data, 'base64');
    } else {
      fs.writeFileSync(filePath, data);
    }
    
    return { success: true, path: filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  return result.filePaths[0];
});

ipcMain.handle('list-folders', async (event, basePath) => {
  try {
    if (!fs.existsSync(basePath)) {
      return { success: false, folders: [] };
    }
    
    const items = fs.readdirSync(basePath, { withFileTypes: true });
    const folders = items
      .filter(item => item.isDirectory())
      .map(item => ({
        name: item.name,
        path: path.join(basePath, item.name)
      }));
    
    return { success: true, folders };
  } catch (error) {
    return { success: false, error: error.message, folders: [] };
  }
});

// Scanner Integration (Windows WIA - Windows Image Acquisition)
ipcMain.handle('get-scanners', async () => {
  try {
    // For Windows: Use WIA (Windows Image Acquisition)
    // This requires additional native module or external library
    
    // Mock response for now - in production use node-scanner or similar
    return {
      success: true,
      scanners: [
        { id: 'scanner1', name: 'HP ScanJet Pro 2500' },
        { id: 'scanner2', name: 'Canon LiDE 400' },
        { id: 'scanner3', name: 'Epson Perfection V39' }
      ]
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('scan-document', async (event, options) => {
  try {
    // Scanner options: deviceId, resolution, colorMode
    // This would integrate with actual scanner drivers
    
    // For production, use libraries like:
    // - node-scanner (npm install node-scanner)
    // - scanservjs
    // - Or call command-line scanner tools
    
    console.log('Scanning with options:', options);
    
    // Mock scanned file path
    return {
      success: true,
      filePath: path.join(app.getPath('temp'), `scan_${Date.now()}.pdf`)
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});