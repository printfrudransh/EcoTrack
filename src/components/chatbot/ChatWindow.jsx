import React, { useRef, useEffect, useState } from 'react';
import { Minus, X, MoreVertical, Trash2 } from 'lucide-react';
import EcoBotMascot from './EcoBotMascot';
import ChatMessage from './ChatMessage';
import SuggestedQuestions from './SuggestedQuestions';
import ChatInput from './ChatInput';
import { WELCOME_MESSAGE, getBotResponse } from './chatbotResponses';

/**
 * ChatWindow Component
 *
 * Floating rounded chat window with header, message feed,
 * suggested question cards, typing indicator, clear chat popover,
 * and responsive light/dark styling matching reference designs.
 */
export default function ChatWindow({
  isOpen,
  onClose,
  onMinimize,
  isDarkMode = false,
  onNavigateAction,
}) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [isThinking, setIsThinking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isCleared, setIsCleared] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = (behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking, isCleared]);

  // Handle user sending a question
  const handleSendMessage = (text) => {
    if (!text || isThinking) return;

    // If chat was in cleared state, reset first
    if (isCleared) {
      setIsCleared(false);
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    // Simulate natural thinking delay (350ms - 550ms)
    setTimeout(() => {
      const responseData = getBotResponse(text);
      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        ...responseData,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsThinking(false);
    }, 450);
  };

  // Handle clear chat (Panel 6 Match)
  const handleClearChat = () => {
    setMenuOpen(false);
    setIsCleared(true);
  };

  // Reset after clear chat "Got it" button
  const handleResetChat = () => {
    setIsCleared(false);
    setMessages([WELCOME_MESSAGE]);
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-32px)] sm:w-[390px] md:w-[410px] h-[560px] max-h-[82vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border transition-all duration-200 select-none ${
        isDarkMode
          ? 'bg-[#0A1B14] border-[#183B2E] text-[#E2E8F0] shadow-[0_15px_40px_rgba(0,0,0,0.6)]'
          : 'bg-[#F4F7F4] border-[#D1E0D4] text-[#1E293B] shadow-[0_15px_40px_rgba(15,57,43,0.18)]'
      }`}
      role="dialog"
      aria-label="EcoBot Chat Window"
    >
      {/* 1. Header */}
      <div
        className={`px-4 py-3 sm:px-4.5 sm:py-3.5 border-b flex items-center justify-between relative z-20 transition-colors ${
          isDarkMode
            ? 'bg-[#0D241B] border-[#183B2E]'
            : 'bg-white/90 border-[#E2ECE3] backdrop-blur-md'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center p-0.5 border ${
              isDarkMode
                ? 'bg-[#122E23] border-[#1E4336]'
                : 'bg-[#EAF8EC] border-[#C6EED0]'
            }`}
          >
            <EcoBotMascot size={26} expression="friendly" />
          </div>
          <div className="leading-tight">
            <h2
              className={`font-extrabold text-sm sm:text-base font-['Outfit'] tracking-tight ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}
            >
              EcoBot
            </h2>
            <p className="text-[11px] font-medium text-gray-500 dark:text-[#86EFAC]/70">
              Your Sustainability Assistant
            </p>
          </div>
        </div>

        {/* Action Buttons: Minimize, Menu, Close */}
        <div className="flex items-center gap-1 relative">
          <button
            type="button"
            onClick={onMinimize}
            className={`p-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#16382B] transition-colors cursor-pointer`}
            title="Minimize chat"
            aria-label="Minimize chat"
          >
            <Minus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`p-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#16382B] transition-colors cursor-pointer`}
            title="Chat options"
            aria-label="Chat options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#16382B] transition-colors cursor-pointer`}
            title="Close chat"
            aria-label="Close chat"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Popover Menu (Panel 6 Match: Clear Chat & Close) */}
          {menuOpen && (
            <div
              className={`absolute right-0 top-10 w-36 rounded-xl border shadow-lg py-1 z-30 animate-in fade-in zoom-in-95 duration-100 ${
                isDarkMode
                  ? 'bg-[#122E23] border-[#1E4336] text-gray-200'
                  : 'bg-white border-gray-200 text-gray-700'
              }`}
            >
              <button
                type="button"
                onClick={handleClearChat}
                className="w-full px-3 py-2 text-xs font-medium flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Clear chat</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onClose();
                }}
                className="w-full px-3 py-2 text-xs font-medium flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-[#16382B] cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5 text-gray-400" />
                <span>Close</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Messages Canvas */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 relative z-10 space-y-2">
        {/* Subtle Botanical Corner Foliage Graphics */}
        <div className="absolute top-0 left-0 w-24 h-24 pointer-events-none opacity-20 dark:opacity-10 overflow-hidden">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full text-[#16A34A]">
            <path d="M0 0 C30 10 50 30 60 60 C40 50 20 30 0 0 Z" fill="currentColor" />
            <path d="M10 0 C40 25 55 50 70 90 C50 65 30 35 10 0 Z" fill="currentColor" opacity="0.6" />
          </svg>
        </div>

        <div className="absolute bottom-4 right-0 w-28 h-28 pointer-events-none opacity-20 dark:opacity-10 overflow-hidden">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full text-[#16A34A]">
            <path d="M100 100 C70 90 50 70 40 40 C60 50 80 70 100 100 Z" fill="currentColor" />
            <path d="M90 100 C60 75 45 50 30 10 C50 35 70 65 90 100 Z" fill="currentColor" opacity="0.6" />
          </svg>
        </div>

        {/* Condition A: Cleared Chat State (Panel 6 Match) */}
        {isCleared ? (
          <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-6 my-auto">
            <div className="w-20 h-20 mb-4 animate-bounce duration-1000">
              <EcoBotMascot size={80} expression="friendly" />
            </div>
            <h3
              className={`text-lg font-bold font-['Outfit'] mb-1.5 ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}
            >
              Chat cleared!
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-[240px] mb-5 leading-relaxed">
              You can start a new conversation with EcoBot anytime.
            </p>
            <button
              type="button"
              onClick={handleResetChat}
              className="px-6 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold tracking-wide shadow-md transition-all cursor-pointer active:scale-95"
            >
              Got it
            </button>
          </div>
        ) : (
          /* Condition B: Active Conversation */
          <>
            {/* Render Messages */}
            {messages.map((msg, index) => (
              <React.Fragment key={msg.id || index}>
                <ChatMessage
                  message={msg}
                  isDarkMode={isDarkMode}
                  onNavigateAction={(target) => {
                    onNavigateAction?.(target);
                  }}
                />

                {/* Show Suggested Questions right below welcome message */}
                {index === 0 && messages.length === 1 && (
                  <SuggestedQuestions
                    onSelectQuestion={handleSendMessage}
                    isDarkMode={isDarkMode}
                  />
                )}
              </React.Fragment>
            ))}

            {/* Typing Indicator */}
            {isThinking && (
              <div className="flex items-start gap-2 my-2 animate-in fade-in duration-200">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center p-0.5 border ${
                    isDarkMode
                      ? 'bg-[#0D241B] border-[#183B2E]'
                      : 'bg-[#EAF8EC] border-[#C6EED0]'
                  }`}
                >
                  <EcoBotMascot size={20} expression="thinking" />
                </div>
                <div
                  className={`px-3 py-2 rounded-2xl rounded-tl-xs border text-xs flex items-center gap-2 ${
                    isDarkMode
                      ? 'bg-[#122E23] border-[#1E4336] text-[#A7F3D0]'
                      : 'bg-white border-[#E5E9E5] text-[#15803D]'
                  }`}
                >
                  <span className="font-medium text-[11px]">EcoBot is thinking</span>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-bounce" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* 3. Bottom Input Bar */}
      {!isCleared && (
        <ChatInput
          onSendMessage={handleSendMessage}
          disabled={isThinking}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
}
