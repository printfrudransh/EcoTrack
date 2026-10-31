import React, { useState } from 'react';
import EcoBotMascot from './EcoBotMascot';
import ChatWindow from './ChatWindow';

/**
 * EcoBot Floating Component
 *
 * Provides the circular floating mascot launcher at the bottom-right
 * of the viewport with the "Ask EcoBot" pill badge and manages
 * chat window open / minimized state.
 */
export default function EcoBot({
  isDarkMode = false,
  onNavigateAction,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [showBadge, setShowBadge] = useState(true);

  const handleOpenChat = () => {
    setIsOpen(true);
    setShowBadge(false);
  };

  const handleCloseChat = () => {
    setIsOpen(false);
  };

  const handleMinimizeChat = () => {
    setIsOpen(false);
    setShowBadge(true);
  };

  return (
    <>
      {/* 1. Floating Chat Window */}
      <ChatWindow
        isOpen={isOpen}
        onClose={handleCloseChat}
        onMinimize={handleMinimizeChat}
        isDarkMode={isDarkMode}
        onNavigateAction={(target) => {
          onNavigateAction?.(target);
        }}
      />

      {/* 2. Floating Circular Launcher Button & "Ask EcoBot" Badge */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end select-none">
          {/* Tooltip / Speech Pill Badge matching reference design */}
          {showBadge && (
            <div className="mb-2 relative animate-bounce [animation-duration:3s]">
              <div
                className={`px-3 py-1.5 rounded-full text-xs font-bold tracking-tight shadow-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0D241B] text-[#86EFAC] border border-[#1E4336]'
                    : 'bg-[#0F392B] text-white border border-[#16A34A]/30'
                }`}
                onClick={handleOpenChat}
              >
                <span>Ask EcoBot</span>
                <span className="text-[10px]">🌱</span>
              </div>
              {/* Little downward arrow pointer */}
              <div
                className={`w-2 h-2 rotate-45 absolute -bottom-1 right-5 ${
                  isDarkMode ? 'bg-[#0D241B]' : 'bg-[#0F392B]'
                }`}
              />
            </div>
          )}

          {/* Circular Button */}
          <button
            type="button"
            onClick={handleOpenChat}
            aria-label="Open EcoBot Sustainability Assistant"
            className="w-14 h-14 sm:w-15 sm:h-15 rounded-full bg-gradient-to-br from-[#22C55E] via-[#16A34A] to-[#15803D] text-white shadow-[0_6px_20px_rgba(22,163,74,0.45)] hover:shadow-[0_8px_26px_rgba(22,163,74,0.65)] hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center cursor-pointer border-2 border-white/30 dark:border-white/20 group"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 transition-transform group-hover:scale-110">
              <EcoBotMascot size={38} expression="friendly" />
            </div>
          </button>
        </div>
      )}
    </>
  );
}
