// Check if running in Electron
const isElectron = () => {
  return window && window.process && window.process.type;
};

export const createFolder = async (folderPath) => {
  if (isElectron()) {
    const { ipcRenderer } = window.require('electron');
    return await ipcRenderer.invoke('create-folder', folderPath);
  } else {
    // Web version - show message
    console.log('Would create folder:', folderPath);
    return { success: true, path: folderPath };
  }
};

export const saveFile = async (filePath, data) => {
  if (isElectron()) {
    const { ipcRenderer } = window.require('electron');
    return await ipcRenderer.invoke('save-file', filePath, data);
  } else {
    // Web version - download file
    const blob = new Blob([data]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filePath.split('/').pop();
    a.click();
    return { success: true };
  }
};

export const selectFolder = async () => {
  if (isElectron()) {
    const { ipcRenderer } = window.require('electron');
    return await ipcRenderer.invoke('select-folder');
  } else {
    return prompt('Enter folder path:');
  }
};

export const listFolders = async (basePath) => {
  if (isElectron()) {
    const { ipcRenderer } = window.require('electron');
    return await ipcRenderer.invoke('list-folders', basePath);
  } else {
    return { success: false, folders: [] };
  }
};

export const getScanners = async () => {
  if (isElectron()) {
    const { ipcRenderer } = window.require('electron');
    return await ipcRenderer.invoke('get-scanners');
  } else {
    // Web API scanner detection
    if ('mediaDevices' in navigator) {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const scanners = devices.filter(d => d.kind === 'videoinput');
      return { success: true, scanners };
    }
    return { success: false, scanners: [] };
  }
};

export const scanDocument = async (options) => {
  if (isElectron()) {
    const { ipcRenderer } = window.require('electron');
    return await ipcRenderer.invoke('scan-document', options);
  } else {
    // Web version - use camera
    return { success: false, error: 'Scanner not available in web version' };
  }
};