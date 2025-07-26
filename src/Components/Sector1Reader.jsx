import React, { useState, useEffect } from 'react';

const Sector1Reader = () => {
  const [isReading, setIsReading] = useState(false);
  const [readData, setReadData] = useState(null);
  const [error, setError] = useState(null);
  const [cardPresent, setCardPresent] = useState(false);
  const [autoRead, setAutoRead] = useState(true);
  const [logs, setLogs] = useState([]);
  const [scanCount, setScanCount] = useState(0);

  // Text-to-Speech function
  const speakMessage = (message) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.volume = 0.8;
      utterance.rate = 0.9;
      utterance.pitch = 1;
      
      // Use a pleasant voice if available
      const voices = speechSynthesis.getVoices();
      const preferredVoice = voices.find(voice => 
        voice.name.includes('Google') || 
        voice.name.includes('Microsoft') ||
        voice.lang.startsWith('en')
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      
      speechSynthesis.speak(utterance);
    }
  };

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const newLog = {
      id: Date.now(),
      timestamp,
      message,
      type
    };
    setLogs(prev => [newLog, ...prev.slice(0, 49)]); // Keep last 50 logs
  };

  useEffect(() => {
    if (!window.nfcAPI) {
      setError('NFC API not available');
      addLog('NFC API not available', 'error');
      return;
    }

    addLog('NFC Scanner initialized', 'success');
    // speakMessage('NFC Scanner ready');

    // Listen for card detection
    const cardDetectedCleanup = window.nfcAPI.onCardDetected(async (data) => {
      console.log('Card detected in reader:', data);
      setCardPresent(true);
      setError(null);
      addLog('Card detected - scanning...', 'info');
      speakMessage('Card detected');
      
      // Auto-read if enabled
      if (autoRead) {
        await readSector1();
      }
    });

    // Listen for card removal
    const cardRemovedCleanup = window.nfcAPI.onCardRemoved(() => {
      console.log('Card removed');
      setCardPresent(false);
      setReadData(null);
      setError(null);
      addLog('Card removed', 'info');
      speakMessage('Card removed');
    });

    // Listen for NFC errors
    const errorCleanup = window.nfcAPI.onNFCError((errorData) => {
      console.error('NFC Error:', errorData);
      setError(`NFC Error: ${errorData.message}`);
      addLog(`NFC Error: ${errorData.message}`, 'error');
      speakMessage(`NFC Error: ${errorData.message}`);
    });

    return () => {
      cardDetectedCleanup();
      cardRemovedCleanup();
      errorCleanup();
    };
  }, [autoRead]);

  const readSector1 = async () => {
    if (!window.nfcAPI) {
      setError('NFC API not available');
      addLog('NFC API not available', 'error');
      speakMessage('NFC API not available');
      return;
    }

    setIsReading(true);
    setError(null);

    try {
      const result = await window.nfcAPI.readSector1Text();
      
      if (result.success) {
        const cardData = {
          text: result.text || '',
          rawHex: result.rawHex || '',
          timestamp: result.timestamp,
          isEmpty: !result.text || result.text.trim().length === 0
        };

        setReadData(cardData);
        setError(null);
        setScanCount(prev => prev + 1);
        
        if (cardData.isEmpty) {
          addLog('Card read successfully: No data found', 'warning');
          speakMessage('Card is empty. No data found.');
        } else {
          addLog(`Card read successfully: ${cardData.text}`, 'success');
          speakMessage(`Data read successfully: ${cardData.text}`);
        }
      } else {
        setError(result.error);
        setReadData(null);
        addLog(`Read failed: ${result.error}`, 'error');
        speakMessage(`Read failed: ${result.error}`);
      }
    } catch (err) {
      setError(`Read failed: ${err.message}`);
      setReadData(null);
      addLog(`Read failed: ${err.message}`, 'error');
      speakMessage(`Read failed: ${err.message}`);
    } finally {
      setIsReading(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
    addLog('Logs cleared', 'info');
    speakMessage('Logs cleared');
  };

  const clearData = () => {
    setReadData(null);
    setError(null);
    addLog('Data cleared', 'info');
    speakMessage('Data cleared');
  };

  const resetScanCount = () => {
    setScanCount(0);
    addLog('Scan count reset', 'info');
    speakMessage('Scan count reset');
  };

  const testSpeech = () => {
    speakMessage('Text to speech is working correctly');
  };

  const formatHex = (hex) => {
    if (!hex) return '';
    return hex.match(/.{2}/g)?.join(' ') || hex;
  };

  const getLogColor = (type) => {
    switch (type) {
      case 'success': return 'text-green-600';
      case 'error': return 'text-red-600';
      case 'warning': return 'text-yellow-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">🔍 NFC Data Reader</h1>
          <p className="text-gray-600">Read and display NFC card data with voice feedback</p>
          
          <div className="mt-4 flex justify-center items-center space-x-4">
            <div className="inline-flex items-center px-4 py-2 bg-gray-100 rounded-full">
              <span className="text-sm font-medium text-gray-700">
                Cards Scanned: <span style={{ color: '#d35c57' }} className="font-bold">{scanCount}</span>
              </span>
            </div>
            <button
              onClick={resetScanCount}
              className="px-3 py-1 text-sm border border-gray-300 rounded-full text-gray-600 hover:bg-gray-50"
            >
              Reset Count
            </button>
            <button
              onClick={testSpeech}
              className="px-3 py-1 text-sm border border-blue-300 rounded-full text-blue-600 hover:bg-blue-50"
              title="Test Text-to-Speech"
            >
              🔊 Test Speech
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Scanner Panel */}
          <div className="bg-white border-2 border-gray-200 rounded-lg p-6 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                🎯 Scanner Control
              </h2>
              <div className="flex items-center space-x-3">
                <label className="flex items-center text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={autoRead}
                    onChange={(e) => setAutoRead(e.target.checked)}
                    className="mr-2"
                  />
                  Auto-scan on detection
                </label>
              </div>
            </div>

            {/* Card Status */}
            <div className="mb-6">
              <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                cardPresent 
                  ? 'bg-green-100 text-green-800 border-2 border-green-200' 
                  : 'bg-gray-100 text-gray-600 border-2 border-gray-200'
              }`}>
                <div className={`w-3 h-3 rounded-full mr-3 ${
                  cardPresent ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                }`}></div>
                {cardPresent ? '✅ Card Ready' : '⏳ Waiting for Card'}
              </div>
            </div>

            {/* Manual Scan Button */}
            <div className="mb-6">
              <button
                onClick={readSector1}
                disabled={isReading || !cardPresent}
                className={`w-full px-6 py-4 rounded-lg font-semibold text-white transition-all duration-200 ${
                  isReading || !cardPresent
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'hover:opacity-90 transform hover:scale-105'
                }`}
                style={{
                  backgroundColor: (isReading || !cardPresent) ? undefined : '#d35c57'
                }}
              >
                {isReading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Scanning Card...
                  </span>
                ) : (
                  '🔍 Manual Scan'
                )}
              </button>

              {readData && (
                <button
                  onClick={clearData}
                  className="w-full mt-3 px-6 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Clear Data
                </button>
              )}
            </div>

            {/* Error Display */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Scanner Error</h3>
                    <div className="mt-1 text-sm text-red-700">{error}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Text-to-Speech Info */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <h4 className="text-sm font-medium text-blue-800 mb-1">🔊 Voice Feedback:</h4>
              <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
                <li>Card detection and removal announced</li>
                <li>Read results spoken aloud</li>
                <li>Error messages announced</li>
                <li>Status updates provided verbally</li>
              </ul>
            </div>

            {/* Quick Instructions */}
            <div className="text-sm text-gray-600 bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
              <p className="font-semibold text-orange-800 mb-2">📋 Quick Instructions:</p>
              <ul className="list-disc list-inside space-y-1 text-orange-700">
                <li>Place NFC card on reader</li>
                <li>Scanner automatically reads data</li>
                <li>Listen for voice feedback</li>
                <li>View detailed results below</li>
                <li>Remove card when finished</li>
              </ul>
            </div>
          </div>

          {/* Logs Panel */}
          <div className="bg-white border-2 border-gray-200 rounded-lg p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">📋 Activity Log</h2>
              <button
                onClick={clearLogs}
                className="px-3 py-1 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
              >
                Clear Logs
              </button>
            </div>

            <div className="h-96 overflow-y-auto bg-gray-50 border border-gray-200 rounded-lg p-3">
              {logs.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No activity yet...</p>
              ) : (
                <div className="space-y-2">
                  {logs.map((log) => (
                    <div key={log.id} className="text-sm">
                      <span className="text-gray-400 font-mono">[{log.timestamp}]</span>
                      <span className={`ml-2 ${getLogColor(log.type)}`}>
                        {log.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Card Data Display */}
        {readData && (
          <div className="mt-6 bg-white border-2 border-gray-200 rounded-lg p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              📄 Last Scanned Card 
              <span className="ml-2 text-lg">🔊</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card Text */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Card Data:
                </label>
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <span className={`text-lg font-mono ${
                    readData.isEmpty ? 'text-gray-500 italic' : 'text-gray-900'
                  }`}>
                    {readData.isEmpty ? 'No data found' : readData.text}
                  </span>
                </div>
              </div>

              {/* Timestamp */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scanned At:
                </label>
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <span className="text-gray-900 font-mono">
                    {new Date(readData.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Card Status */}
            <div className="mt-4">
              <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                readData.isEmpty 
                  ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' 
                  : 'bg-green-100 text-green-800 border border-green-200'
              }`}>
                <div className={`w-2 h-2 rounded-full mr-2 ${
                  readData.isEmpty ? 'bg-yellow-500' : 'bg-green-500'
                }`}></div>
                {readData.isEmpty ? 'Empty Card' : 'Data Found'}
              </div>
              <span className="ml-3 text-xs text-blue-600">
                🔊 Status announced via text-to-speech
              </span>
            </div>

            {/* Raw Data (Collapsed by default) */}
            <details className="mt-4">
              <summary className="text-sm font-medium text-gray-700 cursor-pointer hover:text-gray-900">
                📊 Technical Details
              </summary>
              <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="mb-3">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Raw Hex Data:
                  </label>
                  <code className="block p-2 bg-white border border-gray-200 rounded text-xs font-mono text-gray-800 overflow-x-auto">
                    {formatHex(readData.rawHex)}
                  </code>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs text-gray-500">
                  <div>Size: {readData.rawHex.length / 2} bytes</div>
                  <div>Length: {readData.text.length} characters</div>
                </div>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sector1Reader;