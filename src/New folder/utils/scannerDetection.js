// File: src/utils/scannerDetection.js
// This file handles REAL scanner detection for Windows

export const detectRealScanners = async () => {
  try {
    // Method 1: Try Web USB API (works in Chrome/Edge)
    if ('usb' in navigator) {
      const devices = await navigator.usb.getDevices();
      const scanners = devices.filter(device => {
        // HP Scanner vendor IDs: 0x03f0
        // Canon vendor IDs: 0x04a9
        // Epson vendor IDs: 0x04b8
        const scannerVendors = [0x03f0, 0x04a9, 0x04b8, 0x04e8];
        return scannerVendors.includes(device.vendorId);
      });
      
      return scanners.map(device => ({
        deviceId: device.serialNumber || `device_${device.productId}`,
        label: device.productName || `Scanner ${device.productId}`,
        vendorId: device.vendorId,
        productId: device.productId
      }));
    }
    
    // Method 2: Try Media Devices API
    if ('mediaDevices' in navigator) {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      
      return videoDevices.map(device => ({
        deviceId: device.deviceId,
        label: device.label || `Scanner ${device.deviceId.slice(0, 8)}`,
        type: 'media'
      }));
    }
    
    return [];
  } catch (error) {
    console.error('Scanner detection error:', error);
    return [];
  }
};

// Request scanner permission
export const requestScannerPermission = async () => {
  try {
    if ('usb' in navigator) {
      // HP filters
      const hpFilter = { vendorId: 0x03f0 }; // HP
      const canonFilter = { vendorId: 0x04a9 }; // Canon
      const epsonFilter = { vendorId: 0x04b8 }; // Epson
      
      const device = await navigator.usb.requestDevice({
        filters: [hpFilter, canonFilter, epsonFilter]
      });
      
      return {
        deviceId: device.serialNumber || `device_${device.productId}`,
        label: device.productName || 'USB Scanner',
        vendorId: device.vendorId,
        productId: device.productId
      };
    }
    return null;
  } catch (error) {
    console.error('Permission error:', error);
    return null;
  }
};

// For Electron (Desktop App) - Windows WIA
export const detectWIAScanners = async () => {
  // This will be called from Electron main process
  if (window.electron) {
    return await window.electron.getWIAScanners();
  }
  return [];
};

// Unified scanner detection
export const getAllScanners = async () => {
  let scanners = [];
  
  // Try Electron WIA first (most reliable for Windows)
  if (window.electron) {
    const wiaScanners = await detectWIAScanners();
    scanners = [...scanners, ...wiaScanners];
  }
  
  // Try USB detection
  const usbScanners = await detectRealScanners();
  scanners = [...scanners, ...usbScanners];
  
  // Remove duplicates
  const uniqueScanners = scanners.filter((scanner, index, self) =>
    index === self.findIndex(s => s.deviceId === scanner.deviceId)
  );
  
  return uniqueScanners;
};