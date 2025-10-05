// Complete Cloud Integration with Google Drive, OneDrive, and Google Sheets

// ===== GOOGLE OAUTH =====
export const initiateGoogleAuth = () => {
  const settingsRaw = localStorage.getItem('docArchiveSettings');
  const settings = settingsRaw ? JSON.parse(settingsRaw) : {};
  const CLIENT_ID = settings?.cloudSync?.googleClientId || '';
  const REDIRECT_URI = window.location.origin + '/oauth-callback.html';
  const SCOPES = [
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/spreadsheets'
  ].join(' ');
  
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${CLIENT_ID}&` +
    `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
    `response_type=token&` +
    `scope=${encodeURIComponent(SCOPES)}`;
  
  window.open(authUrl, 'Google Auth', 'width=600,height=600');
  
  return new Promise((resolve) => {
    window.addEventListener('message', (event) => {
      if (event.data.type === 'google-auth') {
        resolve(event.data.token);
      }
    });
  });
};

// ===== ONEDRIVE OAUTH =====
export const initiateOneDriveAuth = () => {
  const settingsRaw = localStorage.getItem('docArchiveSettings');
  const settings = settingsRaw ? JSON.parse(settingsRaw) : {};
  const CLIENT_ID = settings?.cloudSync?.oneDriveClientId || '';
  const REDIRECT_URI = window.location.origin + '/oauth-callback.html';
  const SCOPES = 'files.readwrite offline_access';
  
  const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
    `client_id=${CLIENT_ID}&` +
    `scope=${encodeURIComponent(SCOPES)}&` +
    `response_type=token&` +
    `redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;
  
  window.open(authUrl, 'OneDrive Auth', 'width=600,height=600');
  
  return new Promise((resolve) => {
    window.addEventListener('message', (event) => {
      if (event.data.type === 'onedrive-auth') {
        resolve(event.data.token);
      }
    });
  });
};

// ===== GOOGLE DRIVE UPLOAD =====
export const uploadToGoogleDrive = async (accessToken, file, customerName, entryDate) => {
  // 1. Create folder if not exists
  const folderName = `${customerName}_${entryDate}`;
  const folder = await createGoogleDriveFolder(accessToken, folderName);
  
  // 2. Upload file
  const metadata = {
    name: file.name,
    parents: [folder.id]
  };
  
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);
  
  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`
    },
    body: form
  });
const result = await response.json();
return {
    success: true,
    fileId: result.id,
    webViewLink: result.webViewLink,
    folderId: folder.id,
    folderLink: `https://drive.google.com/drive/folders/${folder.id}`
  };
};
const createGoogleDriveFolder = async (accessToken, folderName) => {
// Check if folder exists
  const searchResponse = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    }
  );
const searchResult = await searchResponse.json();
if (searchResult.files && searchResult.files.length > 0) {
return searchResult.files[0];
}
// Create new folder
const metadata = {
name: folderName,
mimeType: 'application/vnd.google-apps.folder'
};
const response = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(metadata)
  });
return await response.json();
};
// ===== ONEDRIVE UPLOAD =====
export const uploadToOneDrive = async (accessToken, file, customerName, entryDate) => {
// 1. Create folder if not exists
  const folderName = `${customerName}_${entryDate}`;
  const folder = await createOneDriveFolder(accessToken, folderName);
  // 2. Upload file
  const uploadUrl = `https://graph.microsoft.com/v1.0/me/drive/items/${folder.id}:/${file.name}:/content`;
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': file.type
    },
    body: file
  });
const result = await response.json();
return {
    success: true,
    fileId: result.id,
    webUrl: result.webUrl,
    folderId: folder.id,
    folderLink: folder.webUrl
  };
};
const createOneDriveFolder = async (accessToken, folderName) => {
// Check if folder exists
  const searchResponse = await fetch(
    `https://graph.microsoft.com/v1.0/me/drive/root/children?$filter=name eq '${folderName}' and folder ne null`,
    {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    }
  );
const searchResult = await searchResponse.json();
if (searchResult.value && searchResult.value.length > 0) {
return searchResult.value[0];
}
// Create new folder
const response = await fetch('https://graph.microsoft.com/v1.0/me/drive/root/children', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: folderName,
      folder: {},
      '@microsoft.graph.conflictBehavior': 'rename'
    })
  });
return await response.json();
};
// ===== GOOGLE SHEETS INTEGRATION =====
export const readGoogleSheet = async (accessToken, spreadsheetId, range) => {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
    {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    }
  );
const result = await response.json();
// Parse rows into objects
if (!result.values || result.values.length === 0) {
return [];
}
const headers = result.values[0];
const data = result.values.slice(1).map(row => {
const obj = {};
headers.forEach((header, index) => {
obj[header] = row[index] || '';
});
return obj;
});
return data;
};
export const writeToGoogleSheet = async (accessToken, spreadsheetId, range, data) => {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        values: data
      })
    }
  );
return await response.json();
};
export const appendToGoogleSheet = async (accessToken, spreadsheetId, range, rowData) => {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=RAW`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        values: [rowData]
      })
    }
  );
return await response.json();
};
// ===== CREATE HYPERLINK IN GOOGLE SHEETS =====
export const addHyperlinkToSheet = async (accessToken, spreadsheetId, sheetId, row, col, url, text) => {
const requests = [{
updateCells: {
range: {
sheetId: sheetId,
startRowIndex: row,
endRowIndex: row + 1,
startColumnIndex: col,
endColumnIndex: col + 1
},
rows: [{
values: [{
userEnteredValue: {
          formulaValue: `=HYPERLINK("${url}", "${text}")`
}
}]
}],
fields: 'userEnteredValue'
}
}];
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ requests })
    }
  );
  return await response.json();
};
// ===== SYNC CUSTOMER TO GOOGLE SHEETS WITH FOLDER LINK =====
export const syncCustomerToGoogleSheets = async (
  accessToken,
  spreadsheetId,
  customer,
  folderLink
) => {
  const rowData = [
    customer.name,
    customer.transactionNumber,
    customer.transactionDate,
    customer.hasClaim ? 'Yes' : 'No',
    customer.claimNumber,
    customer.caseUpdates,
    customer.caseCollection,
    `=HYPERLINK("${folderLink}", "Open Folder")`, // Hyperlink formula
    customer.entryDate
  ];
  await appendToGoogleSheet(accessToken, spreadsheetId, 'Sheet1!A:I', rowData);
};
    
    