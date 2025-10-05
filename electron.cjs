const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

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
    const psScript = `
      $deviceManager = New-Object -ComObject WIA.DeviceManager
      $devices = $deviceManager.DeviceInfos
      $scanners = @()
      foreach ($device in $devices) {
        if ($device.Type -eq 1) {
          $scanners += @{
            DeviceID = $device.DeviceID
            Name = $device.Properties.Item("Name").Value
            Manufacturer = $device.Properties.Item("Manufacturer").Value
          }
        }
      }
      $scanners | ConvertTo-Json
    `;
    const { stdout } = await execPromise(`powershell -NoProfile -Command "${psScript}"`);
    const list = JSON.parse(stdout || '[]');
    return {
      success: true,
      scanners: list.map(s => ({ id: s.DeviceID, name: `${s.Manufacturer} ${s.Name}`.trim() }))
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('scan-document', async (event, options) => {
  try {
    const { deviceId, resolution, colorMode } = options;
    const outputFile = path.join(app.getPath('temp'), `scan_${Date.now()}.png`);
    // Map color
    const colorValue = colorMode === 'color' ? 1 : (colorMode === 'grayscale' ? 2 : 4);
    const psScript = `
      $deviceManager = New-Object -ComObject WIA.DeviceManager
      $device = $deviceManager.DeviceInfos | Where-Object { $_.DeviceID -eq "${deviceId}" }
      if ($device) {
        $scanner = $device.Connect()
        $item = $scanner.Items.Item(1)
        # Resolution
        $item.Properties.Item(6147).Value = ${resolution}
        $item.Properties.Item(6148).Value = ${resolution}
        # Color mode (1=color, 2=grayscale, 4=bw)
        $item.Properties.Item(6146).Value = ${colorValue}
        $image = $item.Transfer("{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}")
        $image.SaveFile("${outputFile}")
        Write-Output "OK"
      } else {
        Write-Output "NOTFOUND"
      }
    `;
    const { stdout } = await execPromise(`powershell -NoProfile -Command "${psScript}"`);
    if ((stdout || '').includes('OK')) {
      return { success: true, filePath: outputFile };
    }
    return { success: false, error: 'Scanner not found' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});


