import React, { useState } from 'react';

/**
 * Responsive SVG Doughnut Chart
 * Displays proportion arcs, center total or percentage, and optional legend.
 */
export default function DoughnutChart({
  data = [],
  size = 200,
  strokeWidth = 26,
  centerLabel = '',
  centerValue = '',
  showLegend = true,
  unit = '',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const total = data.reduce((sum, d) => sum + (d.value || 0), 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Default color palette
  const defaultColors = [
    '#16A34A', // Green
    '#0284C7', // Sky Blue
    '#F59E0B', // Amber
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#10B981', // Emerald
    '#64748B', // Slate
  ];

  let cumulativeAngle = -90; // Start at top

  const segments = data.map((d, i) => {
    const val = d.value || 0;
    const ratio = total > 0 ? val / total : 0;
    const strokeDasharray = `${ratio * circumference} ${circumference}`;
    const rotate = cumulativeAngle;
    cumulativeAngle += ratio * 360;
    const color = d.color || defaultColors[i % defaultColors.length];

    return {
      ...d,
      ratio,
      strokeDasharray,
      rotate,
      color,
      percent: Math.round(ratio * 100),
    };
  });

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
      <div className="relative select-none" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth - 4}
            className="dark:stroke-[#1E3A2E]"
          />

          {/* Slices */}
          {segments.map((seg, i) => {
            if (seg.value <= 0) return null;
            const isHovered = hoveredIdx === i;

            return (
              <circle
                key={seg.label || i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={seg.strokeDasharray}
                strokeDashoffset={0}
                transform={`rotate(${seg.rotate} ${size / 2} ${size / 2})`}
                strokeLinecap="round"
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>

        {/* Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
          <span className="text-xl sm:text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white leading-tight">
            {hoveredIdx !== null ? `${segments[hoveredIdx]?.value} ${unit}` : (centerValue || (total > 0 ? `${total} ${unit}` : '0'))}
          </span>
          <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider max-w-[90px] truncate">
            {hoveredIdx !== null ? segments[hoveredIdx]?.label : (centerLabel || 'Total')}
          </span>
        </div>
      </div>

      {/* Legend */}
      {showLegend && (
        <div className="flex flex-col gap-2 max-w-[220px] w-full text-xs">
          {segments.map((seg, i) => (
            <div
              key={seg.label || i}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition-colors ${
                hoveredIdx === i ? 'bg-gray-100 dark:bg-[#122E23]' : ''
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="truncate text-gray-700 dark:text-gray-300 font-medium">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2 text-right shrink-0">
                <span className="font-bold text-gray-900 dark:text-white">{seg.value} {unit}</span>
                <span className="text-[10px] text-gray-400">({seg.percent}%)</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
