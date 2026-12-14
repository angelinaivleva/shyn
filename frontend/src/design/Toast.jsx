import { getLang, translate } from '../i18n/index.jsx';
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);
const LABEL = { success: 'design.done', error: 'design.error', info: 'design.note' };

export function ToastProvider({ children, duration = 4500 }) {
  const [toasts, setToasts] = useState([]);
  const seq = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback((kind, msg) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-3), { id, kind, msg: String(msg ?? '') }]);
    if (duration > 0) setTimeout(() => dismiss(id), duration);
    return id;
  }, [dismiss, duration]);

  const api = useMemo(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m),
    dismiss,
  }), [push, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false" role="status">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.kind}`}>
            <span className="toast__kind">{translate(getLang(), LABEL[t.kind])}</span>
            <span className="toast__msg">{t.msg}</span>
            <button type="button" className="toast__close" onClick={() => dismiss(t.id)} aria-label={translate(getLang(), 'design.dismiss')}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const noop = () => {};
const fallback = { success: noop, error: noop, info: noop, dismiss: noop };

export function useToast() {
  return useContext(ToastContext) ?? fallback;
}

export default ToastProvider;
