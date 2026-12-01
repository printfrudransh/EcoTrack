import React from 'react';

/**
 * MiniSparkline: Renders a subtle upward trend curve matching the reference design.
 */
export default function MiniSparkline({
  color = '#16A34A',
  gradientId = 'green-spark',
  width = 80,
  height = 36,
  isPositive = true,
}) {
  const strokeColor = color;
  const fillGradientId = `spark-grad-${gradientId}`;

  // Smooth upward wave path
  const pathD = isPositive
    ? `M 0,28 Q 20,26 35,18 T 65,12 T ${width},4`
    : `M 0,8 Q 20,10 35,18 T 65,24 T ${width},32`;

  const areaD = `${pathD} L ${width},${height} L 0,${height} Z`;

  return (
    <div className="shrink-0 flex items-center justify-end overflow-hidden" style={{ width, height }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        <defs>
          <linearGradient id={fillGradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.25" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#${fillGradientId})`} />
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
