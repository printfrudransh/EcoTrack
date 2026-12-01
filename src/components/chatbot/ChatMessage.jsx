import React from 'react';
import EcoBotMascot from './EcoBotMascot';
import RecyclingBinsVisual from './RecyclingBinsVisual';
import { ArrowRight } from 'lucide-react';

/**
 * ChatMessage Component
 *
 * Renders individual user messages and assistant responses
 * with rich formatting matching Panels 1-5 of the reference design.
 */
export default function ChatMessage({
  message,
  isDarkMode = false,
  onNavigateAction,
}) {
  const isUser = message.sender === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end my-2">
        <div
          className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-tr-xs text-xs sm:text-[13px] font-medium leading-relaxed shadow-xs transition-colors ${
            isDarkMode
              ? 'bg-[#0284C7]/30 text-[#E0F2FE] border border-[#0284C7]/50'
              : 'bg-[#DDF4FF] text-[#0369A1] border border-[#BAE6FD]'
          }`}
        >
          {message.text}
        </div>
      </div>
    );
  }

  // EcoBot Assistant Message
  return (
    <div className="flex items-start gap-2 sm:gap-2.5 my-2.5">
      {/* Bot Avatar */}
      <div className="flex-shrink-0 pt-0.5">
        <div
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center p-0.5 shadow-xs border ${
            isDarkMode
              ? 'bg-[#0D241B] border-[#183B2E]'
              : 'bg-[#EAF8EC] border-[#C6EED0]'
          }`}
        >
          <EcoBotMascot size={22} expression="friendly" />
        </div>
      </div>

      {/* Message Bubble Card */}
      <div
        className={`flex-1 max-w-[88%] sm:max-w-[86%] rounded-2xl rounded-tl-xs p-3.5 text-xs sm:text-[13px] leading-relaxed shadow-xs border transition-colors ${
          isDarkMode
            ? 'bg-[#122E23] border-[#1E4336] text-[#E2E8F0]'
            : 'bg-white border-[#E5E9E5] text-[#1E293B]'
        }`}
      >
        {/* Header Icon / Badge if provided */}
        {message.icon && !message.text && (
          <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-gray-100 dark:border-[#1E4336]">
            <span className="text-base">{message.icon}</span>
            {message.title && (
              <span className={`font-bold text-xs tracking-tight ${
                isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
              }`}>
                {message.title}
              </span>
            )}
          </div>
        )}

        {/* 1. Simple text (e.g. Welcome Message) */}
        {message.text && (
          <div className="whitespace-pre-line text-xs sm:text-[13px] leading-relaxed">
            {message.text}
          </div>
        )}

        {/* 2. Structured Intro text */}
        {message.intro && (
          <p className="font-medium mb-2 leading-relaxed">
            {message.intro}
          </p>
        )}

        {/* 3. Highlight Advice Box (Panel 2 Match: "Switch off unused lights...") */}
        {message.highlightCard && (
          <div
            className={`my-2.5 p-3 rounded-xl border text-center transition-colors ${
              isDarkMode
                ? 'bg-[#16382B] border-[#22C55E]/40 text-[#ECFDF5]'
                : 'bg-[#F0FDF4] border-[#86EFAC]/70 text-[#0F392B]'
            }`}
          >
            <p className={`font-bold text-xs sm:text-[13px] ${
              isDarkMode ? 'text-[#4ADE80]' : 'text-[#15803D]'
            }`}>
              {message.highlightCard.headline}
            </p>
            {message.highlightCard.caption && (
              <p className="text-[11px] text-gray-500 dark:text-gray-300 mt-1 leading-snug">
                {message.highlightCard.caption}
              </p>
            )}
          </div>
        )}

        {/* 4. Numbered Steps (Panel 3 Match: ① ② ③ ④ ⑤) */}
        {message.steps && (
          <div className="space-y-1.5 my-2.5">
            {message.steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs leading-snug">
                <span
                  className={`flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isDarkMode
                      ? 'bg-[#22C55E]/20 text-[#4ADE80]'
                      : 'bg-[#16A34A]/15 text-[#16A34A]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="flex-1 font-normal text-gray-700 dark:text-gray-200">
                  {step}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 5. Sub-heading for details (e.g. Panel 4 "Campaigns include:") */}
        {message.detailsHeading && (
          <p className="text-xs font-semibold mt-2 mb-1.5 text-gray-800 dark:text-gray-200">
            {message.detailsHeading}
          </p>
        )}

        {/* 6. Bullet Points (Panels 1, 4, 5) */}
        {message.bullets && (
          <ul className="space-y-1.5 my-2">
            {message.bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs leading-snug">
                <span className="text-[#16A34A] dark:text-[#4ADE80] font-bold leading-none mt-0.5">
                  •
                </span>
                <span className="flex-1 text-gray-700 dark:text-gray-200">
                  {bullet}
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* 7. Cute Recycling Bins (Panel 1 Match) */}
        {message.showRecyclingBins && <RecyclingBinsVisual />}

        {/* 8. Footer explanation */}
        {message.footer && (
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2.5 leading-snug border-t border-gray-100 dark:border-[#1E4336] pt-2">
            {message.footer}
          </p>
        )}

        {/* 9. Navigation Action Button (Panels 3, 4, 5 match) */}
        {message.action && (
          <button
            type="button"
            onClick={() => onNavigateAction?.(message.action.target)}
            className="w-full mt-3 py-2 px-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs tracking-wide flex items-center justify-center gap-1.5 shadow-xs hover:shadow-md transition-all cursor-pointer active:scale-[0.98]"
          >
            <span>{message.action.label}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
