import { forwardRef, useId } from 'react';

const base =
  'w-full rounded-lg border bg-card px-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary';

function Wrap({ id, label, error, hint, children }) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, hint, className = '', ...props }, ref) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <input ref={ref} id={id} className={`${base} h-10 ${error ? 'border-red-500' : 'border-line'} ${className}`} {...props} />
    </Wrap>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, options = [], className = '', ...props }, ref) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <select ref={ref} id={id} className={`${base} h-10 ${error ? 'border-red-500' : 'border-line'} ${className}`} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrap>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, hint, className = '', ...props }, ref) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <textarea ref={ref} id={id} rows={3} className={`${base} py-2 ${error ? 'border-red-500' : 'border-line'} ${className}`} {...props} />
    </Wrap>
  );
});
