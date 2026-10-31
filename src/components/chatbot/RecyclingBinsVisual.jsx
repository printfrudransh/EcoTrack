import React from 'react';

/**
 * RecyclingBinsVisual Component
 *
 * Renders the 3 cute colored recycling bins (Green, Blue, Yellow)
 * as shown in Panel 1 of the reference image.
 */
export default function RecyclingBinsVisual() {
  const bins = [
    { color: 'green', topColor: '#15803D', bodyColor: '#22C55E', label: 'Compost & Organic', symbolColor: '#DCFCE7' },
    { color: 'blue', topColor: '#1D4ED8', bodyColor: '#3B82F6', label: 'Paper & Plastic', symbolColor: '#DBEAFE' },
    { color: 'yellow', topColor: '#D97706', bodyColor: '#F59E0B', label: 'Glass & Metal', symbolColor: '#FEF3C7' },
  ];

  return (
    <div className="mt-3.5 pt-2 border-t border-gray-100 dark:border-[#1E4336]">
      <div className="flex items-center justify-center gap-3 py-1">
        {bins.map((bin) => (
          <div key={bin.color} className="flex flex-col items-center">
            {/* Bin SVG */}
            <div className="w-12 h-14 relative drop-shadow-sm transition-transform hover:scale-105">
              <svg viewBox="0 0 48 56" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                {/* Bin Lid Handle */}
                <path d="M19 4 H29" stroke={bin.topColor} strokeWidth="3" strokeLinecap="round" />
                {/* Bin Lid */}
                <rect x="6" y="7" width="36" height="6" rx="3" fill={bin.topColor} />
                {/* Bin Body (Tapered Bucket) */}
                <path
                  d="M9 13 L12 50 C12.5 52.5 14.5 54 17 54 H31 C33.5 54 35.5 52.5 36 50 L39 13 Z"
                  fill={bin.bodyColor}
                />
                {/* Vertical Rib lines for texture */}
                <path d="M16 18 L18 47" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M24 18 L24 47" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M32 18 L30 47" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" />

                {/* Recycle Möbius loop icon */}
                <g transform="translate(18, 25) scale(0.55)" stroke={bin.symbolColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
                  <path d="M7 19 L11 13 L4 13" />
                  <path d="M11 13 L7 5" />
                  <path d="M17 5 L13 11 L20 11" />
                  <path d="M13 11 L17 19" />
                  <path d="M4 19 L8 19 L6 16" />
                </g>
              </svg>
            </div>
            <span className="text-[9px] font-semibold text-gray-500 dark:text-gray-400 mt-1 text-center max-w-[64px] leading-tight">
              {bin.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
