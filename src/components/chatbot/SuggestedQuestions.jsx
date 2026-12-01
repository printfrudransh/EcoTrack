import React from 'react';
import { SUGGESTED_QUESTIONS } from './chatbotResponses';

/**
 * SuggestedQuestions Component
 *
 * Renders the 2-column grid of 8 clickable suggested questions
 * as seen in the reference image under "Try asking about...".
 */
export default function SuggestedQuestions({ onSelectQuestion, isDarkMode = false }) {
  return (
    <div className="mt-4 w-full">
      <div className="flex items-center gap-1.5 mb-2.5 px-0.5">
        <h3
          className={`text-xs sm:text-sm font-bold tracking-tight ${
            isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
          }`}
        >
          Try asking about...
        </h3>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {SUGGESTED_QUESTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectQuestion(item.text)}
            className={`w-full flex items-center gap-2 p-2.5 sm:py-2.5 sm:px-3 rounded-xl border text-left text-xs font-medium transition-all duration-150 cursor-pointer text-balance group ${
              isDarkMode
                ? 'bg-[#122E23] border-[#1E4336] text-[#E2E8F0] hover:bg-[#16382B] hover:border-[#22C55E]/60 hover:text-white shadow-xs'
                : 'bg-white border-[#E2E8F0] text-[#334155] hover:bg-[#F0FDF4] hover:border-[#22C55E]/50 hover:text-[#15803D] shadow-xs'
            }`}
          >
            <span className="text-sm flex-shrink-0 transition-transform group-hover:scale-110">
              {item.icon}
            </span>
            <span className="truncate leading-tight font-medium">
              {item.text}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
