export default function Input({
  label,
  id,
  error,
  hint,
  labelClassName = 'block text-sm mb-1',
  className = '',
  ...rest
}) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className={labelClassName}>
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full border ${
          error ? 'border-red-700' : 'border-gray-400'
        } px-3 py-2 focus:outline-none focus:border-black disabled:bg-gray-100 disabled:text-gray-500 ${className}`.trim()}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-700 mt-1">{error}</p>}
    </div>
  );
}
