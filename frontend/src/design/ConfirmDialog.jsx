import { useI18n } from '../i18n/index.jsx';
import React, { useEffect, useId, useRef } from 'react';
import { Button } from './Button.jsx';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel, onConfirm, onCancel, busy = false, danger = true }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const restoreRef = useRef(null);
  const titleId = useId();
  const msgId = useId();

  useEffect(() => {
    if (!open) return undefined;
    restoreRef.current = document.activeElement;
    const first = ref.current?.querySelector(FOCUSABLE);
    first?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      const el = restoreRef.current;
      if (el && typeof el.focus === 'function') el.focus();
    };
  }, [open]);

  if (!open) return null;

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (!busy) onCancel?.();
      return;
    }
    if (e.key === 'Tab') {
      const items = Array.from(ref.current?.querySelectorAll(FOCUSABLE) ?? []);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel?.(); }}>
      <div
        ref={ref}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? msgId : undefined}
        onKeyDown={onKeyDown}
      >
        <span className="eyebrow">{t('design.confirmation')}</span>
        <h2 id={titleId} className="dialog__title">{title}</h2>
        {message && <p id={msgId}>{message}</p>}
        <div className="dialog__actions">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>{cancelLabel ?? t('common.cancel')}</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={busy}>{confirmLabel ?? t('common.confirm')}</Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
