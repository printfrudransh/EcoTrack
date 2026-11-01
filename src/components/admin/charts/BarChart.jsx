import React, { useState } from 'react';

/**
 * Responsive Bar Chart matching Admin Dashboard reference image
 * Supports horizontal gridlines, rounded top corners, green theme, and speech-bubble tooltip.
 */
export default function BarChart({
  data = [],
  unit = '',
  height = 280,
  barColor = '#16A34A',
  hoverColor = '#15803D',
  yAxisLabel = '',
  maxValue: explicitMax,
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div
        style={{ height }}
        className="w-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl"
      >
        <span className="text-sm font-medium">No activity records found for this period</span>
      </div>
    );
  }

  // Determine scale
  const rawMax = Math.max(...data.map(d => d.value), 0);
  const max = explicitMax || Math.max(10, Math.ceil((rawMax * 1.15) / 10) * 10);

  // Generate 5 nice Y-axis ticks
  const tickCount = 5;
  const step = Math.ceil(max / tickCount);
  const adjustedMax = step * tickCount;
  const yTicks = [];
  for (let i = 0; i <= tickCount; i++) {
    yTicks.push(i * step);
  }

  const svgWidth = 800;
  const svgHeight = height;
  const paddingLeft = 60;
  const paddingRight = 24;
  const paddingTop = 28;
  const paddingBottom = 42;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const barWidth = Math.max(8, Math.min(36, (chartWidth / data.length) * 0.62));
  const slotWidth = chartWidth / data.length;

  return (
    <div className="w-full relative select-none">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full h-auto overflow-visible"
        style={{ maxHeight: height }}
      >
        <defs>
          <linearGradient id="adminBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <linearGradient id="adminBarGradHover" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
          <filter id="barShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* Y-axis label */}
        {yAxisLabel && (
          <text
            x={-svgHeight / 2}
            y="18"
            transform="rotate(-90)"
            textAnchor="middle"
            className="text-[11px] font-semibold fill-gray-500 dark:fill-gray-400"
          >
            {yAxisLabel} {unit ? `(${unit})` : ''}
          </text>
        )}

        {/* Horizontal gridlines and Y-axis labels */}
        {yTicks.map((val) => {
          const y = paddingTop + chartHeight - (val / adjustedMax) * chartHeight;
          return (
            <g key={val}>
              <line
                x1={paddingLeft}
                y1={y}
                x2={paddingLeft + chartWidth}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
                className="dark:stroke-[#1E3A2E]"
              />
              <text
                x={paddingLeft - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[10px] font-medium fill-gray-400 dark:fill-gray-500"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Baseline (X-axis line) */}
        <line
          x1={paddingLeft}
          y1={paddingTop + chartHeight}
          x2={paddingLeft + chartWidth}
          y2={paddingTop + chartHeight}
          stroke="#94A3B8"
          strokeWidth="1.2"
          className="dark:stroke-[#2D5A46]"
        />

        {/* Bars */}
        {data.map((item, index) => {
          const barHeight = Math.max(3, (item.value / adjustedMax) * chartHeight);
          const x = paddingLeft + index * slotWidth + (slotWidth - barWidth) / 2;
          const y = paddingTop + chartHeight - barHeight;
          const isHovered = hoveredIndex === index;

          return (
            <g
              key={item.label || index}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="cursor-pointer transition-all duration-150"
            >
              {/* Invisible touch/hover target */}
              <rect
                x={paddingLeft + index * slotWidth}
                y={paddingTop}
                width={slotWidth}
                height={chartHeight + 10}
                fill="transparent"
              />

              {/* Bar Rect with rounded top */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={Math.min(6, barWidth / 2)}
                ry={Math.min(6, barWidth / 2)}
                fill={isHovered ? 'url(#adminBarGradHover)' : 'url(#adminBarGrad)'}
                filter={isHovered ? 'url(#barShadow)' : undefined}
                className="transition-colors duration-200"
              />

              {/* X-axis Label */}
              <text
                x={x + barWidth / 2}
                y={paddingTop + chartHeight + 18}
                textAnchor="middle"
                className={`text-[11px] font-medium transition-colors ${
                  isHovered ? 'fill-emerald-600 font-bold dark:fill-emerald-400' : 'fill-gray-500 dark:fill-gray-400'
                }`}
              >
                {item.label}
              </text>
            </g>
          );
        })}

        {/* Speech-bubble tooltip for active bar matching reference image */}
        {hoveredIndex !== null && data[hoveredIndex] && (
          (() => {
            const item = data[hoveredIndex];
            const barHeight = Math.max(3, (item.value / adjustedMax) * chartHeight);
            const x = paddingLeft + hoveredIndex * slotWidth + slotWidth / 2;
            const y = paddingTop + chartHeight - barHeight;

            const hasExtraMeta = item.activityCount !== undefined || item.studentCount !== undefined;
            const tipW = hasExtraMeta ? 124 : 86;
            const tipH = hasExtraMeta ? 58 : 44;
            const tipX = Math.max(10, Math.min(svgWidth - tipW - 10, x - tipW / 2));
            const tipY = Math.max(6, y - tipH - 10);

            return (
              <g className="pointer-events-none transition-all duration-150">
                {/* Speech Bubble Card */}
                <rect
                  x={tipX}
                  y={tipY}
                  width={tipW}
                  height={tipH}
                  rx="8"
                  ry="8"
                  fill="#FFFFFF"
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  filter="drop-shadow(0 4px 10px rgba(0,0,0,0.12))"
                  className="dark:fill-[#0E291E] dark:stroke-[#1E4336]"
                />
                {/* Pointer Caret */}
                <polygon
                  points={`${x - 5},${tipY + tipH} ${x + 5},${tipY + tipH} ${x},${tipY + tipH + 5}`}
                  fill="#FFFFFF"
                  className="dark:fill-[#0E291E]"
                />
                {/* Tooltip Content */}
                <text
                  x={tipX + tipW / 2}
                  y={tipY + 14}
                  textAnchor="middle"
                  className="text-[10px] font-semibold fill-gray-500 dark:fill-gray-400"
                >
                  {item.date || item.label}
                </text>
                {/* Green Dot + Value */}
                <circle cx={tipX + 14} cy={tipY + 28} r="3" fill="#16A34A" />
                <text
                  x={tipX + 22}
                  y={tipY + 32}
                  className="text-[12px] font-bold fill-gray-900 dark:fill-white font-['Outfit']"
                >
                  {item.value} {unit}
                </text>
                {hasExtraMeta && (
                  <text
                    x={tipX + tipW / 2}
                    y={tipY + 46}
                    textAnchor="middle"
                    className="text-[9px] font-medium fill-gray-400 dark:fill-gray-400"
                  >
                    {item.activityCount || 0} acts • {item.studentCount || 0} students
                  </text>
                )}
              </g>
            );
          })()
        )}
      </svg>
    </div>
  );
}
