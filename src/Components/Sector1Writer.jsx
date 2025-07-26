import React, { useState, useEffect } from 'react';

const Sector1Writer = () => {
  const [isWriting, setIsWriting] = useState(false);
  const [textToWrite, setTextToWrite] = useState('');
  const [writeResult, setWriteResult] = useState(null);
  const [error, setError] = useState(null);
  const [cardPresent, setCardPresent] = useState(false);
  
  // Validation state
  const [validation, setValidation] = useState({ valid: true });

  useEffect(() => {
    if (!window.nfcAPI) {
      setError('NFC API not available');
      return;
    }

    // Listen for card detection
    const cardDetectedCleanup = window.nfcAPI.onCardDetected((data) => {
      console.log('Card detected in writer:', data);
      setCardPresent(true);
      setError(null);
    });

    // Listen for card removal
    const cardRemovedCleanup = window.nfcAPI.onCardRemoved(() => {
      console.log('Card removed');
      setCardPresent(false);
      setWriteResult(null);
      setError(null);
    });

    // Listen for NFC errors
    const errorCleanup = window.nfcAPI.onNFCError((errorData) => {
      console.error('NFC Error:', errorData);
      setError(`NFC Error: ${errorData.message}`);
    });

    return () => {
      cardDetectedCleanup();
      cardRemovedCleanup();
      errorCleanup();
    };
  }, []);

  // Validate text input
  useEffect(() => {
    if (window.nfcUtils) {
      const validationResult = window.nfcUtils.validateText(textToWrite);
      setValidation(validationResult);
    }
  }, [textToWrite]);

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

  const writeSector1 = async () => {
    if (!window.nfcAPI) {
      setError('NFC API not available');
      return;
    }

    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setIsWriting(true);
    setError(null);
    setWriteResult(null);

    try {
      const result = await window.nfcAPI.writeSector1Text(textToWrite);
      
      if (result.success) {
        const successResult = {
          message: result.message,
          verified: result.verified,
          timestamp: result.timestamp,
          textWritten: textToWrite
        };
        
        setWriteResult(successResult);
        setError(null);
        
        // Text-to-Speech announcement
        const speechMessage = `Data written successfully. Text: ${textToWrite}. ${result.verified ? 'Write operation verified.' : 'Write operation completed but not verified.'}`;
        speakMessage(speechMessage);
        
      } else {
        setError(result.error);
        setWriteResult(null);
        
        // Text-to-Speech for error
        speakMessage(`Write failed: ${result.error}`);
      }
    } catch (err) {
      const errorMessage = `Write failed: ${err.message}`;
      setError(errorMessage);
      setWriteResult(null);
      
      // Text-to-Speech for error
      speakMessage(errorMessage);
    } finally {
      setIsWriting(false);
    }
  };

  const clearForm = () => {
    setTextToWrite('');
    setWriteResult(null);
    setError(null);
  };

  const loadSampleText = () => {
    const samples = [
      'Hello NFC World!',
      'Test Data 123',
      'Arduino Project',
      'Sensor #001',
      'User: John Doe',
      'ID: 12345',
      'Temperature: 25°C',
      'Device Status: OK',
      'Sample Text Data'
    ];
    const randomSample = samples[Math.floor(Math.random() * samples.length)];
    setTextToWrite(randomSample);
  };

  const getCharacterCount = () => textToWrite.length;
  const getMaxCharacters = () => 48;
  const getRemainingCharacters = () => getMaxCharacters() - getCharacterCount();

  // Test speech function
  const testSpeech = () => {
    speakMessage('Text to speech is working correctly');
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center">
          ✏️ NFC Text Writer
        </h2>
        <div className="flex space-x-2">
          <button
            onClick={loadSampleText}
            className="px-3 py-1 text-sm border border-gray-300 rounded-md text-gray-600 hover:bg-gray-50"
          >
            Load Sample
          </button>
          <button
            onClick={testSpeech}
            className="px-3 py-1 text-sm border border-blue-300 rounded-md text-blue-600 hover:bg-blue-50"
            title="Test Text-to-Speech"
          >
            🔊 Test Speech
          </button>
        </div>
      </div>

      {/* Card Status */}
      <div className="mb-4">
        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
          cardPresent 
            ? 'bg-green-100 text-green-800' 
            : 'bg-gray-100 text-gray-600'
        }`}>
          <div className={`w-2 h-2 rounded-full mr-2 ${
            cardPresent ? 'bg-green-500' : 'bg-gray-400'
          }`}></div>
          {cardPresent ? 'Card Present' : 'No Card'}
        </div>
      </div>

      {/* Text Input */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Text to Write:
        </label>
        <div className="relative">
          <textarea
            value={textToWrite}
            onChange={(e) => setTextToWrite(e.target.value)}
            className={`w-full px-3 py-2 border rounded-md resize-none ${
              validation.valid
                ? 'border-gray-300 focus:ring-2 focus:ring-red-400 focus:border-red-400'
                : 'border-red-300 focus:ring-2 focus:ring-red-500 focus:border-red-500'
            }`}
            rows="4"
            placeholder="Enter text to write to sector 1 (max 48 characters)..."
            maxLength={48}
          />
        </div>
        
        {/* Character Counter */}
        <div className="flex justify-between items-center mt-1">
          <div className={`text-xs ${
            validation.valid ? 'text-gray-500' : 'text-red-500'
          }`}>
            {!validation.valid && validation.error}
          </div>
          <div className={`text-xs ${
            getRemainingCharacters() < 10 ? 'text-orange-500' : 'text-gray-500'
          }`}>
            {getCharacterCount()}/{getMaxCharacters()} characters
            {getRemainingCharacters() > 0 && ` (${getRemainingCharacters()} remaining)`}
          </div>
        </div>
      </div>

      {/* Write Controls */}
      <div className="mb-4">
        <div className="flex space-x-2">
          <button
            onClick={writeSector1}
            disabled={isWriting || !cardPresent || !validation.valid || !textToWrite.trim()}
            className={`px-4 py-2 rounded-md font-medium ${
              isWriting || !cardPresent || !validation.valid || !textToWrite.trim()
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'text-white hover:opacity-90'
            }`}
            style={{ backgroundColor: isWriting || !cardPresent || !validation.valid || !textToWrite.trim() ? '' : '#d35c57' }}
          >
            {isWriting ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Writing...
              </span>
            ) : (
              'Write to NFC Card'
            )}
          </button>

          <button
            onClick={clearForm}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Write Error</h3>
              <div className="mt-1 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      {/* Write Success */}
      {writeResult && (
        <div className="mb-4 p-3 border rounded-md" style={{ backgroundColor: '#f8f9fa', borderColor: '#d35c57' }}>
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5" style={{ color: '#d35c57' }} viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium flex items-center" style={{ color: '#d35c57' }}>
                Write Successful 
                <span className="ml-2 text-lg">🔊</span>
              </h3>
              <div className="mt-1 text-sm text-gray-700">
                <p>{writeResult.message}</p>
                <p className="mt-1">
                  <span className="font-medium">Written:</span> "{writeResult.textWritten}"
                </p>
                <p className="flex items-center mt-1">
                  <span className="font-medium mr-2">Verification:</span>
                  {writeResult.verified ? (
                    <span className="flex items-center" style={{ color: '#d35c57' }}>
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Verified
                    </span>
                  ) : (
                    <span className="text-orange-600 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      Not verified
                    </span>
                  )}
                </p>
                <div className="mt-2 text-xs text-gray-600">
                  Written at: {new Date(writeResult.timestamp).toLocaleString()}
                </div>
                <div className="mt-1 text-xs text-blue-600 flex items-center">
                  🔊 Status announced via text-to-speech
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Section */}
      {textToWrite && (
        <div className="mb-4 p-3 border rounded-md" style={{ backgroundColor: '#fff5f5', borderColor: '#fed7d7' }}>
          <h4 className="text-sm font-medium mb-2" style={{ color: '#d35c57' }}>Preview</h4>
          <div className="text-sm text-gray-700">
            <p><span className="font-medium">Text:</span> "{textToWrite}"</p>
            <p><span className="font-medium">Length:</span> {textToWrite.length} bytes</p>
            <p><span className="font-medium">Hex:</span> {window.nfcUtils?.textToHex(textToWrite) || 'N/A'}</p>
          </div>
        </div>
      )}

      {/* Text-to-Speech Info */}
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
        <h4 className="text-sm font-medium text-blue-800 mb-1">🔊 Text-to-Speech Features:</h4>
        <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
          <li>Success messages are automatically announced</li>
          <li>Error messages are spoken aloud</li>
          <li>Click "Test Speech" button to verify audio is working</li>
          <li>Make sure your device volume is up</li>
        </ul>
      </div>

      {/* Help Text */}
      <div className="text-sm text-gray-600 bg-orange-50 border border-orange-200 rounded-md p-3">
        <p className="font-medium text-orange-800 mb-1">⚠️ Important Notes:</p>
        <ul className="list-disc list-inside space-y-1 text-orange-700">
          <li>Enter any text you want to write to the NFC card</li>
          <li>Writing will overwrite existing data in sector 1</li>
          <li>Maximum text length is 48 characters</li>
          <li>Place card on reader before writing</li>
          <li>Keep card stable during write operation</li>
          <li>Authentication is automatic using common keys</li>
          <li>Success/error messages will be spoken aloud</li>
        </ul>
      </div>
    </div>
  );
};

export default Sector1Writer;