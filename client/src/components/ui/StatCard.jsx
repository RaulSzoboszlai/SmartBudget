export default function StatCard({
  label,
  value,
  valueClassName = 'text-2xl',
  className = '',
}) {
  return (
    <div className={`border border-gray-400 p-4 ${className}`.trim()}>
      <p className="text-sm text-gray-600">{label}</p>
      <p className={`${valueClassName} font-semibold mt-1`.trim()}>{value}</p>
    </div>
  );
}
