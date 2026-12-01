import React, { useState } from 'react';

/**
 * Responsive SVG Line Chart with gradient area fill and hover dots
 */
export default function LineChart({
  data = [],
  unit = '',
  height = 260,
  lineColor = '#0F766E',
  areaColor = '#14B8A6',
  yAxisLabel = '',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div
        style={{ height }}
        className="w-full flex items-center justify-center text-gray-400 dark:text-gray-500 border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl"
      >
        <span className="text-sm font-medium">No historical trends available</span>
      </div>
    );
  }

  const rawMax = Math.max(...data.map(d => d.value), 0);
  const max = Math.max(10, Math.ceil((rawMax * 1.2) / 10) * 10);

  const svgWidth = 800;
  const svgHeight = height;
  const paddingLeft = 55;
  const paddingRight = 25;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const points = data.map((d, i) => {
    const x = paddingLeft + (i / Math.max(1, data.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - (d.value / max) * chartHeight;
    return { ...d, x, y };
  });

  // Build SVG path
  const pathData = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const areaData = points.length > 0
    ? `${pathData} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`
    : '';

  const yTicks = [0, Math.round(max * 0.25), Math.round(max * 0.5), Math.round(max * 0.75), max];

  return (
    <div className="w-full relative select-none">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full h-auto overflow-visible"
        style={{ maxHeight: height }}
      >
        <defs>
          <linearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={areaColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={areaColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {yAxisLabel && (
          <text
            x={-svgHeight / 2}
            y="16"
            transform="rotate(-90)"
            textAnchor="middle"
            className="text-[11px] font-semibold fill-gray-500 dark:fill-gray-400"
          >
            {yAxisLabel} {unit ? `(${unit})` : ''}
          </text>
        )}

        {/* Gridlines */}
        {yTicks.map(val => {
          const y = paddingTop + chartHeight - (val / max) * chartHeight;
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
                x={paddingLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="text-[10px] font-medium fill-gray-400 dark:fill-gray-500"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Area */}
        {areaData && <path d={areaData} fill="url(#lineAreaGrad)" />}

        {/* Line */}
        {pathData && (
          <path
            d={pathData}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Dots & Labels */}
        {points.map((p, i) => {
          const isHovered = hoveredIdx === i;
          return (
            <g
              key={p.label || i}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {/* Invisible touch circle */}
              <circle cx={p.x} cy={p.y} r="14" fill="transparent" />

              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 6 : 4}
                fill={isHovered ? '#FFFFFF' : lineColor}
                stroke={lineColor}
                strokeWidth={isHovered ? 3 : 2}
                className="transition-all duration-150"
              />

              <text
                x={p.x}
                y={paddingTop + chartHeight + 18}
                textAnchor="middle"
                className={`text-[10px] font-medium ${
                  isHovered ? 'fill-teal-600 font-bold dark:fill-teal-400' : 'fill-gray-500 dark:fill-gray-400'
                }`}
              >
                {p.label}
              </text>
            </g>
          );
        })}

        {/* Tooltip */}
        {hoveredIdx !== null && points[hoveredIdx] && (
          (() => {
            const p = points[hoveredIdx];
            const tipW = 80;
            const tipH = 38;
            const tipX = Math.max(10, Math.min(svgWidth - tipW - 10, p.x - tipW / 2));
            const tipY = Math.max(5, p.y - tipH - 8);

            return (
              <g className="pointer-events-none">
                <rect
                  x={tipX}
                  y={tipY}
                  width={tipW}
                  height={tipH}
                  rx="6"
                  ry="6"
                  fill="#FFFFFF"
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  filter="drop-shadow(0 2px 6px rgba(0,0,0,0.12))"
                  className="dark:fill-[#0E291E] dark:stroke-[#1E4336]"
                />
                <text
                  x={tipX + tipW / 2}
                  y={tipY + 14}
                  textAnchor="middle"
                  className="text-[9px] font-medium fill-gray-500 dark:fill-gray-400"
                >
                  {p.label}
                </text>
                <text
                  x={tipX + tipW / 2}
                  y={tipY + 28}
                  textAnchor="middle"
                  className="text-[11px] font-bold fill-gray-900 dark:fill-white font-['Outfit']"
                >
                  {p.value} {unit}
                </text>
              </g>
            );
          })()
        )}
      </svg>
    </div>
  );
}
