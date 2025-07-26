const { contextBridge, ipcRenderer } = require('electron');

// Expose enhanced NFC API to renderer process with sector 1 focus
contextBridge.exposeInMainWorld('nfcAPI', {
  // NFC Control
  startNFC: () => ipcRenderer.invoke('nfc-start'),
  stopNFC: () => ipcRenderer.invoke('nfc-stop'),
  getNFCStatus: () => ipcRenderer.invoke('nfc-status'),
  getReaders: () => ipcRenderer.invoke('nfc-get-readers'),
  
  // Sector 1 specific operations
  readSector1Text: () => ipcRenderer.invoke('nfc-read-sector1-text'),
  writeSector1Text: (text) => ipcRenderer.invoke('nfc-write-sector1-text', text),
  
  // Event listeners
  onCardDetected: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('nfc-card-detected', handler);
    return () => ipcRenderer.removeListener('nfc-card-detected', handler);
  },
  
  onCardRemoved: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('nfc-card-removed', handler);
    return () => ipcRenderer.removeListener('nfc-card-removed', handler);
  },
  
  onNFCError: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('nfc-error', handler);
    return () => ipcRenderer.removeListener('nfc-error', handler);
  },
  
  // Remove listeners (cleanup)
  removeAllListeners: () => {
    ipcRenderer.removeAllListeners('nfc-card-detected');
    ipcRenderer.removeAllListeners('nfc-card-removed');
    ipcRenderer.removeAllListeners('nfc-error');
  }
});

// Expose utilities for data conversion
contextBridge.exposeInMainWorld('nfcUtils', {
  // Convert text to hex for writing
  textToHex: (text) => {
    try {
      return Array.from(text)
        .map(char => char.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('');
    } catch (error) {
      return '';
    }
  },
  
  // Convert hex to text for reading
  hexToText: (hex) => {
    try {
      const bytes = hex.match(/.{2}/g);
      if (!bytes) return '';
      return bytes
        .map(byte => parseInt(byte, 16))
        .filter(byte => byte >= 32 && byte <= 126) // Only printable ASCII
        .map(byte => String.fromCharCode(byte))
        .join('');
    } catch (error) {
      return '';
    }
  },
  
  // Format hex for display
  formatHex: (hex) => {
    try {
      return hex.toUpperCase().match(/.{2}/g).join(' ');
    } catch (error) {
      return hex;
    }
  },
  
  // Validate text input
  validateText: (text) => {
    if (!text) return { valid: false, error: 'Text cannot be empty' };
    if (text.length > 48) return { valid: false, error: 'Text too long (max 48 characters)' };
    return { valid: true };
  }
});

console.log('Preload script loaded successfully');