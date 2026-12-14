import React from 'react';

export const Button = React.forwardRef(function Button(
  { variant = 'primary', type = 'button', loading = false, disabled = false, onClick, children, className = '', block = false, ...rest },
  ref,
) {
  const cls = ['btn', variant === 'ghost' && 'btn--ghost', variant === 'danger' && 'btn--danger', block && 'btn--block', className]
    .filter(Boolean).join(' ');
  return (
    <button
      ref={ref}
      type={type}
      className={cls}
      disabled={disabled || loading}
      aria-busy={loading ? 'true' : undefined}
      onClick={onClick}
      {...rest}
    >
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      <span>{children}</span>
    </button>
  );
});

export default Button;
