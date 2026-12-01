export default function Button({
  variant = 'primary',
  type = 'button',
  disabled = false,
  className = '',
  children,
  ...rest
}) {
  const variants = {
    primary:
      'bg-black text-white text-sm px-4 py-2 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed',
    secondary:
      'border border-gray-400 text-sm px-4 py-2 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed',
    link: 'underline text-sm disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${variants[variant] || variants.primary} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
