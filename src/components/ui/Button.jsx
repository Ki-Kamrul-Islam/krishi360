const VARIANTS = {
  primary: 'bg-primary text-white hover:opacity-90',
  secondary: 'bg-secondary text-white hover:opacity-90',
  outline: 'border border-line bg-card text-ink hover:bg-surface',
  ghost: 'text-ink hover:bg-surface',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};
const SIZES = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-sm', icon: 'h-9 w-9' };

export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
}
