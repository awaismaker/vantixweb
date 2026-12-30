'use client';

import React, { useState, useEffect, useRef } from 'react';

/**
 * Minimal structural types for the Web Speech API. It is not in lib.dom for
 * the browsers we support (notably Safari's `webkitSpeechRecognition`), so
 * casting the window to `any` was the previous workaround — this describes the
 * handful of members actually used instead.
 */
type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export default function AIVoiceWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [, setIsSpeaking] = useState(false);
  const [statusText, setStatusText] = useState('Ready to Talk');
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hello! I am Vantix Web\'s AI assistant. Tap the mic or ask a question about our website packages!' }
  ]);
  const [textInput, setTextInput] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const speechWindow = window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
      };
      const SpeechRecognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recog = new SpeechRecognition();
        recog.continuous = false;
        recog.lang = 'en-US';

        recog.onstart = () => {
          setIsListening(true);
          setStatusText('Listening...');
        };

        recog.onresult = (event: SpeechRecognitionEventLike) => {
          const transcript = event.results[0]?.[0]?.transcript ?? '';
          handleUserUtterance(transcript);
        };

        recog.onend = () => {
          setIsListening(false);
          setStatusText('Ready to Talk');
        };

        recognitionRef.current = recog;
      }
    }
  }, []);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => {
      setIsSpeaking(true);
      setStatusText('Speaking...');
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setStatusText('Ready to Talk');
    };

    window.speechSynthesis.speak(utterance);
  };

  const generateResponse = (input: string) => {
    const q = input.toLowerCase();

    if (q.includes('price') || q.includes('cost') || q.includes('package') || q.includes('starter') || q.includes('new website')) {
      return "For 1 year of hosting and 1 year of domain, our Starter package is PKR 22,000, Premium is PKR 23,000, Business is PKR 35,000, and Unlimited is PKR 52,500. You can extend hosting up to 4 years and domain up to 10 years. Which plan would you like to explore?";
    }

    if (q.includes('2 year') || q.includes('2 years')) {
      return "With 2 years of hosting and 2 years of domain: Starter is PKR 30,000, Premium is PKR 35,500, Business is PKR 54,500, and Unlimited is PKR 80,000.";
    }

    if (q.includes('redesign')) {
      return "Our website redesign packages start at PKR 85,000 for Redesign Starter, PKR 150,000 for Business, and PKR 210,000 for Premium. Do you have an existing site URL?";
    }

    return "Vantix Web offers custom AI-powered web design packages starting at PKR 22,000. Would you like to know more about our 1, 2, or 4-year hosting and 1, 2, 3, 5, or 10-year domain plans?";
  };

  const handleUserUtterance = (userText: string) => {
    if (!userText.trim()) return;
    setMessages((prev) => [...prev, { role: 'user', text: userText }]);
    setStatusText('Thinking...');

    setTimeout(() => {
      const response = generateResponse(userText);
      setMessages((prev) => [...prev, { role: 'ai', text: response }]);
      speakText(response);
    }, 300);
  };

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported on this browser.");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      recognitionRef.current.start();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end font-sans">
      {isOpen && (
        <div className="w-[330px] sm:w-[350px] h-[400px] max-h-[65vh] rounded-2xl bg-slate-950/95 backdrop-blur-md border border-orange-500/20 shadow-2xl flex flex-col overflow-hidden mb-3 transition-all">
          {/* Header */}
          <div className="p-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-white shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <div>
                <h4 className="text-xs font-bold text-slate-100">Vantix Voice Agent</h4>
                <p className="text-[10px] text-slate-400">{statusText}</p>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)} 
              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-xs"
            >
              ✕
            </button>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs text-slate-200 bg-slate-950/40">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-2.5 rounded-2xl max-w-[85%] leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-tr-none shadow-md shadow-orange-600/20' 
                    : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* Input & Mic Controls */}
          <div className="p-2.5 bg-slate-900/90 border-t border-slate-800 flex items-center gap-2 shrink-0">
            <button 
              onClick={toggleMic} 
              className={`w-8 h-8 rounded-xl text-white flex items-center justify-center transition-all shrink-0 ${
                isListening ? 'bg-rose-600 animate-pulse ring-2 ring-rose-400' : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700'
              }`}
            >
              🎤
            </button>
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (handleUserUtterance(textInput), setTextInput(''))}
              placeholder="Type or speak..."
              className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
            <button 
              onClick={() => (handleUserUtterance(textInput), setTextInput(''))}
              className="w-7 h-7 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center text-xs shrink-0"
            >
              ➔
            </button>
          </div>
        </div>
      )}

      {/* Floating Widget Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 rounded-full bg-gradient-to-tr from-orange-600 via-orange-500 to-amber-500 hover:scale-105 transition-all duration-300 shadow-lg shadow-orange-600/30 border border-orange-400/30 flex items-center justify-center text-white text-lg"
      >
        💬
      </button>
    </div>
  );
}