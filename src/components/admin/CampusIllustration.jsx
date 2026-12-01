import React from 'react';

export default function CampusIllustration() {
  return (
    <div className="w-full flex flex-col items-center px-4 pt-3 pb-4 pointer-events-none select-none">
      <svg
        viewBox="0 0 240 100"
        className="w-full h-auto overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="hillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E6B4A" />
            <stop offset="100%" stopColor="#0E3D29" />
          </linearGradient>
          <linearGradient id="treeGrad1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="treeGrad2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
          <linearGradient id="buildingGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id="roofGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#042F2E" />
          </linearGradient>
        </defs>

        {/* Rolling Hills Background */}
        <path
          d="M0 80 Q 60 55, 120 70 T 240 65 L 240 100 L 0 100 Z"
          fill="url(#hillGrad)"
          opacity="0.85"
        />

        {/* Background Trees Left */}
        <circle cx="20" cy="62" r="14" fill="#065F46" opacity="0.8" />
        <circle cx="36" cy="66" r="11" fill="#047857" opacity="0.8" />
        <circle cx="215" cy="60" r="15" fill="#065F46" opacity="0.8" />
        <circle cx="230" cy="65" r="12" fill="#047857" opacity="0.8" />

        {/* Campus Buildings Complex */}
        {/* Left Wing */}
        <rect x="70" y="48" width="28" height="32" rx="2" fill="url(#buildingGrad)" />
        <rect x="74" y="52" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="82" y="52" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="90" y="52" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="74" y="62" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="82" y="62" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="90" y="62" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="74" y="71" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="82" y="71" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="90" y="71" width="5" height="6" rx="1" fill="#0F766E" />

        {/* Central Hall / Tower */}
        <rect x="96" y="38" width="46" height="42" rx="2" fill="#FFFFFF" />
        {/* Gable Roof */}
        <polygon points="94,38 119,20 144,38" fill="url(#roofGrad)" />
        {/* Clock / Crest */}
        <circle cx="119" cy="30" r="4" fill="#F8FAFC" stroke="#0D9488" strokeWidth="1" />
        {/* Tower Windows */}
        <rect x="102" y="44" width="7" height="8" rx="1" fill="#0F766E" />
        <rect x="115" y="44" width="7" height="8" rx="1" fill="#0F766E" />
        <rect x="128" y="44" width="7" height="8" rx="1" fill="#0F766E" />
        <rect x="102" y="56" width="7" height="8" rx="1" fill="#0F766E" />
        <rect x="115" y="56" width="7" height="8" rx="1" fill="#0F766E" />
        <rect x="128" y="56" width="7" height="8" rx="1" fill="#0F766E" />
        {/* Entrance Portal */}
        <path d="M114 74 A 5 5 0 0 1 124 74 L 124 80 L 114 80 Z" fill="#042F2E" />

        {/* Right Wing */}
        <rect x="140" y="50" width="30" height="30" rx="2" fill="url(#buildingGrad)" />
        <rect x="145" y="54" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="153" y="54" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="161" y="54" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="145" y="64" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="153" y="64" width="5" height="6" rx="1" fill="#0F766E" />
        <rect x="161" y="64" width="5" height="6" rx="1" fill="#0F766E" />

        {/* Foreground Trees (Fluffy green canopy) */}
        {/* Left Side */}
        <circle cx="16" cy="74" r="16" fill="url(#treeGrad1)" />
        <circle cx="34" cy="70" r="18" fill="url(#treeGrad2)" />
        <circle cx="48" cy="76" r="14" fill="url(#treeGrad1)" />
        {/* Tree trunks */}
        <rect x="14" y="85" width="4" height="12" fill="#78350F" />
        <rect x="32" y="82" width="4" height="15" fill="#78350F" />
        <rect x="46" y="86" width="4" height="11" fill="#78350F" />

        {/* Right Side Trees */}
        <circle cx="188" cy="76" r="14" fill="url(#treeGrad1)" />
        <circle cx="204" cy="68" r="17" fill="url(#treeGrad2)" />
        <circle cx="222" cy="74" r="15" fill="url(#treeGrad1)" />
        <rect x="186" y="86" width="4" height="11" fill="#78350F" />
        <rect x="202" y="80" width="4" height="17" fill="#78350F" />
        <rect x="220" y="85" width="4" height="12" fill="#78350F" />

        {/* Foreground Lawn Base */}
        <path d="M0 90 Q 120 85, 240 88 L 240 100 L 0 100 Z" fill="#15803D" />
      </svg>

      {/* Styled Caption matching Reference Image */}
      <div className="mt-2 text-center">
        <span className="block text-sm font-extrabold text-[#D1FAE5] font-['Outfit'] italic tracking-wide">
          Campus Sustainability
        </span>
        <span className="block text-xs font-semibold text-[#A7F3D0] tracking-wider uppercase text-[10px]">
          Control Center
        </span>
      </div>
    </div>
  );
}
