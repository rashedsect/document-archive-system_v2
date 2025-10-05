import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, FolderOpen, Settings, Plus, Save, Cloud, Search, FileText, CheckCircle, X, Scan, Check, AlertCircle } from 'lucide-react';
import Tesseract from 'tesseract.js';


const translations = {
  en: {
    title: "Document Archive System",
    settings: "Settings",
    customers: "Customers",
    search: "Search customers...",
    noCustomers: "No customers found",
    newCustomer: "New Customer",
    editCustomer: "Edit Customer",
    uploadFiles: "Upload Files",
    takePhoto: "Take Photo",
    scanDocument: "Scan Document",
    processing: "Processing...",
    extractingName: "Extracting customer name from document...",
    nameExtracted: "Name Extracted Successfully",
    extractedName: "Extracted Name",
    folder: "Folder",
    customerName: "Customer Name",
    entryDate: "Entry Date",
    transactionNumber: "Transaction Number",
    transactionDate: "Transaction Date",
    hasClaim: "Has Claim?",
    claimNumber: "Claim Number",
    caseUpdates: "Case Updates",
    caseCollection: "Case Collection",
    uploadedDocs: "Uploaded Documents",
    saveCustomer: "Save Customer",
    uploadToStart: "Upload documents to get started",
    selectExisting: "Or select an existing customer from the list",
    basePath: "Base Storage Path",
    autoExtract: "Auto-extract customer name using AI",
    cloudSync: "Cloud Sync",
    language: "Language",
    syncSuccess: "Documents uploaded successfully!",
    saveSuccess: "Customer record saved successfully!",
    confirmName: "Confirm Customer Name",
    isNewCustomer: "Is this a new customer?",
    selectFolder: "Select Existing Folder",
    createNew: "Create New Folder",
    folderPath: "Folder will be created at",
    approve: "Approve & Continue",
    scannerSettings: "Scanner Settings",
    selectScanner: "Select Scanner",
    scanResolution: "Scan Resolution",
    colorMode: "Color Mode",
    color: "Color",
    grayscale: "Grayscale",
    blackWhite: "Black & White",
    required: "Required",
    googleDrive: "Google Drive",
    oneDrive: "OneDrive",
    connectCloud: "Connect to Cloud",
    cloudConnected: "Connected",
    cloudDisconnected: "Not Connected",
    startScanning: "Start Scanning",
    phone1: "Mobile 1",
    phone2: "Mobile 2",
    totalGoods: "Total Goods Value",
    firstPaymentDate: "First Payment Date",
    installmentValue: "Installment Value",
    installmentsCount: "Number of Installments"
  },
  ar: {
    title: "نظام أرشفة المستندات",
    settings: "الإعدادات",
    customers: "العملاء",
    search: "البحث عن العملاء...",
    noCustomers: "لا يوجد عملاء",
    newCustomer: "عميل جديد",
    editCustomer: "تعديل العميل",
    uploadFiles: "رفع الملفات",
    takePhoto: "التقاط صورة",
    scanDocument: "مسح المستند",
    processing: "جاري المعالجة...",
    extractingName: "جاري استخراج اسم العميل من المستند...",
    nameExtracted: "تم استخراج الاسم بنجاح",
    extractedName: "الاسم المستخرج",
    folder: "المجلد",
    customerName: "اسم العميل",
    entryDate: "تاريخ الإدخال",
    transactionNumber: "رقم المعاملة",
    transactionDate: "تاريخ المعاملة",
    hasClaim: "يوجد مطالبة؟",
    claimNumber: "رقم المطالبة",
    caseUpdates: "تطورات القضية",
    caseCollection: "تحصيل القضية",
    uploadedDocs: "المستندات المرفوعة",
    saveCustomer: "حفظ العميل",
    uploadToStart: "قم برفع المستندات للبدء",
    selectExisting: "أو اختر عميل موجود من القائمة",
    basePath: "مسار التخزين الأساسي",
    autoExtract: "استخراج تلقائي لاسم العميل باستخدام الذكاء الاصطناعي",
    cloudSync: "المزامنة السحابية",
    language: "اللغة",
    syncSuccess: "تم رفع المستندات بنجاح!",
    saveSuccess: "تم حفظ سجل العميل بنجاح!",
    confirmName: "تأكيد اسم العميل",
    isNewCustomer: "هل هذا عميل جديد؟",
    selectFolder: "اختيار مجلد موجود",
    createNew: "إنشاء مجلد جديد",
    folderPath: "سيتم إنشاء المجلد في",
    approve: "موافقة والمتابعة",
    scannerSettings: "إعدادات الماسح الضوئي",
    selectScanner: "اختر الماسح الضوئي",
    scanResolution: "دقة المسح",
    colorMode: "وضع الألوان",
    color: "ملون",
    grayscale: "رمادي",
    blackWhite: "أبيض وأسود",
    required: "مطلوب",
    googleDrive: "جوجل درايف",
    oneDrive: "ون درايف",
    connectCloud: "الاتصال بالسحابة",
    cloudConnected: "متصل",
    cloudDisconnected: "غير متصل",
    startScanning: "بدء المسح",
    phone1: "الموبايل 1",
    phone2: "الموبايل 2",
    totalGoods: "مجموع قيمة البضاعة المباعة",
    firstPaymentDate: "تاريخ اول سداد",
    installmentValue: "قيمة الدفعة",
    installmentsCount: "عدد الدفعات"
  }
};

export default function DocumentArchiveSystem() {
  const [lang, setLang] = useState('ar');
  const t = translations[lang];

  // Electron IPC (available only in Electron window)
  let ipcRenderer = null;
  let nodeFs = null;
  try {
    // window.require is available because nodeIntegration is enabled in Electron
    if (typeof window !== 'undefined' && window.require) {
      const electron = window.require('electron');
      ipcRenderer = electron?.ipcRenderer || null;
      nodeFs = window.require('fs');
    }
  } catch (_) {}
  
  const [settings, setSettings] = useState({
    basePath: 'C:/DocumentArchive',
    autoExtractName: true,
    cloudSync: { 
      google: false, 
      oneDrive: false,
      googleToken: null,
      oneDriveToken: null,
      googleClientId: '',
      oneDriveClientId: ''
    },
    scannerDevice: '',
    scanResolution: '300',
    colorMode: 'color'
  });
  
  const [customers, setCustomers] = useState([]);
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [extractedName, setExtractedName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState(null);
  const [showNameConfirmation, setShowNameConfirmation] = useState(false);
  const [isNewCustomer, setIsNewCustomer] = useState(true);
  const [availableScanners, setAvailableScanners] = useState([]);
  const [showScannerSettings, setShowScannerSettings] = useState(false);
  const [showCloudSetup, setShowCloudSetup] = useState(false);
  const [cloudProvider, setCloudProvider] = useState(null);
  const [cloudTokens, setCloudTokens] = useState({
  google: null,
  oneDrive: null
});
const [googleSheetId, setGoogleSheetId] = useState('');
const [sheetSyncEnabled, setSheetSyncEnabled] = useState(false);
const [pendingFields, setPendingFields] = useState({
  phone1: '',
  phone2: '',
  totalGoods: '',
  firstPaymentDate: '',
  installmentValue: '',
  installmentsCount: ''
});

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    detectScanners();
    loadSettings();
    loadCustomers();
  }, []);

  const loadSettings = () => {
    const saved = localStorage.getItem('docArchiveSettings');
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch (e) {
        console.error('Error loading settings:', e);
      }
    }
  };

  const loadCustomers = () => {
    const saved = localStorage.getItem('docArchiveCustomers');
    if (saved) {
      try {
        setCustomers(JSON.parse(saved));
      } catch (e) {
        console.error('Error loading customers:', e);
      }
    }
  };

  const saveSettings = (newSettings) => {
    setSettings(newSettings);
    localStorage.setItem('docArchiveSettings', JSON.stringify(newSettings));
  };

  const saveCustomersToStorage = (customersList) => {
    localStorage.setItem('docArchiveCustomers', JSON.stringify(customersList));
  };

  const detectScanners = async () => {
    try {
      let scanners = [];

      // Preferred: Native scanners via Electron IPC (WIA on Windows)
      if (ipcRenderer) {
        const res = await ipcRenderer.invoke('get-scanners');
        if (res?.success) {
          scanners = res.scanners.map(s => ({ deviceId: s.id, label: s.name, type: 'wia' }));
        }
      }

      // Fallback 1: Python helper on localhost
      if (scanners.length === 0) {
        try {
          const resp = await fetch('http://127.0.0.1:9880/scanners');
          const data = await resp.json();
          if (data.success) {
            scanners = data.scanners.map(s => ({ deviceId: s.id, label: s.name, type: 'helper' }));
          }
        } catch (_) {}
      }

      // Fallback 2: WebUSB (user-gesture required and device whitelist)
      if (scanners.length === 0 && 'usb' in navigator) {
        const devices = await navigator.usb.getDevices();
        scanners = devices.map(device => ({
          deviceId: device.serialNumber || `usb_${device.productId}`,
          label: device.productName || `USB Scanner ${device.productId}`,
          type: 'usb'
        }));
      }
      // Fallback 3: Media devices (camera-based scanning)
      if (scanners.length === 0 && 'mediaDevices' in navigator) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(d => d.kind === 'videoinput');
        scanners = videoDevices.map(device => ({
          deviceId: device.deviceId,
          label: device.label || 'Scanner Device',
          type: 'media'
        }));
      }
      
      // If no scanners found, add manual entry option
      if (scanners.length === 0) {
        scanners = [
          { deviceId: 'manual', label: lang === 'ar' ? 'أضف ماسح يدوياً' : 'Add Scanner Manually', type: 'manual' }
        ];
      }
      
      setAvailableScanners(scanners);
      
      // Auto-select if only one scanner and saved in settings
      if (scanners.length === 1 && !settings.scannerDevice) {
        const newSettings = {...settings, scannerDevice: scanners[0].deviceId};
        saveSettings(newSettings);
      }
    } catch (error) {
      console.error('Scanner detection failed:', error);
      // Fallback to manual entry
      setAvailableScanners([
        { deviceId: 'manual', label: lang === 'ar' ? 'أضف ماسح يدوياً' : 'Add Scanner Manually', type: 'manual' }
      ]);
    }
  };
  
  const requestScannerAccess = async () => {
    try {
      if (ipcRenderer) {
        // In Electron we already enumerate WIA scanners; nothing extra needed
        showNotification(lang === 'ar' ? 'تم تحديث قائمة الماسحات' : 'Scanners list updated', 'success');
        await detectScanners();
        return;
      }
      if ('usb' in navigator) {
        const device = await navigator.usb.requestDevice({
          filters: [
            { vendorId: 0x03f0 }, // HP
            { vendorId: 0x04a9 }, // Canon
            { vendorId: 0x04b8 }, // Epson
            { vendorId: 0x04e8 }  // Samsung
          ]
        });
        
        const newScanner = {
          deviceId: device.serialNumber || `usb_${device.productId}`,
          label: device.productName || 'USB Scanner',
          type: 'usb'
        };
        
        setAvailableScanners([...availableScanners, newScanner]);
        
        const newSettings = {...settings, scannerDevice: newScanner.deviceId};
        saveSettings(newSettings);
        
        showNotification(lang === 'ar' ? 'تم إضافة الماسح بنجاح' : 'Scanner added successfully', 'success');
      }
      // Try helper refresh
      try {
        const resp = await fetch('http://127.0.0.1:9880/scanners');
        const data = await resp.json();
        if (data.success) {
          const list = data.scanners.map(s => ({ deviceId: s.id, label: s.name, type: 'helper' }));
          if (list.length) {
            setAvailableScanners(list);
            const newSettings = {...settings, scannerDevice: list[0].deviceId};
            saveSettings(newSettings);
            showNotification(lang === 'ar' ? 'تم تحديث قائمة الماسحات' : 'Scanners list updated', 'success');
            return;
          }
        }
      } catch (_) {}
    } catch (error) {
      console.error('Scanner access error:', error);
      showNotification(lang === 'ar' ? 'فشل في إضافة الماسح' : 'Failed to add scanner', 'error');
    }
  };

  const handleScan = async () => {
    setShowScannerSettings(true);
  };

  const startScanning = async () => {
    setShowScannerSettings(false);
    setIsProcessing(true);

    try {
      if (ipcRenderer && settings.scannerDevice) {
        const res = await ipcRenderer.invoke('scan-document', {
          deviceId: settings.scannerDevice,
          resolution: parseInt(settings.scanResolution, 10) || 300,
          colorMode: settings.colorMode
        });
        if (res?.success && res.filePath) {
          const fileBuffer = nodeFs.readFileSync(res.filePath);
          const blob = new Blob([fileBuffer], { type: 'image/png' });
          const file = new File([blob], `scan_${Date.now()}.png`, { type: 'image/png' });

          const newDoc = {
            id: Date.now(),
            name: file.name,
            file,
            uploadDate: new Date().toISOString()
          };
          setDocuments(prev => [...prev, newDoc]);

          if (settings.autoExtractName) {
            const extractedCustomerName = await extractNameFromImage(file);
            setExtractedName(extractedCustomerName);
            setShowNameConfirmation(true);
          }
          showNotification(lang === 'ar' ? 'تم المسح بنجاح' : 'Scan completed', 'success');
        } else {
          showNotification(lang === 'ar' ? 'فشل المسح' : 'Scan failed', 'error');
        }
      } else {
        // Try Python helper
        if (settings.scannerDevice) {
          try {
            const resp = await fetch('http://127.0.0.1:9880/scan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                deviceId: settings.scannerDevice,
                resolution: parseInt(settings.scanResolution, 10) || 300,
                colorMode: settings.colorMode
              })
            });
            const data = await resp.json();
            if (data.success) {
              const byteChars = atob(data.base64);
              const byteNumbers = new Array(byteChars.length);
              for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
              const byteArray = new Uint8Array(byteNumbers);
              const blob = new Blob([byteArray], { type: data.mime || 'image/png' });
              const file = new File([blob], data.filename || `scan_${Date.now()}.png`, { type: data.mime || 'image/png' });
              const newDoc = { id: Date.now(), name: file.name, file, uploadDate: new Date().toISOString() };
              setDocuments(prev => [...prev, newDoc]);
              if (settings.autoExtractName) {
                const extractedCustomerName = await extractNameFromImage(file);
                setExtractedName(extractedCustomerName);
                setShowNameConfirmation(true);
              }
              showNotification(lang === 'ar' ? 'تم المسح بنجاح' : 'Scan completed', 'success');
            } else {
              showNotification(data.error || (lang === 'ar' ? 'فشل المسح' : 'Scan failed'), 'error');
            }
            return;
          } catch (e) {
            console.error('Helper scan error:', e);
          }
        }
        showNotification(lang === 'ar' ? 'الرجاء تشغيل التطبيق المكتبي أو خدمة المسح' : 'Please run desktop app or scan helper service', 'error');
      }
    } catch (e) {
      console.error('Scan error:', e);
      showNotification(lang === 'ar' ? 'خطأ أثناء المسح' : 'Error during scan', 'error');
    }

    setIsProcessing(false);
  };

  const extractNameFromImage = async (file) => {
    setIsProcessing(true);
    try {
      const result = await Tesseract.recognize(
        file.file || file,
        'ara+eng',
        {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
            }
          }
        }
      );
      
      const text = result.data.text;
      console.log('Extracted text:', text);

      // Normalize Arabic-Indic digits to Western digits
      const normalizeDigits = (s) => (s || '').replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => {
        const code = d.charCodeAt(0);
        const western = (code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
        return String(western);
      });

      // Helper to get value by label
      const getByLabel = (labelRegex) => {
        const m = text.match(labelRegex);
        if (!m) return '';
        return normalizeDigits((m[1] || m[2] || '').trim());
      };

      // Extract fields from typical Arabic invoice/contract layout
      const name = getByLabel(/(?:الاسم|اسم)\s*[:\-]?\s*(.+)/);
      const phone1 = getByLabel(/(?:الموبايل|الجوال|الهاتف)\s*1\s*[:\-]?\s*([^\n]+)/);
      const phone2 = getByLabel(/(?:الموبايل|الجوال|الهاتف)\s*2\s*[:\-]?\s*([^\n]+)/);
      const totalGoods = getByLabel(/(?:مجموع\s*قيمة\s*البضاعة\s*المباعة|اجمالي\s*البضاعة)\s*[:\-]?\s*([\d\u0660-\u0669\u06F0-\u06F9\.\,]+)/);
      const firstPaymentDateRaw = getByLabel(/(?:تاريخ\s*اول\s*سداد|تاريخ\s*أول\s*سداد)\s*[:\-]?\s*([^\n]+)/);
      const installmentValue = getByLabel(/(?:قيمة\s*الدفعة)\s*[:\-]?\s*([\d\u0660-\u0669\u06F0-\u06F9\.\,]+)/);
      const installmentsCount = getByLabel(/(?:عدد\s*الدفعات)\s*[:\-]?\s*([\d\u0660-\u0669\u06F0-\u06F9]+)/);

      // Normalize date dd/mm/yyyy possibly with Arabic digits
      const firstPaymentDate = (() => {
        const v = normalizeDigits(firstPaymentDateRaw);
        const m = v.match(/(\d{1,2})[\-/](\d{1,2})[\-/](\d{2,4})/);
        if (!m) return '';
        const dd = m[1].padStart(2, '0');
        const mm = m[2].padStart(2, '0');
        const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
        return `${yyyy}-${mm}-${dd}`; // HTML date input format
      })();

      // Fallback name detection if not labeled
      let finalName = (name || '').trim();
      if (!finalName) {
        const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 1);
        const nameLine = lines.find(l => /\b(الاسم|اسم)\b/.test(l)) || '';
        finalName = nameLine.replace(/\b(الاسم|اسم)\b\s*[:\-]?/,'').trim();
      }
      if (!finalName) {
        // last resort: choose the longest Arabic line near header
        const lines = text.split('\n').map(l => l.trim()).filter(l => /[\u0600-\u06FF]/.test(l));
        finalName = (lines[0] || lines[1] || '').trim();
      }

      setPendingFields({
        phone1,
        phone2,
        totalGoods,
        firstPaymentDate,
        installmentValue,
        installmentsCount
      });

      setIsProcessing(false);
      return finalName || (lang === 'ar' ? 'عميل غير معروف' : 'Unknown Customer');
      
    } catch (error) {
      console.error('OCR Error:', error);
      setIsProcessing(false);
      showNotification(lang === 'ar' ? 'خطأ في استخراج الاسم' : 'Error extracting name', 'error');
      return lang === 'ar' ? 'عميل غير معروف' : 'Unknown Customer';
    }
  };

  const handleFileUpload = async (files) => {
    if (files.length === 0) return;
    
    const firstFile = files[0];
    
    const newDocs = Array.from(files).map((file, idx) => ({
      id: Date.now() + idx,
      name: file.name,
      file: file,
      uploadDate: new Date().toISOString()
    }));
    
    setDocuments([...documents, ...newDocs]);
    
    if (settings.autoExtractName && !extractedName) {
      const customerName = await extractNameFromImage(firstFile);
      setExtractedName(customerName);
      setShowNameConfirmation(true);
    } else {
      showNotification(t.syncSuccess, 'success');
    }
  };

  const confirmCustomerName = async () => {
    const entryDate = new Date().toISOString().split('T')[0];
    const folderPath = `${settings.basePath}/${extractedName}_${entryDate}`;
    
    setCurrentCustomer({
      name: extractedName,
      folderPath: folderPath,
      entryDate: entryDate,
      transactionNumber: '',
      transactionDate: '',
      hasClaim: false,
      claimNumber: '',
      caseUpdates: '',
      caseCollection: '',
      customFields: {},
      isNew: isNewCustomer,
      phone1: pendingFields.phone1,
      phone2: pendingFields.phone2,
      totalGoods: pendingFields.totalGoods,
      firstPaymentDate: pendingFields.firstPaymentDate,
      installmentValue: pendingFields.installmentValue,
      installmentsCount: pendingFields.installmentsCount
    });
    
    setShowNameConfirmation(false);
    showNotification(t.syncSuccess, 'success');
  };

  const selectExistingFolder = () => {
    const existingCustomer = customers.find(c => 
      c.name.toLowerCase() === extractedName.toLowerCase()
    );
    
    if (existingCustomer) {
      loadCustomer(existingCustomer);
      setShowNameConfirmation(false);
    } else {
      showNotification(lang === 'ar' ? 'العميل غير موجود' : 'Customer not found', 'info');
    }
  };

  const saveCustomer = async () => {
    if (!currentCustomer) return;
    
    const existingIndex = customers.findIndex(c => c.id === currentCustomer.id);
    let updatedCustomers;
    
    if (existingIndex >= 0) {
      updatedCustomers = [...customers];
      updatedCustomers[existingIndex] = { ...currentCustomer, documents: documents };
    } else {
      const newCustomer = {
        ...currentCustomer,
        id: Date.now(),
        documents: documents,
        createdAt: new Date().toISOString()
      };
      updatedCustomers = [...customers, newCustomer];
    }
    
    setCustomers(updatedCustomers);
    saveCustomersToStorage(updatedCustomers);
    
    if (settings.cloudSync.google || settings.cloudSync.oneDrive) {
      await syncToCloud();
    }
    
    showNotification(t.saveSuccess, 'success');
    resetForm();
  };

  const resetForm = () => {
    setCurrentCustomer(null);
    setDocuments([]);
    setExtractedName('');
    setIsNewCustomer(true);
  };

  const loadCustomer = (customer) => {
    setCurrentCustomer(customer);
    setDocuments(customer.documents || []);
    setExtractedName(customer.name);
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const connectToGoogleDrive = async () => {
  try {
    const token = await initiateGoogleAuth();
    const newSettings = {
      ...settings,
      cloudSync: { ...settings.cloudSync, google: true, googleToken: token }
    };
    setCloudTokens({ ...cloudTokens, google: token });
    saveSettings(newSettings);
    showNotification('تم الاتصال بـ Google Drive بنجاح!', 'success');
  } catch (error) {
    showNotification('فشل الاتصال بـ Google Drive', 'error');
  }
};

const connectToOneDrive = async () => {
  try {
    const token = await initiateOneDriveAuth();
    const newSettings = {
      ...settings,
      cloudSync: { ...settings.cloudSync, oneDrive: true, oneDriveToken: token }
    };
    setCloudTokens({ ...cloudTokens, oneDrive: token });
    saveSettings(newSettings);
    showNotification('تم الاتصال بـ OneDrive بنجاح!', 'success');
  } catch (error) {
    showNotification('فشل الاتصال بـ OneDrive', 'error');
  }
};

const syncToCloud = async () => {
  if (!currentCustomer || documents.length === 0) return;

  try {
    let folderLink = '';

    if (settings.cloudSync.google && cloudTokens.google) {
      for (const doc of documents) {
        if (doc.file) {
          const result = await uploadToGoogleDrive(
            cloudTokens.google,
            doc.file,
            currentCustomer.name,
            currentCustomer.entryDate
          );
          folderLink = result.folderLink;
        }
      }
      showNotification('تم الرفع إلى Google Drive', 'success');
    }

    if (settings.cloudSync.oneDrive && cloudTokens.oneDrive) {
      for (const doc of documents) {
        if (doc.file) {
          const result = await uploadToOneDrive(
            cloudTokens.oneDrive,
            doc.file,
            currentCustomer.name,
            currentCustomer.entryDate
          );
          folderLink = folderLink || result.folderLink;
        }
      }
      showNotification('تم الرفع إلى OneDrive', 'success');
    }

    if (sheetSyncEnabled && googleSheetId && cloudTokens.google && folderLink) {
      await syncCustomerToGoogleSheets(
        cloudTokens.google,
        googleSheetId,
        currentCustomer,
        folderLink
      );
      showNotification('تم التحديث في Google Sheets', 'success');
    }
  } catch (error) {
    console.error('Cloud sync error:', error);
    showNotification('فشل في المزامنة السحابية', 'error');
  }
};

const loadCustomersFromSheet = async () => {
  if (!googleSheetId || !cloudTokens.google) {
    showNotification('يرجى الاتصال بـ Google Sheets أولاً', 'error');
    return;
  }

  try {
    const data = await readGoogleSheet(cloudTokens.google, googleSheetId, 'Sheet1!A:I');

    const sheetCustomers = data.map((row, index) => ({
      id: `sheet_${index}`,
      name: row['Customer Name'] || row['اسم العميل'],
      transactionNumber: row['Transaction Number'] || row['رقم المعاملة'],
      transactionDate: row['Transaction Date'] || row['تاريخ المعاملة'],
      hasClaim: (row['Has Claim'] || row['مطالبة']).toLowerCase() === 'yes',
      claimNumber: row['Claim Number'] || row['رقم المطالبة'],
      caseUpdates: row['Case Updates'] || row['تطورات القضية'],
      caseCollection: row['Case Collection'] || row['تحصيل القضية'],
      entryDate: row['Entry Date'] || row['تاريخ الإدخال'],
      documents: []
    }));

    setCustomers([...customers, ...sheetCustomers]);
    showNotification(`تم تحميل ${sheetCustomers.length} عميل من Google Sheets`, 'success');
  } catch (error) {
    showNotification('فشل في قراءة Google Sheets', 'error');
  }
};

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.transactionNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 ${lang === 'ar' ? 'rtl' : 'ltr'}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-800">{t.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="en">English</option>
              <option value="ar">العربية</option>
            </select>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <Settings className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      {notification && (
        <div className={`fixed top-20 ${lang === 'ar' ? 'left-4' : 'right-4'} z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 ${
          notification.type === 'success' ? 'bg-green-500' : notification.type === 'error' ? 'bg-red-500' : 'bg-blue-500'
        } text-white`}>
          {notification.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          {notification.message}
        </div>
      )}

      {showCloudSetup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">
                {cloudProvider === 'google' ? t.googleDrive : t.oneDrive}
              </h2>
              <button onClick={() => setShowCloudSetup(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                {lang === 'ar' ? 'اتبع هذه الخطوات للاتصال:' : 'Follow these steps to connect:'}
              </p>
              
              {cloudProvider === 'google' && (
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded-lg text-sm">
                    <p className="font-medium mb-1">1. console.cloud.google.com</p>
                    <p className="font-medium mb-1">2. {lang === 'ar' ? 'إنشاء مشروع جديد' : 'Create New Project'}</p>
                    <p className="font-medium mb-1">3. {lang === 'ar' ? 'تفعيل Google Drive API' : 'Enable Google Drive API'}</p>
                    <p className="font-medium">4. {lang === 'ar' ? 'إنشاء OAuth 2.0 Client ID' : 'Create OAuth 2.0 Client ID'}</p>
                  </div>
                  <input
                    type="text"
                    placeholder="Client ID"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Client Secret"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
              
              {cloudProvider === 'onedrive' && (
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded-lg text-sm">
                    <p className="font-medium mb-1">1. portal.azure.com</p>
                    <p className="font-medium mb-1">2. {lang === 'ar' ? 'تسجيل تطبيق جديد' : 'Register New Application'}</p>
                    <p className="font-medium mb-1">3. {lang === 'ar' ? 'الحصول على Application ID' : 'Get Application ID'}</p>
                    <p className="font-medium">4. {lang === 'ar' ? 'إنشاء Client Secret' : 'Create Client Secret'}</p>
                  </div>
                  <input
                    type="text"
                    placeholder="Application (Client) ID"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Client Secret Value"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
              
              <button
                onClick={() => {
                  const newSettings = {...settings};
                  if (cloudProvider === 'google') {
                    newSettings.cloudSync.google = true;
                    newSettings.cloudSync.googleToken = 'configured';
                  } else {
                    newSettings.cloudSync.oneDrive = true;
                    newSettings.cloudSync.oneDriveToken = 'configured';
                  }
                  saveSettings(newSettings);
                  setShowCloudSetup(false);
                  showNotification(lang === 'ar' ? 'تم الاتصال بنجاح!' : 'Connected successfully!', 'success');
                }}
                className="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
              >
                {lang === 'ar' ? 'حفظ والاتصال' : 'Save & Connect'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showNameConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">{t.confirmName}</h2>
              <button onClick={() => setShowNameConfirmation(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-gray-700 mb-2">{t.extractedName}:</p>
                <p className="text-lg font-bold text-gray-900">{extractedName}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.customerName}</label>
                <input
                  type="text"
                  value={extractedName}
                  onChange={(e) => setExtractedName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">{t.isNewCustomer}</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsNewCustomer(true)}
                    className={`flex-1 py-2 px-4 rounded-lg border-2 transition ${
                      isNewCustomer 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    {t.createNew}
                  </button>
                  <button
                    onClick={() => setIsNewCustomer(false)}
                    className={`flex-1 py-2 px-4 rounded-lg border-2 transition ${
                      !isNewCustomer 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    {t.selectFolder}
                  </button>
                </div>
              </div>

              {isNewCustomer && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1">{t.folderPath}:</p>
                  <p className="text-sm font-mono text-gray-800 break-all">
                    {settings.basePath}/{extractedName}_{new Date().toISOString().split('T')[0]}
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={isNewCustomer ? confirmCustomerName : selectExistingFolder}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                >
                  <Check className="w-5 h-5" />
                  {t.approve}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showScannerSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">{t.scannerSettings}</h2>
              <button onClick={() => setShowScannerSettings(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.selectScanner}</label>
                <select
                  value={settings.scannerDevice}
                  onChange={(e) => {
                    const newSettings = {...settings, scannerDevice: e.target.value};
                    setSettings(newSettings);
                    saveSettings(newSettings);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">{lang === 'ar' ? 'اختر ماسح ضوئي...' : 'Select scanner...'}</option>
                  {availableScanners.map(scanner => (
                    <option key={scanner.deviceId} value={scanner.deviceId}>
                      {scanner.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={requestScannerAccess}
                  className="mt-2 w-full px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm"
                >
                  {lang === 'ar' ? '+ إضافة ماسح ضوئي جديد' : '+ Add New Scanner'}
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.scanResolution}</label>
                <select
                  value={settings.scanResolution}
                  onChange={(e) => setSettings({...settings, scanResolution: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="150">150 DPI</option>
                  <option value="300">300 DPI ({lang === 'ar' ? 'موصى به' : 'Recommended'})</option>
                  <option value="600">600 DPI</option>
                  <option value="1200">1200 DPI</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.colorMode}</label>
                <select
                  value={settings.colorMode}
                  onChange={(e) => setSettings({...settings, colorMode: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="color">{t.color}</option>
                  <option value="grayscale">{t.grayscale}</option>
                  <option value="bw">{t.blackWhite}</option>
                </select>
              </div>

              <button
                onClick={startScanning}
                disabled={!settings.scannerDevice}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                <Scan className="w-5 h-5" />
                {t.startScanning}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">{t.settings}</h2>
              <button onClick={() => setShowSettings(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.basePath}</label>
                <input
                  type="text"
                  value={settings.basePath}
                  onChange={(e) => saveSettings({...settings, basePath: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  placeholder="C:/DocumentArchive"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.autoExtractName}
                  onChange={(e) => saveSettings({...settings, autoExtractName: e.target.checked})}
                  className="w-4 h-4 text-indigo-600"
                />
                <label className="text-sm text-gray-700">{t.autoExtract}</label>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">{t.cloudSync}</label>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={settings.cloudSync.google}
                        onChange={(e) => {
                          if (e.target.checked) {
                            if (!settings.cloudSync.googleClientId) {
                              showNotification(lang === 'ar' ? 'يرجى إدخال Google Client ID أولاً' : 'Please enter Google Client ID first', 'error');
                              return;
                            }
                            connectToGoogleDrive();
                          } else {
                            saveSettings({
                              ...settings,
                              cloudSync: {...settings.cloudSync, google: false, googleToken: null}
                            });
                          }
                        }}
                        className="w-4 h-4 text-indigo-600"
                      />
                      <label className="text-sm text-gray-700">{t.googleDrive}</label>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded ${
                      settings.cloudSync.googleToken ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {settings.cloudSync.googleToken ? t.cloudConnected : t.cloudDisconnected}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={settings.cloudSync.oneDrive}
                        onChange={(e) => {
                          if (e.target.checked) {
                            if (!settings.cloudSync.oneDriveClientId) {
                              showNotification(lang === 'ar' ? 'يرجى إدخال OneDrive Client ID أولاً' : 'Please enter OneDrive Client ID first', 'error');
                              return;
                            }
                            connectToOneDrive();
                          } else {
                            saveSettings({
                              ...settings,
                              cloudSync: {...settings.cloudSync, oneDrive: false, oneDriveToken: null}
                            });
                          }
                        }}
                        className="w-4 h-4 text-indigo-600"
                      />
                      <label className="text-sm text-gray-700">{t.oneDrive}</label>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded ${
                      settings.cloudSync.oneDriveToken ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {settings.cloudSync.oneDriveToken ? t.cloudConnected : t.cloudDisconnected}
                    </span>
                  </div>
                </div>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Google Client ID</label>
                    <input
                      type="text"
                      value={settings.cloudSync.googleClientId || ''}
                      onChange={(e) => saveSettings({...settings, cloudSync: {...settings.cloudSync, googleClientId: e.target.value}})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com"
                    />
                    <p className="text-xs text-gray-500 mt-1">Redirect URI: {window.location.origin}/oauth-callback.html</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">OneDrive Client ID</label>
                    <input
                      type="text"
                      value={settings.cloudSync.oneDriveClientId || ''}
                      onChange={(e) => saveSettings({...settings, cloudSync: {...settings.cloudSync, oneDriveClientId: e.target.value}})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      placeholder="Azure Application (client) ID"
                    />
                    <p className="text-xs text-gray-500 mt-1">Redirect URI: {window.location.origin}/oauth-callback.html</p>
                  </div>
                </div>
                <div>
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Google Sheets Integration
  </label>
  <div className="space-y-3">
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={sheetSyncEnabled}
        onChange={(e) => setSheetSyncEnabled(e.target.checked)}
        className="w-4 h-4 text-indigo-600"
      />
      <label className="text-sm text-gray-700">
        {lang === 'ar' ? 'تفعيل المزامنة مع Google Sheets' : 'Enable Google Sheets Sync'}
      </label>
    </div>

    {sheetSyncEnabled && (
      <>
        <input
          type="text"
          placeholder={lang === 'ar' ? 'معرف جدول Google Sheets' : 'Google Sheet ID'}
          value={googleSheetId}
          onChange={(e) => setGoogleSheetId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
        />
        <button
          onClick={loadCustomersFromSheet}
          className="w-full px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          {lang === 'ar' ? 'تحميل العملاء من Google Sheets' : 'Load Customers from Sheet'}
        </button>
        <p className="text-xs text-gray-500">
          {lang === 'ar'
            ? 'سيتم إضافة رابط المجلد تلقائياً في العمود الأخير'
            : 'Folder link will be added automatically in the last column'}
        </p>
      </>
    )}
  </div>
</div>

              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">{t.customers}</h2>
            
            <div className="mb-4">
              <div className="relative">
                <Search className={`absolute ${lang === 'ar' ? 'right-3' : 'left-3'} top-3 w-5 h-5 text-gray-400`} />
                <input
                  type="text"
                  placeholder={t.search}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full ${lang === 'ar' ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500`}
                />
              </div>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredCustomers.map((customer) => (
                <div
                  key={customer.id}
                  onClick={() => loadCustomer(customer)}
                  className="p-3 bg-gray-50 hover:bg-indigo-50 rounded-lg cursor-pointer transition border border-gray-200"
                >
                  <div className="font-medium text-gray-800">{customer.name}</div>
                  <div className="text-xs text-gray-500">{customer.entryDate}</div>
                  {customer.transactionNumber && (
                    <div className="text-xs text-gray-600 mt-1">TX: {customer.transactionNumber}</div>
                  )}
                </div>
              ))}
            </div>

            {filteredCustomers.length === 0 && (
              <div className="text-center text-gray-500 py-8">
                <FolderOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>{t.noCustomers}</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-6">
              {currentCustomer?.id ? t.editCustomer : t.newCustomer}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
              >
                <Upload className="w-5 h-5" />
                <span className="text-xs text-center">{t.uploadFiles}</span>
              </button>
              
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                <Camera className="w-5 h-5" />
                <span className="text-xs text-center">{t.takePhoto}</span>
              </button>

              <button
                onClick={handleScan}
                className="flex flex-col items-center justify-center gap-2 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
              >
                <Scan className="w-5 h-5" />
                <span className="text-xs text-center">{t.scanDocument}</span>
              </button>

              <button
                onClick={resetForm}
                className="flex flex-col items-center justify-center gap-2 px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
              >
                <Plus className="w-5 h-5" />
                <span className="text-xs text-center">{t.newCustomer}</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,application/pdf"
              onChange={(e) => handleFileUpload(e.target.files)}
              className="hidden"
            />
            
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFileUpload(e.target.files)}
              className="hidden"
            />

            {isProcessing && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
                <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                <p className="text-blue-700">{t.extractingName}</p>
              </div>
            )}

            {extractedName && currentCustomer && !showNameConfirmation && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-green-700 font-medium mb-2">
                  <CheckCircle className="w-5 h-5" />
                  {t.nameExtracted}
                </div>
                <p className="text-sm text-gray-700">{t.extractedName}: <strong>{extractedName}</strong></p>
                <p className="text-sm text-gray-600 mt-1">{t.folder}: {currentCustomer.folderPath}</p>
              </div>
            )}

            {currentCustomer && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.customerName} *</label>
                    <input
                      type="text"
                      value={currentCustomer.name}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.entryDate}</label>
                    <input
                      type="date"
                      value={currentCustomer.entryDate}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, entryDate: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.transactionNumber}</label>
                    <input
                      type="text"
                      value={currentCustomer.transactionNumber}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, transactionNumber: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.transactionDate}</label>
                    <input
                      type="date"
                      value={currentCustomer.transactionDate}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, transactionDate: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.phone1}</label>
                    <input
                      type="text"
                      value={currentCustomer.phone1 || ''}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, phone1: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.phone2}</label>
                    <input
                      type="text"
                      value={currentCustomer.phone2 || ''}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, phone2: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.totalGoods}</label>
                    <input
                      type="text"
                      value={currentCustomer.totalGoods || ''}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, totalGoods: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.firstPaymentDate}</label>
                    <input
                      type="date"
                      value={currentCustomer.firstPaymentDate || ''}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, firstPaymentDate: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.installmentValue}</label>
                    <input
                      type="text"
                      value={currentCustomer.installmentValue || ''}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, installmentValue: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.installmentsCount}</label>
                    <input
                      type="number"
                      value={currentCustomer.installmentsCount || ''}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, installmentsCount: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={currentCustomer.hasClaim}
                    onChange={(e) => setCurrentCustomer({...currentCustomer, hasClaim: e.target.checked})}
                    className="w-4 h-4 text-indigo-600"
                  />
                  <label className="text-sm font-medium text-gray-700">{t.hasClaim}</label>
                </div>

                {currentCustomer.hasClaim && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.claimNumber}</label>
                    <input
                      type="text"
                      value={currentCustomer.claimNumber}
                      onChange={(e) => setCurrentCustomer({...currentCustomer, claimNumber: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t.caseUpdates}</label>
                  <textarea
                    value={currentCustomer.caseUpdates}
                    onChange={(e) => setCurrentCustomer({...currentCustomer, caseUpdates: e.target.value})}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t.caseCollection}</label>
                  <textarea
                    value={currentCustomer.caseCollection}
                    onChange={(e) => setCurrentCustomer({...currentCustomer, caseCollection: e.target.value})}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {documents.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t.uploadedDocs} ({documents.length})
                    </label>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-2 bg-gray-50 rounded border border-gray-200">
                          <span className="text-sm text-gray-700 truncate flex-1">{doc.name}</span>
                          <button
                            onClick={() => setDocuments(documents.filter(d => d.id !== doc.id))}
                            className="text-red-500 hover:text-red-700 ml-2"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <button
                    onClick={saveCustomer}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
                  >
                    <Save className="w-5 h-5" />
                    {t.saveCustomer}
                  </button>

                  {(settings.cloudSync.google || settings.cloudSync.oneDrive) && (
                    <button
                      onClick={syncToCloud}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                    >
                      <Cloud className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {!currentCustomer && (
              <div className="text-center text-gray-500 py-12">
                <Upload className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">{t.uploadToStart}</p>
                <p className="text-sm mt-2">{t.selectExisting}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}