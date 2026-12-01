export default function ProgressBar({
  percent = 0,
  exceeded = false,
  heightClass = 'h-2',
  trackClass = 'bg-gray-200',
  fillClass,
}) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const resolvedFill = fillClass || (exceeded ? 'bg-red-700' : 'bg-black');

  return (
    <div className={`${heightClass} ${trackClass}`.trim()}>
      <div
        className={`${heightClass} ${resolvedFill}`.trim()}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
