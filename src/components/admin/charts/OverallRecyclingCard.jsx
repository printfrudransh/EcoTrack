import React from 'react';
import { Recycle } from 'lucide-react';

/**
 * OverallRecyclingCard: Renders the circular doughnut recycling rate card 
 * positioned to the right of the Environmental Impact Over Time graph.
 */
export default function OverallRecyclingCard({
  recyclingData,
  onNavigate,
}) {
  const rate = recyclingData?.rate ?? 0;
  const breakdown = recyclingData?.breakdown || [
    { name: 'Plastic', rate: 0, color: '#10B981' },
    { name: 'Paper', rate: 0, color: '#84CC16' },
    { name: 'Glass', rate: 0, color: '#EAB308' },
    { name: 'Metal', rate: 0, color: '#F97316' },
    { name: 'E-waste', rate: 0, color: '#8B5CF6' },
    { name: 'Organic', rate: 0, color: '#EC4899' },
  ];

  // SVG Circular doughnut calculations
  const size = 150;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, rate)) / 100) * circumference;

  return (
    <div
      onClick={() => onNavigate?.('analytics-waste')}
      className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-[#DCEBDD] dark:border-[#1E4336] shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between"
    >
      {/* Decorative leaf SVG in top-right corner */}
      <div className="absolute -top-3 -right-3 w-20 h-20 pointer-events-none select-none opacity-80 dark:opacity-40">
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M95 10 C 60 10 30 40 30 75 C 65 75 95 45 95 10 Z"
            fill="#65C943"
            opacity="0.25"
          />
          <path
            d="M95 10 L 30 75"
            stroke="#16A34A"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.35"
          />
          <path
            d="M 100 30 C 75 30 55 50 55 75 C 80 75 100 55 100 30 Z"
            fill="#A7DAB1"
            opacity="0.3"
          />
        </svg>
      </div>

      {/* Header */}
      <div className="flex items-center gap-2 mb-4 relative z-10">
        <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 shrink-0">
          <Recycle className="w-4 h-4" />
        </div>
        <h3 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white">
          Overall Recycling Rate
        </h3>
      </div>

      {/* Center Layout: Circular Doughnut Ring + Material Breakdown List */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 my-auto relative z-10">
        {/* Doughnut Ring */}
        <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="transform -rotate-90">
            {/* Background Track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-gray-100 dark:text-[#18382B]"
              fill="transparent"
            />
            {/* Progress Arc */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#16A34A"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* Centered Percentage Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white leading-none">
              {rate}%
            </span>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
              Recycled
            </span>
          </div>
        </div>

        {/* Material Breakdown List */}
        <div className="w-full sm:w-auto flex flex-col gap-2 min-w-[130px]">
          {breakdown.map((item) => (
            <div key={item.name} className="flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color || '#10B981' }}
                />
                <span className="font-medium text-gray-600 dark:text-gray-300">
                  {item.name}
                </span>
              </div>
              <span className="font-bold text-gray-900 dark:text-white">
                {item.rate}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="pt-3 mt-4 border-t border-gray-100 dark:border-[#1E4336] flex items-center justify-between text-[11px] text-gray-400 relative z-10">
        <span>Verified waste segregation audit</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
          View Audit →
        </span>
      </div>
    </div>
  );
}
