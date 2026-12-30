/**
 * A tiny inline trend line for a KPI card. Same philosophy as
 * LeadsOverTimeChart: plain SVG built from a handful of points, no charting
 * library, no client boundary — this never needs to be interactive, only
 * legible at a glance.
 */
export function Sparkline({
  data,
  className,
  positive = true,
}: {
  data: number[];
  className?: string;
  positive?: boolean;
}) {
  if (data.length < 2) return null;

  const width = 100;
  const height = 32;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return [x, y];
  });

  const linePath = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y!.toFixed(2)}`).join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;
  const gradientId = `spark-${positive ? 'up' : 'down'}`;
  const stroke = positive ? '#fe7743' : '#9aa4b8';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={points[points.length - 1]![0]} cy={points[points.length - 1]![1]} r="2" fill={stroke} />
    </svg>
  );
}
