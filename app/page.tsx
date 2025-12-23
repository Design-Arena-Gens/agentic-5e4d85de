'use client';

import { useState, useEffect, useRef } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface UserPreferences {
  speakingStyle: string[];
  commonCommands: string[];
  lastInteraction: Date | null;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>({
    speakingStyle: [],
    commonCommands: [],
    lastInteraction: null
  });
  const [showWelcome, setShowWelcome] = useState(true);

  const recognitionRef = useRef<any>(null);
  const synthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    // Initialize speech recognition
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-IN'; // English-India for bilingual support

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        if (finalTranscript) {
          setTranscript(finalTranscript);
          handleVoiceCommand(finalTranscript);
        } else {
          setTranscript(interimTranscript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    // Show welcome message on first load
    if (showWelcome) {
      const welcomeMsg = "Welcome. Your personal AI agent, created by you, is ready.";
      speak(welcomeMsg);
      setMessages([{
        role: 'assistant',
        content: welcomeMsg,
        timestamp: new Date()
      }]);
      setShowWelcome(false);
    }

    // Load preferences from localStorage
    const savedPrefs = localStorage.getItem('userPreferences');
    if (savedPrefs) {
      setPreferences(JSON.parse(savedPrefs));
    }
  }, []);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.lang = 'en-IN';

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      synthesisRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    }
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setTranscript('');
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleVoiceCommand = async (command: string) => {
    setIsListening(false);
    setIsProcessing(true);

    const userMessage: Message = {
      role: 'user',
      content: command,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);

    // Update preferences with speaking style
    const updatedPrefs = {
      ...preferences,
      speakingStyle: [...new Set([...preferences.speakingStyle, command])].slice(-50),
      lastInteraction: new Date()
    };
    setPreferences(updatedPrefs);
    localStorage.setItem('userPreferences', JSON.stringify(updatedPrefs));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: command,
          preferences: updatedPrefs,
          conversationHistory: messages.slice(-10)
        })
      });

      const data = await response.json();

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
      speak(data.response);
    } catch (error) {
      const errorMessage = "I encountered an error processing your request. Please try again.";
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: errorMessage,
        timestamp: new Date()
      }]);
      speak(errorMessage);
    } finally {
      setIsProcessing(false);
      setTranscript('');
    }
  };

  const handleTextSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (transcript.trim()) {
      handleVoiceCommand(transcript);
    }
  };

  const createFile = (filename: string, content: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-purple-400 to-pink-600 text-transparent bg-clip-text">
            Somil's Personal AI Agent
          </h1>
          <p className="text-gray-400 text-sm">
            Created by Somil | Private & Personal | Voice-Controlled Intelligence
          </p>
          <div className="mt-4 inline-block bg-purple-900/30 px-4 py-2 rounded-full border border-purple-500/30">
            <p className="text-purple-300 text-xs">
              🔒 This is a private agent owned by Somil
            </p>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="flex justify-center gap-4 mb-6">
          <div className={`px-4 py-2 rounded-full text-sm ${isListening ? 'bg-red-500/20 border border-red-500' : 'bg-gray-800/50 border border-gray-700'}`}>
            🎤 {isListening ? 'Listening...' : 'Ready'}
          </div>
          <div className={`px-4 py-2 rounded-full text-sm ${isSpeaking ? 'bg-blue-500/20 border border-blue-500' : 'bg-gray-800/50 border border-gray-700'}`}>
            🔊 {isSpeaking ? 'Speaking...' : 'Silent'}
          </div>
          <div className={`px-4 py-2 rounded-full text-sm ${isProcessing ? 'bg-yellow-500/20 border border-yellow-500' : 'bg-gray-800/50 border border-gray-700'}`}>
            ⚙️ {isProcessing ? 'Processing...' : 'Idle'}
          </div>
        </div>

        {/* Chat Interface */}
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl shadow-2xl border border-purple-500/20 mb-6 overflow-hidden">
          <div className="h-[500px] overflow-y-auto p-6 space-y-4">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-6 py-3 ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                    : 'bg-slate-700/50 text-gray-100 border border-purple-500/20'
                }`}>
                  <p className="text-sm font-medium mb-1">
                    {msg.role === 'user' ? 'You' : "Somil's AI Agent"}
                  </p>
                  <p className="leading-relaxed">{msg.content}</p>
                  <p className="text-xs opacity-60 mt-2">
                    {msg.timestamp.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Voice Control Panel */}
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl shadow-2xl border border-purple-500/20 p-6">
          <div className="flex flex-col items-center gap-4">
            {/* Voice Button */}
            <button
              onClick={isListening ? stopListening : startListening}
              disabled={isProcessing || isSpeaking}
              className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl transition-all duration-300 transform hover:scale-110 ${
                isListening
                  ? 'bg-red-500 animate-pulse shadow-lg shadow-red-500/50'
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:shadow-lg hover:shadow-purple-500/50'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isListening ? '🎤' : '🎙️'}
            </button>

            {/* Transcript Display */}
            {transcript && (
              <div className="w-full bg-slate-700/30 rounded-lg p-4 border border-purple-500/20">
                <p className="text-gray-300 text-center italic">"{transcript}"</p>
              </div>
            )}

            {/* Text Input Alternative */}
            <form onSubmit={handleTextSubmit} className="w-full flex gap-2">
              <input
                type="text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Or type your command here..."
                disabled={isProcessing || isSpeaking}
                className="flex-1 bg-slate-700/50 border border-purple-500/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!transcript.trim() || isProcessing || isSpeaking}
                className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 rounded-lg font-medium hover:shadow-lg hover:shadow-purple-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send
              </button>
            </form>

            <p className="text-xs text-gray-400 text-center">
              Click the microphone or type to interact with your personal AI agent
            </p>
          </div>
        </div>

        {/* Agent Info Footer */}
        <div className="mt-8 text-center text-sm text-gray-400">
          <p>✨ I am your personal AI agent, created by you.</p>
          <p className="mt-1">🛡️ This agent belongs only to you.</p>
          <p className="mt-1">🎯 Fully designed and created by Somil for personal use.</p>
        </div>
      </div>
    </main>
  );
}
