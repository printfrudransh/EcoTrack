import React, { useState } from 'react';

/**
 * Stacked Bar Chart for Category Approval Distribution (Approved, Pending, Rejected)
 */
export default function StackedBarChart({ data = [], height = 260 }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ height }} className="w-full flex items-center justify-center text-gray-400">
        <span>No category distribution records</span>
      </div>
    );
  }

  const totals = data.map(d => (d.approved || 0) + (d.pending || 0) + (d.rejected || 0));
  const maxTotal = Math.max(...totals, 5);
  const max = Math.ceil(maxTotal * 1.15);

  const svgWidth = 800;
  const svgHeight = height;
  const paddingLeft = 50;
  const paddingRight = 20;
  const paddingTop = 30;
  const paddingBottom = 45;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const slotWidth = chartWidth / data.length;
  const barWidth = Math.max(12, Math.min(42, slotWidth * 0.55));

  return (
    <div className="w-full relative select-none">
      <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto overflow-visible" style={{ maxHeight: height }}>
        {/* Horizontal gridlines */}
        {[0, Math.round(max * 0.33), Math.round(max * 0.66), max].map(val => {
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
              <text x={paddingLeft - 8} y={y + 3} textAnchor="end" className="text-[10px] fill-gray-400">
                {val}
              </text>
            </g>
          );
        })}

        {/* Stacked bars */}
        {data.map((item, index) => {
          const appH = ((item.approved || 0) / max) * chartHeight;
          const penH = ((item.pending || 0) / max) * chartHeight;
          const rejH = ((item.rejected || 0) / max) * chartHeight;

          const x = paddingLeft + index * slotWidth + (slotWidth - barWidth) / 2;
          const baseY = paddingTop + chartHeight;

          const appY = baseY - appH;
          const penY = appY - penH;
          const rejY = penY - rejH;

          const isHovered = hoveredIdx === index;

          return (
            <g
              key={item.category || index}
              onMouseEnter={() => setHoveredIdx(index)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {/* Invisible trigger */}
              <rect x={paddingLeft + index * slotWidth} y={paddingTop} width={slotWidth} height={chartHeight} fill="transparent" />

              {/* Approved segment (Green) */}
              {appH > 0 && (
                <rect
                  x={x}
                  y={appY}
                  width={barWidth}
                  height={appH}
                  fill="#16A34A"
                  rx={penH === 0 && rejH === 0 ? 4 : 0}
                  className="transition-colors"
                />
              )}

              {/* Pending segment (Amber) */}
              {penH > 0 && (
                <rect
                  x={x}
                  y={penY}
                  width={barWidth}
                  height={penH}
                  fill="#F59E0B"
                  rx={rejH === 0 ? 4 : 0}
                  className="transition-colors"
                />
              )}

              {/* Rejected segment (Red) */}
              {rejH > 0 && (
                <rect
                  x={x}
                  y={rejY}
                  width={barWidth}
                  height={rejH}
                  fill="#EF4444"
                  rx={4}
                  className="transition-colors"
                />
              )}

              {/* Label */}
              <text
                x={x + barWidth / 2}
                y={baseY + 16}
                textAnchor="middle"
                className={`text-[10px] font-medium transition-colors ${
                  isHovered ? 'fill-emerald-600 font-bold dark:fill-emerald-400' : 'fill-gray-500 dark:fill-gray-400'
                }`}
              >
                {item.category?.length > 14 ? `${item.category.slice(0, 12)}…` : item.category}
              </text>
            </g>
          );
        })}

        {/* Tooltip */}
        {hoveredIdx !== null && data[hoveredIdx] && (
          (() => {
            const item = data[hoveredIdx];
            const x = paddingLeft + hoveredIdx * slotWidth + slotWidth / 2;
            const tipW = 120;
            const tipH = 58;
            const tipX = Math.max(10, Math.min(svgWidth - tipW - 10, x - tipW / 2));
            const tipY = Math.max(5, paddingTop);

            return (
              <g className="pointer-events-none">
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
                  filter="drop-shadow(0 4px 8px rgba(0,0,0,0.12))"
                  className="dark:fill-[#0E291E] dark:stroke-[#1E4336]"
                />
                <text x={tipX + tipW / 2} y={tipY + 14} textAnchor="middle" className="text-[10px] font-bold fill-gray-800 dark:fill-white truncate">
                  {item.category}
                </text>
                <text x={tipX + 12} y={tipY + 28} className="text-[9px] font-semibold fill-emerald-600 dark:fill-emerald-400">
                  ● Approved: {item.approved || 0}
                </text>
                <text x={tipX + 12} y={tipY + 40} className="text-[9px] font-semibold fill-amber-500">
                  ● Pending: {item.pending || 0}
                </text>
                <text x={tipX + 12} y={tipY + 52} className="text-[9px] font-semibold fill-red-500">
                  ● Rejected: {item.rejected || 0}
                </text>
              </g>
            );
          })()
        )}
      </svg>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-3 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
          <span className="text-gray-600 dark:text-gray-400 font-medium">Approved</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          <span className="text-gray-600 dark:text-gray-400 font-medium">Pending Review</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span className="text-gray-600 dark:text-gray-400 font-medium">Rejected</span>
        </div>
      </div>
    </div>
  );
}
