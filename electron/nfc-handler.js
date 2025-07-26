import { ipcMain, BrowserWindow } from 'electron';
import { NFC, KEY_TYPE_A, KEY_TYPE_B } from 'nfc-pcsc';

class ElectronNFCHandler {
  constructor() {
    this.nfc = new NFC();
    this.isInitialized = false;
    this.currentReader = null;
    this.currentCard = null;
    this.readers = [];
    
    // Common MIFARE keys for authentication
    this.commonKeys = [
      'FFFFFFFFFFFF', // Factory default
      '000000000000', // Blank key
      'A0A1A2A3A4A5', // MAD key A
      'B0B1B2B3B4B5', // MAD key B
      'D3F7D3F7D3F7', // NDEF key
      'AABBCCDDEEFF',
      '123456ABCDEF',
      'ABCDEF123456'
    ];
    
    this.setupIPC();
    this.init();
  }

  init() {
    this.nfc.on('reader', (reader) => {
      console.log(`📱 Reader connected: ${reader.reader.name}`);
      this.readers.push(reader.reader.name);
      this.currentReader = reader;
      
      reader.on('card', (card) => {
        console.log(`🔍 Card detected: ${card.uid}`);
        this.currentCard = card;
        
        // Notify renderer about card detection
        this.sendToRenderer('nfc-card-detected', {
          uid: card.uid,
          type: card.type,
          standard: card.standard,
          atr: card.atr ? card.atr.toString('hex') : null,
          timestamp: new Date().toISOString()
        });
      });
      
      reader.on('card.off', () => {
        console.log('📤 Card removed');
        this.currentCard = null;
        this.sendToRenderer('nfc-card-removed', {
          timestamp: new Date().toISOString()
        });
      });
      
      reader.on('error', (err) => {
        console.error('📱 Reader error:', err.message);
        this.sendToRenderer('nfc-error', {
          type: 'reader',
          message: err.message,
          timestamp: new Date().toISOString()
        });
      });
    });
    
    this.nfc.on('error', (err) => {
      console.error('💥 NFC System Error:', err.message);
      this.sendToRenderer('nfc-error', {
        type: 'system',
        message: err.message,
        timestamp: new Date().toISOString()
      });
    });
    
    this.isInitialized = true;
  }

  setupIPC() {
    // Start NFC
    ipcMain.handle('nfc-start', async () => {
      try {
        if (!this.isInitialized) {
          this.init();
        }
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });

    // Stop NFC
    ipcMain.handle('nfc-stop', async () => {
      try {
        // NFC will continue running, just stop notifications
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });

    // Get NFC status
    ipcMain.handle('nfc-status', async () => {
      return {
        initialized: this.isInitialized,
        readers: this.readers,
        readerCount: this.readers.length,
        hasCard: !!this.currentCard
      };
    });

    // Read text from sector 1
    ipcMain.handle('nfc-read-sector1-text', async () => {
      return await this.readSector1Text();
    });

    // Write text to sector 1
    ipcMain.handle('nfc-write-sector1-text', async (event, text) => {
      return await this.writeSector1Text(text);
    });
  }

  async authenticateWithFallback(reader, sector) {
    const keyTypes = [KEY_TYPE_A, KEY_TYPE_B];
    
    for (const keyType of keyTypes) {
      for (const key of this.commonKeys) {
        try {
          const blockAddress = sector * 4;
          await reader.authenticate(blockAddress, keyType, key);
          console.log(`✅ Authenticated sector ${sector} with ${keyType === KEY_TYPE_A ? 'Key A' : 'Key B'}: ${key}`);
          return { success: true, keyType, key };
        } catch (error) {
          continue;
        }
      }
    }
    
    throw new Error(`Authentication failed for sector ${sector}`);
  }

  async readSector1Text() {
    if (!this.currentReader || !this.currentCard) {
      return { 
        success: false, 
        error: 'No card present. Please place a card on the reader.' 
      };
    }

    try {
      // Authenticate sector 1
      await this.authenticateWithFallback(this.currentReader, 1);
      
      // Read blocks 4, 5, 6 (sector 1 data blocks)
      let allData = '';
      for (let block = 4; block <= 6; block++) {
        try {
          const data = await this.currentReader.read(block, 16);
          allData += data.toString('hex');
        } catch (error) {
          console.error(`Failed to read block ${block}:`, error.message);
        }
      }
      
      // Convert hex to text
      const text = this.hexToText(allData);
      
      console.log(`📖 Read from sector 1: "${text}"`);
      
      return {
        success: true,
        text: text,
        rawHex: allData.toUpperCase(),
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Read failed:', error.message);
      return {
        success: false,
        error: `Read failed: ${error.message}`
      };
    }
  }

  async writeSector1Text(text) {
    if (!this.currentReader || !this.currentCard) {
      return { 
        success: false, 
        error: 'No card present. Please place a card on the reader.' 
      };
    }

    if (!text || text.trim().length === 0) {
      return { 
        success: false, 
        error: 'Text cannot be empty' 
      };
    }

    if (text.length > 48) {
      return { 
        success: false, 
        error: 'Text too long (maximum 48 characters)' 
      };
    }

    try {
      // Authenticate sector 1
      await this.authenticateWithFallback(this.currentReader, 1);
      
      // Convert text to hex and pad to 48 bytes (3 blocks * 16 bytes)
      const textBuffer = Buffer.from(text, 'utf8');
      const paddedBuffer = Buffer.alloc(48); // 3 blocks * 16 bytes
      textBuffer.copy(paddedBuffer);
      
      // Write to blocks 4, 5, 6 (sector 1 data blocks)
      for (let block = 4; block <= 6; block++) {
        const blockIndex = block - 4;
        const blockData = paddedBuffer.slice(blockIndex * 16, (blockIndex + 1) * 16);
        
        try {
          await this.currentReader.write(block, blockData, 16);
          console.log(`✅ Written block ${block}: ${blockData.toString('hex').toUpperCase()}`);
        } catch (error) {
          throw new Error(`Failed to write block ${block}: ${error.message}`);
        }
      }
      
      // Verify the write
      const verification = await this.readSector1Text();
      const success = verification.success && verification.text.trim() === text.trim();
      
      console.log(`📝 Write to sector 1: "${text}" - ${success ? 'Verified' : 'Verification failed'}`);
      
      return {
        success: true,
        message: `Text "${text}" written successfully to sector 1`,
        verified: success,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Write failed:', error.message);
      return {
        success: false,
        error: `Write failed: ${error.message}`
      };
    }
  }

  hexToText(hex) {
    try {
      if (!hex) return '';
      
      // Remove spaces and ensure even length
      const cleanHex = hex.replace(/\s/g, '');
      if (cleanHex.length % 2 !== 0) return '';
      
      let result = '';
      for (let i = 0; i < cleanHex.length; i += 2) {
        const byte = parseInt(cleanHex.substr(i, 2), 16);
        
        // Only include printable ASCII characters
        if (byte >= 32 && byte <= 126) {
          result += String.fromCharCode(byte);
        } else if (byte === 0) {
          // Stop at null terminator
          break;
        }
      }
      
      return result.trim();
    } catch (error) {
      console.error('Error converting hex to text:', error);
      return '';
    }
  }

  sendToRenderer(channel, data) {
    // Send to all renderer processes (in case of multiple windows)
    BrowserWindow.getAllWindows().forEach(window => {
      window.webContents.send(channel, data);
    });
  }

  shutdown() {
    console.log('🛑 Shutting down NFC Handler...');
    this.isInitialized = false;
  }
}

export default ElectronNFCHandler;