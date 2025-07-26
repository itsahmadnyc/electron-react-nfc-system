import React, { useState, useEffect } from 'react';
import Sector1Reader from '../Components/Sector1Reader';
import Sector1Writer from '../Components/Sector1Writer';

const NFCScanner = () => {
  const [nfcStatus, setNfcStatus] = useState({
    initialized: false,
    readers: [],
    readerCount: 0,
    hasCard: false
  });
  const [isScanning, setIsScanning] = useState(false);
  const [activeTab, setActiveTab] = useState('reader');
  const [systemError, setSystemError] = useState(null);

  useEffect(() => {
    if (!window.nfcAPI) {
      setSystemError('NFC API not available - make sure NFC libraries are installed');
      return;
    }

    // Initialize NFC status
    updateNFCStatus();

    // Listen for system errors
    const errorCleanup = window.nfcAPI.onNFCError((error) => {
      if (error.type === 'system') {
        setSystemError(`System Error: ${error.message}`);
      }
    });

    return () => {
      errorCleanup();
    };
  }, []);

  const updateNFCStatus = async () => {
    try {
      const status = await window.nfcAPI.getNFCStatus();
      setNfcStatus(status);
      setIsScanning(status.initialized);
    } catch (error) {
      console.error('Failed to get NFC status:', error);
      setSystemError(`Failed to get NFC status: ${error.message}`);
    }
  };

  const startScanning = async () => {
    try {
      setSystemError(null);
      const result = await window.nfcAPI.startNFC();
      if (result.success) {
        setIsScanning(true);
        await updateNFCStatus();
      } else {
        setSystemError(`Failed to start NFC: ${result.error}`);
      }
    } catch (error) {
      setSystemError(`Failed to start NFC: ${error.message}`);
    }
  };

  const stopScanning = async () => {
    try {
      await window.nfcAPI.stopNFC();
      setIsScanning(false);
      await updateNFCStatus();
    } catch (error) {
      console.error('Failed to stop NFC:', error);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f8f9fa' }}>
      {/* Header with GPS Attendance System branding */}
      <div className="shadow-sm" style={{ backgroundColor: '#d35c57' }}>
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="flex items-center space-x-4">
            <div className="bg-white/20 p-3 rounded-lg">
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white mb-1">
                GPS Attendance System
              </h1>
              <p className="text-white/90 text-lg">
                NFC Card Reader & Writer - Sector 1 Manager
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6">
        {/* NFC Status Panel */}
        <div className="bg-white border-2 rounded-xl p-6 mb-6 shadow-lg" style={{ borderColor: '#d35c57' }}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold mb-3" style={{ color: '#d35c57' }}>
                📡 NFC Reader Status
              </h2>
              <div className="flex items-center space-x-6">
                <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold ${
                  isScanning 
                    ? 'text-white' 
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`} style={{ 
                  backgroundColor: isScanning ? '#d35c57' : undefined 
                }}>
                  <div className={`w-3 h-3 rounded-full mr-2 ${
                    isScanning ? 'bg-white' : 'bg-red-500'
                  }`}></div>
                  {isScanning ? 'ACTIVE' : 'INACTIVE'}
                </div>
                
                <div className="text-gray-700 font-medium">
                  <span className="text-gray-500">Readers Connected:</span> {nfcStatus.readerCount}
                </div>
                
                {nfcStatus.readers.length > 0 && (
                  <div className="text-gray-700 font-medium">
                    <span className="text-gray-500">Device:</span> {nfcStatus.readers.join(', ')}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={updateNFCStatus}
                className="px-4 py-2 border-2 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                style={{ borderColor: '#d35c57' }}
              >
                🔄 Refresh
              </button>
              
              {isScanning ? (
                <button
                  onClick={stopScanning}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors shadow-md"
                >
                  ⏹ Stop NFC
                </button>
              ) : (
                <button
                  onClick={startScanning}
                  className="px-6 py-2 text-white rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md"
                  style={{ backgroundColor: '#d35c57' }}
                >
                  ▶ Start NFC
                </button>
              )}
            </div>
          </div>
        </div>

        {/* System Error Display */}
        {systemError && (
          <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-xl">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-bold text-red-800">⚠ System Error</h3>
                <div className="mt-1 text-sm text-red-700 font-medium">{systemError}</div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="bg-white rounded-xl shadow-lg overflow-hidden" style={{ border: '2px solid #d35c57' }}>
            <nav className="flex">
              <button
                onClick={() => setActiveTab('reader')}
                className={`flex-1 py-4 px-6 font-bold text-lg transition-all ${
                  activeTab === 'reader'
                    ? 'text-white shadow-inner'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
                style={{ 
                  backgroundColor: activeTab === 'reader' ? '#d35c57' : 'transparent'
                }}
              >
                📖 Card Reader
              </button>
              <button
                onClick={() => setActiveTab('writer')}
                className={`flex-1 py-4 px-6 font-bold text-lg transition-all ${
                  activeTab === 'writer'
                    ? 'text-white shadow-inner'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
                style={{ 
                  backgroundColor: activeTab === 'writer' ? '#d35c57' : 'transparent'
                }}
              >
                ✏️ Card Writer
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="mb-8">
          {activeTab === 'reader' && <Sector1Reader />}
          {activeTab === 'writer' && <Sector1Writer />}
        </div>

        {/* Quick Help Guide */}
        <div className="bg-white border-2 rounded-xl p-6 shadow-lg" style={{ borderColor: '#d35c57' }}>
          <div className="flex items-center mb-4">
            <div className="bg-blue-100 p-2 rounded-lg mr-3">
              <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
              </svg>
            </div>
            <h3 className="text-xl font-bold" style={{ color: '#d35c57' }}>
              📋 Quick Start Guide
            </h3>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="text-white text-sm font-bold w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#d35c57' }}>1</div>
                <p className="text-gray-700 font-medium">Connect your ACR122U NFC reader to the system</p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-white text-sm font-bold w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#d35c57' }}>2</div>
                <p className="text-gray-700 font-medium">Click "Start NFC" to initialize the reader</p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-white text-sm font-bold w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#d35c57' }}>3</div>
                <p className="text-gray-700 font-medium">Place a MIFARE Classic card on the reader</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="text-white text-sm font-bold w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#d35c57' }}>4</div>
                <p className="text-gray-700 font-medium">Use Card Reader tab to read attendance data</p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-white text-sm font-bold w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#d35c57' }}>5</div>
                <p className="text-gray-700 font-medium">Use Card Writer tab to write employee information</p>
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t-2" style={{ borderColor: '#d35c57' }}>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 font-medium">
                <span className="font-bold" style={{ color: '#d35c57' }}>Supported Cards:</span> MIFARE Classic 1K/4K | 
                <span className="font-bold ml-4" style={{ color: '#d35c57' }}>Target Sector:</span> 1 (blocks 4-6) | 
                <span className="font-bold ml-4" style={{ color: '#d35c57' }}>Max Data:</span> 48 characters
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NFCScanner;