export default function Loading({ text = 'Se încarcă…', className = '' }) {
  return <p className={`text-sm text-gray-600 py-6 ${className}`.trim()}>{text}</p>;
}
