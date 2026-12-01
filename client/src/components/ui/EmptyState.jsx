export default function EmptyState({ message, action, className = '' }) {
  return (
    <div
      className={`border border-gray-400 p-8 text-center text-sm text-gray-600 space-y-3 ${className}`.trim()}
    >
      <p>{message}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
