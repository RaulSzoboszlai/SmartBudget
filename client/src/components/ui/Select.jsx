export default function Select({
  label,
  id,
  error,
  options,
  children,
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
      <select
        id={id}
        className={`w-full border ${
          error ? 'border-red-700' : 'border-gray-400'
        } px-3 py-2 bg-white focus:outline-none focus:border-black disabled:bg-gray-100 disabled:text-gray-500 ${className}`.trim()}
        {...rest}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {error && <p className="text-xs text-red-700 mt-1">{error}</p>}
    </div>
  );
}
