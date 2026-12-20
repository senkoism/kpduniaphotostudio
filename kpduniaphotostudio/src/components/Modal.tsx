import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

const modalStack: symbol[] = [];

interface ModalProps {
  open: boolean;
  title: string;
  size?: 'md' | 'lg' | 'xl';
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, title, size = 'md', onClose, children, footer }: ModalProps) {
  const tokenRef = useRef<symbol>(Symbol('modal'));
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const token = tokenRef.current;
    modalStack.push(token);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalStack[modalStack.length - 1] === token) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      const idx = modalStack.lastIndexOf(token);
      if (idx !== -1) modalStack.splice(idx, 1);
    };
  }, [open]);

  if (!open) return null;

  const sizeClass = size === 'lg' ? ' lg' : size === 'xl' ? ' xl' : '';

  return (
    <div
      className="modal-backdrop on"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && modalStack[modalStack.length - 1] === tokenRef.current) {
          onClose();
        }
      }}
    >
      <div className={`modal-content${sizeClass}`}>
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button
            type="button"
            className="btn btn-icon btn-sm btn-light"
            onClick={onClose}
            aria-label="Tutup"
            title="Tutup"
          >
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
