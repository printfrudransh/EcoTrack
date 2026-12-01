import React from 'react';

/**
 * CampusBannerIllustration: Vector artwork showing rolling green hills, 
 * campus building with solar panels, and lush trees in the top-right header background.
 */
export default function CampusBannerIllustration({ className = '' }) {
  return (
    <div className={`pointer-events-none select-none overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 650 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMaxYMid slice"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6F8EC" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#F3F8F0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A7DAB1" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#D4ECD8" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#76C488" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#A8E2B6" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="hillFore" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#48A85E" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#78CA8C" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="solarGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id="sunGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Subtle Warm Sun Glow */}
        <circle cx="530" cy="40" r="50" fill="url(#sunGrad)" />

        {/* Back Rolling Hills */}
        <path
          d="M 120,160 Q 240,65 380,95 T 650,75 L 650,160 Z"
          fill="url(#hillBack)"
        />

        {/* Mid Hills */}
        <path
          d="M 210,160 Q 320,80 430,110 T 650,90 L 650,160 Z"
          fill="url(#hillMid)"
        />

        {/* Campus Building with Solar Panels */}
        <g transform="translate(435, 68)">
          {/* Main Hall */}
          <rect x="25" y="18" width="85" height="58" rx="2" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="52" y="10" width="32" height="66" rx="2" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          
          {/* Windows Grid */}
          <rect x="30" y="24" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="41" y="24" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="30" y="38" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="41" y="38" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />

          <rect x="57" y="18" width="8" height="10" rx="1" fill="#38BDF8" opacity="0.9" />
          <rect x="71" y="18" width="8" height="10" rx="1" fill="#38BDF8" opacity="0.9" />
          <rect x="57" y="34" width="8" height="10" rx="1" fill="#38BDF8" opacity="0.9" />
          <rect x="71" y="34" width="8" height="10" rx="1" fill="#38BDF8" opacity="0.9" />

          <rect x="88" y="24" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="99" y="24" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="88" y="38" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="99" y="38" width="7" height="9" rx="1" fill="#38BDF8" opacity="0.85" />

          {/* Entrance Door */}
          <rect x="62" y="56" width="12" height="20" rx="1" fill="#0F766E" />

          {/* Roof-top Solar Panels */}
          <polygon points="54,10 82,10 88,3 60,3" fill="url(#solarGrad)" stroke="#0369A1" strokeWidth="0.8" />
          <line x1="68" y1="3" x2="64" y2="10" stroke="#E0F2FE" strokeWidth="0.7" />
          <line x1="78" y1="3" x2="74" y2="10" stroke="#E0F2FE" strokeWidth="0.7" />

          {/* Clock Tower spire */}
          <polygon points="68, -4 65, 3 71, 3" fill="#0D9488" />
        </g>

        {/* Foreground Trees and Foliage */}
        <g transform="translate(370, 75)">
          {/* Big Forest Tree */}
          <rect x="18" y="42" width="6" height="25" rx="2" fill="#78350F" />
          <circle cx="21" cy="30" r="24" fill="#15803D" />
          <circle cx="14" cy="24" r="18" fill="#16A34A" />
          <circle cx="28" cy="22" r="16" fill="#22C55E" />
          <circle cx="21" cy="18" r="14" fill="#4ADE80" opacity="0.9" />
        </g>

        <g transform="translate(565, 82)">
          {/* Campus Shade Trees */}
          <rect x="16" y="35" width="5" height="22" rx="2" fill="#78350F" />
          <circle cx="18" cy="26" r="20" fill="#166534" />
          <circle cx="25" cy="20" r="15" fill="#15803D" />
          <circle cx="12" cy="18" r="14" fill="#22C55E" />
        </g>

        {/* Lush Foreground Ridge */}
        <path
          d="M 0,160 Q 220,118 410,132 T 650,115 L 650,160 Z"
          fill="url(#hillFore)"
        />

        {/* Little Pine / Native Sapling along ridge */}
        <g transform="translate(330, 112)">
          <polygon points="12,0 3,18 21,18" fill="#14532D" />
          <polygon points="12,-6 5,8 19,8" fill="#166534" />
          <polygon points="12,-12 7,0 17,0" fill="#15803D" />
          <rect x="10" y="18" width="4" height="6" fill="#78350F" />
        </g>

        <g transform="translate(605, 110)">
          <polygon points="10,0 2,16 18,16" fill="#14532D" />
          <polygon points="10,-6 4,8 16,8" fill="#166534" />
          <rect x="9" y="16" width="3" height="6" fill="#78350F" />
        </g>

        {/* Delicate floating leaf accents */}
        <path d="M 620,30 Q 625,25 632,28 Q 635,35 628,38 Z" fill="#65C943" opacity="0.8" />
        <path d="M 590,45 Q 594,40 600,43 Q 603,49 597,51 Z" fill="#22C55E" opacity="0.7" />
      </svg>
    </div>
  );
}
