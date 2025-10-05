// Google Drive Integration
export const connectGoogleDrive = async (clientId, clientSecret) => {
  const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
  const REDIRECT_URI = window.location.origin + '/oauth-callback.html';
  
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${REDIRECT_URI}&response_type=code&scope=${SCOPES.join('%20')}`;
  
  window.open(authUrl, '_blank');
  
  return new Promise((resolve) => {
    window.addEventListener('message', (event) => {
      if (event.data.type === 'google-auth') {
        resolve(event.data.token);
      }
    });
  });
};

export const uploadToGoogleDrive = async (token, file, folderName) => {
  const metadata = {
    name: file.name,
    mimeType: file.type,
    parents: [folderName]
  };
  
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);
  
  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: form
  });
  
  return await response.json();
};

// OneDrive Integration
export const connectOneDrive = async (clientId) => {
  const REDIRECT_URI = window.location.origin + '/oauth-callback.html';
  const SCOPES = 'files.readwrite offline_access';
  
  const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=${clientId}&scope=${SCOPES}&response_type=code&redirect_uri=${REDIRECT_URI}`;
  
  window.open(authUrl, '_blank');
  
  return new Promise((resolve) => {
    window.addEventListener('message', (event) => {
      if (event.data.type === 'onedrive-auth') {
        resolve(event.data.token);
      }
    });
  });
};

export const uploadToOneDrive = async (token, file, folderName) => {
  const uploadUrl = `https://graph.microsoft.com/v1.0/me/drive/root:/${folderName}/${file.name}:/content`;
  
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': file.type
    },
    body: file
  });
  
  return await response.json();
};