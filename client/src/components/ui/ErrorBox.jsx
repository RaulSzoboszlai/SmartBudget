export default function ErrorBox({ message, className = '' }) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className={`text-sm text-red-700 border border-red-700 px-3 py-2 ${className}`.trim()}
    >
      {message}
    </p>
  );
}
