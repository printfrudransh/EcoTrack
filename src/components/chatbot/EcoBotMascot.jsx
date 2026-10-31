import React from 'react';

/**
 * EcoBotMascot Component
 *
 * Renders the friendly green robot mascot with sprouting leaves
 * as seen in the reference image. Supports multiple sizes and expressions.
 */
export default function EcoBotMascot({
  size = 32,
  className = '',
  expression = 'friendly', // 'friendly' | 'thinking' | 'happy' | 'waving'
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-label="EcoBot mascot"
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm select-none"
      >
        <defs>
          {/* Gradients */}
          <linearGradient id="robotBodyGrad" x1="20" y1="20" x2="80" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="50%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>

          <linearGradient id="leafGrad" x1="50" y1="0" x2="65" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#86EFAC" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>

          <linearGradient id="screenGrad" x1="25" y1="36" x2="75" y2="76" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#052016" />
            <stop offset="100%" stopColor="#0B1A13" />
          </linearGradient>

          <radialGradient id="eyeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="70%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#10B981" />
          </radialGradient>

          <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. Sprouting Leaf Antenna on top */}
        <g id="sprout" className="origin-bottom">
          {/* Little stem */}
          <path
            d="M50 25 C50 18 52 14 53 10"
            stroke="#15803D"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Main Leaf (Left/Center) */}
          <path
            d="M53 10 C46 3 34 8 40 18 C45 23 52 13 53 10 Z"
            fill="url(#leafGrad)"
          />
          <path
            d="M44 14 C48 13 51 12 52 10"
            stroke="#16A34A"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Secondary tiny leaf (Right) */}
          <path
            d="M53 13 C60 8 68 12 63 19 C59 23 54 16 53 13 Z"
            fill="#22C55E"
          />
        </g>

        {/* 2. Robot Ears / Side Sensors */}
        <rect x="12" y="44" width="7" height="16" rx="3.5" fill="#15803D" />
        <rect x="81" y="44" width="7" height="16" rx="3.5" fill="#15803D" />

        {/* 3. Outer Robot Head (Squircle) */}
        <rect
          x="16"
          y="23"
          width="68"
          height="60"
          rx="22"
          fill="url(#robotBodyGrad)"
          stroke="#15803D"
          strokeWidth="2.5"
        />

        {/* Subtle top-light highlight on head */}
        <path
          d="M28 28 C38 25 62 25 72 28"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.35"
        />

        {/* 4. Visor / Dark Face Screen */}
        <rect
          x="23"
          y="32"
          width="54"
          height="42"
          rx="14"
          fill="url(#screenGrad)"
          stroke="#103828"
          strokeWidth="1.5"
        />

        {/* Screen glass glossy reflection curve */}
        <path
          d="M26 36 C38 34 62 34 74 36 C68 44 32 44 26 36 Z"
          fill="white"
          opacity="0.08"
        />

        {/* 5. Eyes & Expression */}
        {expression === 'thinking' ? (
          // Thinking squinting eyes
          <g filter="url(#softGlow)">
            <ellipse cx="37" cy="51" rx="6" ry="3.5" fill="url(#eyeGlow)" />
            <ellipse cx="63" cy="51" rx="6" ry="3.5" fill="url(#eyeGlow)" />
            <path
              d="M45 62 Q50 59 55 62"
              stroke="#34D399"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        ) : (
          // Friendly happy bright eyes
          <g filter="url(#softGlow)">
            {/* Left Eye */}
            <rect x="32" y="44" width="11" height="14" rx="5.5" fill="url(#eyeGlow)" />
            <circle cx="35" cy="47" r="2.2" fill="white" />

            {/* Right Eye */}
            <rect x="57" y="44" width="11" height="14" rx="5.5" fill="url(#eyeGlow)" />
            <circle cx="60" cy="47" r="2.2" fill="white" />

            {/* Rosy cheek glow */}
            <circle cx="28" cy="58" r="3" fill="#34D399" opacity="0.3" />
            <circle cx="72" cy="58" r="3" fill="#34D399" opacity="0.3" />

            {/* Cute Smile */}
            <path
              d="M44 60 Q50 65 56 60"
              stroke="#4ADE80"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
