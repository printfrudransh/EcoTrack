import React, { useState } from 'react';
import { SendHorizontal } from 'lucide-react';

/**
 * ChatInput Component
 *
 * Bottom chat input bar with "Type your question..." placeholder,
 * send button with arrow icon, enter key handler, and empty validation.
 */
export default function ChatInput({
  onSendMessage,
  disabled = false,
  isDarkMode = false,
}) {
  const [inputText, setInputText] = useState('');

  const handleSubmit = (e) => {
    e?.preventDefault();
    const clean = inputText.trim();
    if (!clean || disabled) return;
    onSendMessage(clean);
    setInputText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`p-3 sm:p-3.5 border-t transition-colors ${
        isDarkMode
          ? 'bg-[#0B1E16] border-[#183B2E]'
          : 'bg-[#F8FAF8] border-[#E5E9E5]'
      }`}
    >
      <div
        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border transition-all ${
          isDarkMode
            ? 'bg-[#122E23] border-[#1E4336] focus-within:border-[#22C55E]/60 focus-within:ring-1 focus-within:ring-[#22C55E]/40'
            : 'bg-white border-[#E2E8F0] focus-within:border-[#16A34A]/50 focus-within:ring-1 focus-within:ring-[#16A34A]/30 shadow-xs'
        }`}
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Type your question..."
          aria-label="Ask EcoBot a question"
          className={`flex-1 bg-transparent py-1.5 text-xs sm:text-[13px] outline-none font-medium placeholder:font-normal transition-colors ${
            isDarkMode
              ? 'text-[#ECFDF5] placeholder:text-[#64748B]'
              : 'text-[#1E293B] placeholder:text-gray-400'
          }`}
        />

        {/* Circular Send Button with Arrow Icon */}
        <button
          type="submit"
          disabled={!inputText.trim() || disabled}
          aria-label="Send message"
          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all cursor-pointer ${
            inputText.trim() && !disabled
              ? 'bg-[#16A34A] hover:bg-[#15803D] text-white shadow-xs hover:scale-105 active:scale-95'
              : 'bg-gray-200 dark:bg-gray-700/60 text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-60'
          }`}
        >
          <SendHorizontal className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}
