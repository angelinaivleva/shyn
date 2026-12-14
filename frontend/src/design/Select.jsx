import React, { useId } from 'react';

export const Select = React.forwardRef(function Select(
  { label, name, value, onChange, options = [], error, hint, id, className = '', ...rest },
  ref,
) {
  const auto = useId();
  const fieldId = id || `s-${name || 'select'}-${auto.replace(/:/g, '')}`;
  const errId = error ? `${fieldId}-error` : undefined;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  return (
    <div className={`field ${className}`.trim()}>
      {label && <label className="field__label" htmlFor={fieldId}>{label}</label>}
      <select
        ref={ref}
        id={fieldId}
        name={name}
        value={value ?? ''}
        onChange={onChange}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}
        {...rest}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={o.value}>{o.label}</option>
        ))}
      </select>
      {hint && <span id={hintId} className="field__hint">{hint}</span>}
      {error && <span id={errId} className="field__error" role="alert">{error}</span>}
    </div>
  );
});

export default Select;
