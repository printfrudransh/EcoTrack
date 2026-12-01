import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, Calendar } from 'lucide-react';

/**
 * Interactive SVG Doughnut Chart Card
 * Supports Activity Distribution, Waste Segregation Distribution, and Overall Contribution comparison
 */
export function CommunityDoughnutChart({
  title,
  subtitle,
  items = [],
  totalValue = 0,
  totalUnit = '',
  centerLabel = 'Total',
  emptyMessage = 'No verified records yet',
  emptySubtext = '',
  emptyIcon: EmptyIcon = CheckCircle2,
  isDarkMode = false,
  formatValue = (v) => v,
  footerNote = '',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const numericTotal = Number(totalValue) || 0;
  const hasData = numericTotal > 0 && items.some(
    (it) => Number(it.value ?? it.count ?? it.quantity ?? it.approvedQuantity ?? it.approvedActivityCount ?? 0) > 0
  );

  const size = 192;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const slices = items.reduce((acc, item, idx) => {
    const val = Number(
      item.value ?? item.count ?? item.quantity ?? item.approvedQuantity ?? item.approvedActivityCount ?? 0
    );
    const name = item.name || item.category || item.wasteType || `Category ${idx + 1}`;
    const pct = item.percentage !== undefined
      ? item.percentage
      : (numericTotal > 0 ? Math.round((val / numericTotal) * 1000) / 10 : 0);
    const ratio = numericTotal > 0 ? Math.max(0, val / numericTotal) : 0;
    const arcLength = ratio * circumference;
    const offset = acc.offset;

    acc.items.push({
      ...item,
      name,
      val,
      pct,
      arcLength,
      offset,
      color: item.color || '#16A34A',
      unit: item.unit || item.standardizedUnit || totalUnit,
    });
    acc.offset += arcLength;
    return acc;
  }, { items: [], offset: 0 }).items;

  const activeSlice = hoveredIdx !== null && slices[hoveredIdx] ? slices[hoveredIdx] : null;

  return (
    <div
      className={`rounded-3xl border p-6 shadow-xs flex flex-col justify-between transition-all ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h3 className={`text-base sm:text-lg font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
              {title}
            </h3>
            {subtitle && (
              <span className="text-xs text-gray-400 font-normal block mt-0.5">{subtitle}</span>
            )}
          </div>
          {numericTotal > 0 && (
            <span
              className={`text-xs font-bold px-3 py-1 rounded-xl shrink-0 border ${
                isDarkMode
                  ? 'bg-[#153A2A] text-[#4ADE80] border-[#235841]'
                  : 'bg-[#EAF8EC] text-[#16A34A] border-[#C6EED0]'
              }`}
            >
              {formatValue(numericTotal)} {totalUnit}
            </span>
          )}
        </div>

        {!hasData ? (
          <div className="py-10 flex flex-col items-center justify-center text-center px-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 ${
                isDarkMode ? 'bg-[#153A2A] text-[#4ADE80]' : 'bg-[#EAF8EC] text-[#16A34A]'
              }`}
            >
              <EmptyIcon className="w-6 h-6" />
            </div>
            <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
              {emptyMessage}
            </p>
            {emptySubtext && (
              <p className="text-xs text-gray-400 max-w-sm">{emptySubtext}</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-2">
            <div className="relative select-none shrink-0" style={{ width: size, height: size }}>
              <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={isDarkMode ? '#173E30' : '#F1F5F9'}
                  strokeWidth={strokeWidth}
                />
                <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
                  {slices.map((slice, i) => {
                    if (slice.val <= 0) return null;
                    const isHovered = hoveredIdx === i;
                    return (
                      <circle
                        key={slice.name || i}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                        strokeDasharray={`${slice.arcLength} ${circumference}`}
                        strokeDashoffset={-slice.offset}
                        className="transition-all duration-200 cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(i)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      />
                    );
                  })}
                </g>
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-3">
                <span className={`text-xl sm:text-2xl font-black font-['Outfit'] tracking-tight ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                  {activeSlice
                    ? `${formatValue(activeSlice.val)} ${activeSlice.unit}`
                    : `${formatValue(numericTotal)}`}
                </span>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider max-w-[125px] truncate mt-0.5">
                  {activeSlice
                    ? `${activeSlice.name} (${activeSlice.pct}%)`
                    : `${centerLabel}${totalUnit ? ` (${totalUnit})` : ''}`}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full max-w-[280px] text-xs">
              {slices.map((slice, i) => {
                const isHovered = hoveredIdx === i;
                return (
                  <div
                    key={slice.name || i}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all ${
                      isHovered
                        ? (isDarkMode ? 'bg-[#153A2A]' : 'bg-gray-100')
                        : 'hover:bg-gray-50 dark:hover:bg-[#153A2A]/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate mr-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className={`truncate font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                        {slice.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-right shrink-0">
                      <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                        {formatValue(slice.val)} {slice.unit}
                      </span>
                      <span className="text-[11px] font-semibold text-gray-400 min-w-[44px] text-right">
                        ({slice.pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className={`mt-5 pt-3.5 border-t text-[11px] text-gray-400 flex items-center justify-between ${
          isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'
        }`}
      >
        <span>{footerNote}</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0 ml-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          Verified
        </span>
      </div>
    </div>
  );
}

/**
 * Grouped SVG Bar Chart comparing Current Student vs Selected Student across all 5 EcoTrack categories
 */
export function ComparisonBarChart({
  data = [],
  currentLabel = 'You',
  selectedLabel = 'Selected Student',
  isDarkMode = false,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const hasAny = data.some((d) => (d.currentCount || 0) > 0 || (d.selectedCount || 0) > 0);
  const rawMax = Math.max(...data.flatMap((d) => [d.currentCount || 0, d.selectedCount || 0]), 1);
  const tickCount = 4;
  const step = Math.max(1, Math.ceil(rawMax / tickCount));
  const adjustedMax = step * tickCount;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => i * step);

  const svgWidth = 720;
  const svgHeight = 270;
  const padL = 44;
  const padR = 20;
  const padT = 28;
  const padB = 46;
  const chartW = svgWidth - padL - padR;
  const chartH = svgHeight - padT - padB;
  const slotW = data.length > 0 ? chartW / data.length : chartW;
  const barW = Math.min(26, slotW * 0.28);
  const gap = 6;

  return (
    <div
      className={`rounded-3xl border p-6 shadow-xs flex flex-col justify-between transition-all ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}
    >
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className={`text-base sm:text-lg font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
              Activity Comparison by Category
            </h3>
            <span className="text-xs text-gray-400 block mt-0.5">
              Approved activities across all 5 sustainability categories
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#16A34A]" />
              <span className={isDarkMode ? 'text-gray-200' : 'text-gray-700'}>{currentLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#0284C7]" />
              <span className={isDarkMode ? 'text-gray-200' : 'text-gray-700'}>{selectedLabel}</span>
            </span>
          </div>
        </div>

        {!hasAny ? (
          <div className="py-12 text-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-[#1E4336] rounded-2xl">
            Neither student has approved activities in any category yet.
          </div>
        ) : (
          <div className="w-full relative select-none overflow-x-auto">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto min-w-[440px]">
              {yTicks.map((t) => {
                const y = padT + chartH - (t / adjustedMax) * chartH;
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={padL + chartW}
                      y2={y}
                      stroke={isDarkMode ? '#1B4335' : '#E2E8F0'}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="text-[11px] fill-gray-400 font-medium"
                    >
                      {t}
                    </text>
                  </g>
                );
              })}

              <line
                x1={padL}
                y1={padT + chartH}
                x2={padL + chartW}
                y2={padT + chartH}
                stroke={isDarkMode ? '#2D5A46' : '#CBD5E1'}
                strokeWidth="1.2"
              />

              {data.map((item, idx) => {
                const centerX = padL + idx * slotW + slotW / 2;
                const curVal = item.currentCount || 0;
                const selVal = item.selectedCount || 0;
                const curH = curVal > 0 ? Math.max(4, (curVal / adjustedMax) * chartH) : 2;
                const selH = selVal > 0 ? Math.max(4, (selVal / adjustedMax) * chartH) : 2;
                const x1 = centerX - barW - gap / 2;
                const x2 = centerX + gap / 2;
                const y1 = padT + chartH - curH;
                const y2 = padT + chartH - selH;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={item.categoryId || idx}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={padL + idx * slotW}
                      y={padT}
                      width={slotW}
                      height={chartH + 10}
                      fill={isHovered ? (isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(15,57,43,0.03)') : 'transparent'}
                      rx="8"
                    />

                    {/* Current Student Bar */}
                    <rect
                      x={x1}
                      y={y1}
                      width={barW}
                      height={curH}
                      rx="5"
                      fill={curVal > 0 ? '#16A34A' : (isDarkMode ? '#1B4335' : '#E2E8F0')}
                      className="transition-all duration-300"
                    />
                    {curVal > 0 && (
                      <text
                        x={x1 + barW / 2}
                        y={y1 - 6}
                        textAnchor="middle"
                        className={`text-[10px] font-bold ${isDarkMode ? 'fill-[#4ADE80]' : 'fill-[#15803D]'}`}
                      >
                        {curVal}
                      </text>
                    )}

                    {/* Selected Student Bar */}
                    <rect
                      x={x2}
                      y={y2}
                      width={barW}
                      height={selH}
                      rx="5"
                      fill={selVal > 0 ? '#0284C7' : (isDarkMode ? '#1B4335' : '#E2E8F0')}
                      className="transition-all duration-300"
                    />
                    {selVal > 0 && (
                      <text
                        x={x2 + barW / 2}
                        y={y2 - 6}
                        textAnchor="middle"
                        className={`text-[10px] font-bold ${isDarkMode ? 'fill-[#38BDF8]' : 'fill-[#0369A1]'}`}
                      >
                        {selVal}
                      </text>
                    )}

                    {/* X Axis Category Label */}
                    <text
                      x={centerX}
                      y={padT + chartH + 22}
                      textAnchor="middle"
                      className={`text-[11px] font-semibold ${isDarkMode ? 'fill-gray-300' : 'fill-gray-600'}`}
                    >
                      {item.shortLabel || item.category}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredIdx !== null && data[hoveredIdx] && (
              <div
                className={`mt-2 px-3.5 py-2 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                  isDarkMode ? 'bg-[#0D231C] border-[#1E4336] text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-700'
                }`}
              >
                <span className="font-bold">{data[hoveredIdx].category}</span>
                <span>
                  {currentLabel}: <strong className="text-[#16A34A] dark:text-[#4ADE80]">{data[hoveredIdx].currentCount}</strong>
                  {' • '}
                  {selectedLabel}: <strong className="text-[#0284C7] dark:text-[#38BDF8]">{data[hoveredIdx].selectedCount}</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className={`mt-4 pt-3.5 border-t text-[11px] text-gray-400 flex items-center justify-between ${
          isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'
        }`}
      >
        <span>Counts include verified & approved submissions only</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0 ml-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          Verified
        </span>
      </div>
    </div>
  );
}

/**
 * Dual-Series SVG Line Chart for Weekly or Monthly Activity Progress Comparison
 */
export function ActivityProgressDualChart({
  timeline,
  granularity = 'monthly',
  period = '6months',
  onChangeRange,
  currentLabel = 'You',
  selectedLabel = 'Selected Student',
  loading = false,
  isDarkMode = false,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const series = timeline?.series || [];
  const dateRange = timeline?.dateRange || {};
  const rawMax = Math.max(...series.flatMap((s) => [s.currentCount || 0, s.selectedCount || 0]), 1);
  const tickCount = 4;
  const step = Math.max(1, Math.ceil(rawMax / tickCount));
  const adjustedMax = step * tickCount;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => i * step);

  const svgWidth = 820;
  const svgHeight = 260;
  const padL = 44;
  const padR = 24;
  const padT = 26;
  const padB = 42;
  const chartW = svgWidth - padL - padR;
  const chartH = svgHeight - padT - padB;

  const points = series.map((s, idx) => {
    const x = series.length > 1 ? padL + (idx / (series.length - 1)) * chartW : padL + chartW / 2;
    const yCur = padT + chartH - ((s.currentCount || 0) / adjustedMax) * chartH;
    const ySel = padT + chartH - ((s.selectedCount || 0) / adjustedMax) * chartH;
    return { ...s, x, yCur, ySel };
  });

  const buildPath = (key) =>
    points.reduce((acc, p, i) => (i === 0 ? `M ${p.x} ${p[key]}` : `${acc} L ${p.x} ${p[key]}`), '');

  const curPath = buildPath('yCur');
  const selPath = buildPath('ySel');

  const curArea = points.length > 0
    ? `${curPath} L ${points[points.length - 1].x} ${padT + chartH} L ${points[0].x} ${padT + chartH} Z`
    : '';

  return (
    <div
      className={`rounded-3xl border p-6 shadow-xs transition-all ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}
    >
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={`text-base sm:text-lg font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
              Activity Progress Over Time
            </h3>
            {dateRange.label && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isDarkMode
                    ? 'bg-[#0D231C] border-[#1E4336] text-[#4ADE80]'
                    : 'bg-[#EAF8EC] border-[#C6EED0] text-[#15803D]'
                }`}
              >
                <Calendar className="w-3 h-3" />
                <span>{dateRange.label}</span>
              </span>
            )}
          </div>
          <span className="text-xs text-gray-400 block mt-0.5">
            {granularity === 'weekly' ? 'Weekly' : 'Monthly'} approved submission trends for both students
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Granularity Toggle */}
          <div className="flex items-center gap-1 bg-gray-100/80 dark:bg-[#0D231C] p-1 rounded-xl border border-gray-200/60 dark:border-[#1E4336]">
            <button
              type="button"
              onClick={() => onChangeRange?.('weekly', granularity === 'weekly' ? period : '8weeks')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                granularity === 'weekly'
                  ? (isDarkMode ? 'bg-[#16A34A] text-white' : 'bg-white text-[#0F392B] shadow-xs')
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => onChangeRange?.('monthly', granularity === 'monthly' ? period : '6months')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                granularity === 'monthly'
                  ? (isDarkMode ? 'bg-[#16A34A] text-white' : 'bg-white text-[#0F392B] shadow-xs')
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              }`}
            >
              Monthly
            </button>
          </div>

          {/* Window Selector */}
          <select
            value={period}
            onChange={(e) => onChangeRange?.(granularity, e.target.value)}
            aria-label="Select date range window"
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer outline-hidden ${
              isDarkMode
                ? 'bg-[#0D231C] border-[#1E4336] text-gray-200'
                : 'bg-gray-50 border-gray-200 text-gray-700'
            }`}
          >
            {granularity === 'weekly' ? (
              <>
                <option value="4weeks">Last 4 Weeks</option>
                <option value="8weeks">Last 8 Weeks</option>
                <option value="12weeks">Last 12 Weeks</option>
              </>
            ) : (
              <>
                <option value="3months">Last 3 Months</option>
                <option value="6months">Last 6 Months</option>
                <option value="12months">Last 12 Months</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <div className="flex items-center gap-4 font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-full bg-[#16A34A]" />
            <span className={isDarkMode ? 'text-gray-200' : 'text-gray-700'}>{currentLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-full bg-[#0284C7]" />
            <span className={isDarkMode ? 'text-gray-200' : 'text-gray-700'}>{selectedLabel}</span>
          </span>
        </div>
        {hoveredIdx !== null && points[hoveredIdx] && (
          <span className="text-xs font-medium text-gray-400">
            {points[hoveredIdx].fullRangeLabel}:{' '}
            <strong className="text-[#16A34A] dark:text-[#4ADE80]">{points[hoveredIdx].currentCount}</strong> vs{' '}
            <strong className="text-[#0284C7] dark:text-[#38BDF8]">{points[hoveredIdx].selectedCount}</strong>
          </span>
        )}
      </div>

      {loading ? (
        <div className="h-[220px] flex items-center justify-center text-xs text-gray-400 animate-pulse">
          Loading progress trend...
        </div>
      ) : series.length === 0 ? (
        <div className="py-10 text-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-[#1E4336] rounded-2xl">
          No approved activity dates available for this period.
        </div>
      ) : (
        <div className="w-full overflow-x-auto select-none">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto min-w-[480px]">
            <defs>
              <linearGradient id="communityCurrentGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#16A34A" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#16A34A" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {yTicks.map((t) => {
              const y = padT + chartH - (t / adjustedMax) * chartH;
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + chartW}
                    y2={y}
                    stroke={isDarkMode ? '#1B4335' : '#E2E8F0'}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="text-[10px] fill-gray-400 font-medium"
                  >
                    {t}
                  </text>
                </g>
              );
            })}

            <line
              x1={padL}
              y1={padT + chartH}
              x2={padL + chartW}
              y2={padT + chartH}
              stroke={isDarkMode ? '#2D5A46' : '#CBD5E1'}
              strokeWidth="1.2"
            />

            {curArea && <path d={curArea} fill="url(#communityCurrentGrad)" />}

            {curPath && (
              <path
                d={curPath}
                fill="none"
                stroke="#16A34A"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {selPath && (
              <path
                d={selPath}
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.5"
                strokeDasharray="6 3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.map((p, i) => {
              const isHovered = hoveredIdx === i;
              return (
                <g
                  key={p.key || i}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect x={p.x - 16} y={padT} width={32} height={chartH + 20} fill="transparent" />
                  {isHovered && (
                    <line
                      x1={p.x}
                      y1={padT}
                      x2={p.x}
                      y2={padT + chartH}
                      stroke={isDarkMode ? '#2D5A46' : '#CBD5E1'}
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.ySel}
                    r={isHovered ? 6 : 4}
                    fill={isHovered ? '#FFFFFF' : '#0284C7'}
                    stroke="#0284C7"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx={p.x}
                    cy={p.yCur}
                    r={isHovered ? 6 : 4}
                    fill={isHovered ? '#FFFFFF' : '#16A34A'}
                    stroke="#16A34A"
                    strokeWidth="2.5"
                  />
                  <text
                    x={p.x}
                    y={padT + chartH + 20}
                    textAnchor="middle"
                    className={`text-[10px] font-semibold ${isDarkMode ? 'fill-gray-400' : 'fill-gray-500'}`}
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
