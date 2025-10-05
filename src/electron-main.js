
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
    icon: path.join(__dirname, 'icon.png'),
    title: 'نظام أرشفة المستندات - Document Archive System'
  });

  // Load the app: use Vite dev server when not packaged, otherwise load built files
  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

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

// ===== FILE SYSTEM OPERATIONS =====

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
    } else if (Buffer.isBuffer(data)) {
      fs.writeFileSync(filePath, data);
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
    properties: ['openDirectory'],
    title: 'Select Archive Folder'
  });
  return result.filePaths[0];
});

ipcMain.handle('list-folders', async (event, basePath) => {
  try {
    if (!fs.existsSync(basePath)) {
      fs.mkdirSync(basePath, { recursive: true });
    }
    
    const items = fs.readdirSync(basePath, { withFileTypes: true });
    const folders = items
      .filter(item => item.isDirectory())
      .map(item => ({
        name: item.name,
        path: path.join(basePath, item.name),
        created: fs.statSync(path.join(basePath, item.name)).birthtime
      }));
    
    return { success: true, folders };
  } catch (error) {
    return { success: false, error: error.message, folders: [] };
  }
});

// ===== SCANNER DETECTION (Windows WIA) =====

ipcMain.handle('get-scanners', async () => {
  try {
    // Use Windows WIA (Windows Image Acquisition) via PowerShell
    const psScript = `
      $deviceManager = New-Object -ComObject WIA.DeviceManager
      $devices = $deviceManager.DeviceInfos
      
      $scanners = @()
      foreach ($device in $devices) {
        if ($device.Type -eq 1) {  # Scanner type
          $scanners += @{
            DeviceID = $device.DeviceID
            Name = $device.Properties.Item("Name").Value
            Manufacturer = $device.Properties.Item("Manufacturer").Value
          }
        }
      }
      
      $scanners | ConvertTo-Json
    `;
    
    const { stdout } = await execPromise(`powershell -Command "${psScript}"`);
    const scanners = JSON.parse(stdout || '[]');
    
    return {
      success: true,
      scanners: scanners.map(s => ({
        deviceId: s.DeviceID,
        label: `${s.Manufacturer} ${s.Name}`.trim(),
        type: 'wia'
      }))
    };
  } catch (error) {
    console.error('WIA Scanner detection error:', error);
    return { success: false, scanners: [], error: error.message };
  }
});

ipcMain.handle('scan-document', async (event, options) => {
  try {
    const { deviceId, resolution, colorMode, outputPath } = options;
    
    // Use Windows WIA to scan
    const psScript = `
      $deviceManager = New-Object -ComObject WIA.DeviceManager
      $device = $deviceManager.DeviceInfos | Where-Object { $_.DeviceID -eq "${deviceId}" }
      
      if ($device) {
        $scanner = $device.Connect()
        $item = $scanner.Items.Item(1)
        
        # Set scan properties
        $item.Properties.Item("6146").Value = ${resolution} # Resolution
        $item.Properties.Item("6147").Value = ${resolution}
        
        # Color mode: 1=Color, 2=Grayscale, 4=BlackWhite
        $colorValue = ${colorMode === 'color' ? 1 : colorMode === 'grayscale' ? 2 : 4}
        $item.Properties.Item("6146").Value = $colorValue
        
        # Scan
        $image = $item.Transfer("{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}") # PNG format
        
        # Save
        $image.SaveFile("${outputPath}")
        
        Write-Output "Success"
      } else {
        Write-Output "Scanner not found"
      }
    `;
    
    const outputFile = path.join(app.getPath('temp'), `scan_${Date.now()}.png`);
    const script = psScript.replace('${outputPath}', outputFile);
    
    await execPromise(`powershell -Command "${script}"`);
    
    return {
      success: true,
      filePath: outputFile
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ===== GOOGLE DRIVE INTEGRATION =====

ipcMain.handle('upload-to-google-drive', async (event, options) => {
  const { accessToken, filePath, fileName, folderId } = options;
  
  try {
    const fileContent = fs.readFileSync(filePath);
    const boundary = '-------314159265358979323846';
    
    const metadata = {
      name: fileName,
      parents: folderId ? [folderId] : []
    };
    
    const multipartBody = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`),
      fileContent,
      Buffer.from(`\r\n--${boundary}--`)
    ]);
    
    const https = require('https');
    const options = {
      hostname: 'www.googleapis.com',
      path: '/upload/drive/v3/files?uploadType=multipart',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': multipartBody.length
      }
    };
    
    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200) {
            resolve({ success: true, data: JSON.parse(data) });
          } else {
            reject({ success: false, error: data });
          }
        });
      });
      
      req.on('error', reject);
      req.write(multipartBody);
      req.end();
    });
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ===== ONEDRIVE INTEGRATION =====

ipcMain.handle('upload-to-onedrive', async (event, options) => {
  const { accessToken, filePath, fileName, folderPath } = options;
  
  try {
    const fileContent = fs.readFileSync(filePath);
    const uploadPath = folderPath ? `${folderPath}/${fileName}` : fileName;
    
    const https = require('https');
    const options = {
      hostname: 'graph.microsoft.com',
      path: `/v1.0/me/drive/root:/${encodeURIComponent(uploadPath)}:/content`,
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/octet-stream',
        'Content-Length': fileContent.length
      }
    };
    
    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200 || res.statusCode === 201) {
            resolve({ success: true, data: JSON.parse(data) });
          } else {
            reject({ success: false, error: data });
          }
        });
      });
      
      req.on('error', reject);
      req.write(fileContent);
      req.end();
    });
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ===== GOOGLE SHEETS INTEGRATION =====

ipcMain.handle('read-google-sheet', async (event, options) => {
  const { accessToken, spreadsheetId, range } = options;
  
  try {
    const https = require('https');
    const path = `/v4/spreadsheets/${spreadsheetId}/values/${range}`;
    
    const options = {
      hostname: 'sheets.googleapis.com',
      path: path,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    };
    
    return new Promise((resolve, reject) => {
      https.get(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200) {
            resolve({ success: true, data: JSON.parse(data) });
          } else {
            reject({ success: false, error: data });
          }
        });
      }).on('error', reject);
    });
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('write-google-sheet', async (event, options) => {
  const { accessToken, spreadsheetId, range, values } = options;
  
  try {
    const https = require('https');
    const path = `/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=RAW`;
    
    const body = JSON.stringify({
      values: values
    });
    
    const options = {
      hostname: 'sheets.googleapis.com',
      path: path,
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Content-Length': body.length
      }
    };
    
    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200) {
            resolve({ success: true, data: JSON.parse(data) });
          } else {
            reject({ success: false, error: data });
          }
        });
      });
      
      req.on('error', reject);
      req.write(body);
      req.end();
    });
  } catch (error) {
    return { success: false, error: error.message };
  }
});