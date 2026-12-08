import { useEffect } from 'react';
import { Icon } from './Icons';

export function ToastStack({ toasts, onDismiss }) {
  useEffect(() => {
    if (!toasts.length) return undefined;
    const timer = setTimeout(() => {
      onDismiss(toasts[0].id);
    }, 4200);
    return () => clearTimeout(timer);
  }, [toasts, onDismiss]);

  if (!toasts.length) return null;

  return (
    <div className="toast-container" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.type || 'info'}`}>
          <span>{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'inherit',
              padding: '2px',
              display: 'grid',
              placeItems: 'center',
            }}
            aria-label="Dismiss notification"
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
