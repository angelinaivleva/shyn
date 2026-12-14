import React, { useId } from 'react';

export const Field = React.forwardRef(function Field(
  { label, name, error, hint, as = 'input', id, className = '', ...inputProps },
  ref,
) {
  const auto = useId();
  const fieldId = id || `f-${name || 'field'}-${auto.replace(/:/g, '')}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  const Control = as === 'textarea' ? 'textarea' : 'input';
  return (
    <div className={`field ${className}`.trim()}>
      {label && <label className="field__label" htmlFor={fieldId}>{label}</label>}
      <Control
        ref={ref}
        id={fieldId}
        name={name}
        className="field__control"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {hint && <span id={hintId} className="field__hint">{hint}</span>}
      {error && <span id={errId} className="field__error" role="alert">{error}</span>}
    </div>
  );
});

export default Field;
