import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';

type EatsButtonVariant = 'primary' | 'secondary' | 'deep-green' | 'off-white';

interface EatsButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: EatsButtonVariant;
  fullWidth?: boolean;
  children: ReactNode;
}

export function EatsButton({
  variant = 'primary',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: EatsButtonProps) {
  const variantClass = `yoyo-btn-${variant}`;
  const widthClass = fullWidth ? 'w-full' : '';
  return (
    <button
      type={type}
      className={`yoyo-btn ${variantClass} ${widthClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

type EatsChipVariant = 'sand' | 'lime' | 'green' | 'muted';

interface EatsChipProps {
  variant?: EatsChipVariant;
  className?: string;
  children: ReactNode;
}

export function EatsChip({ variant = 'sand', className = '', children }: EatsChipProps) {
  return <span className={`eats-chip eats-chip-${variant} ${className}`.trim()}>{children}</span>;
}

type EatsCardVariant = 'sand' | 'lime' | 'off-white';

interface EatsCardProps {
  variant?: EatsCardVariant;
  className?: string;
  children: ReactNode;
}

export function EatsCard({ variant = 'sand', className = '', children }: EatsCardProps) {
  return <div className={`eats-card eats-card-${variant} ${className}`.trim()}>{children}</div>;
}

interface EatsBottomPanelProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  backdropClassName?: string;
  panelClassName?: string;
  titleClassName?: string;
  disableEscapeClose?: boolean;
  children: ReactNode;
}

export function EatsBottomPanel({
  open,
  title,
  onClose,
  backdropClassName = '',
  panelClassName = '',
  titleClassName = '',
  disableEscapeClose = false,
  children,
}: EatsBottomPanelProps) {
  useEffect(() => {
    if (!open || disableEscapeClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, disableEscapeClose]);

  if (!open) return null;

  return (
    <div
      className={`eats-sheet-backdrop ${backdropClassName}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={`eats-sheet-panel ${panelClassName}`.trim()}>
        <div className="eats-sheet-handle" aria-hidden="true" />
        {title && (
          <p
            className={
              titleClassName ||
              'font-[var(--font-heading)] font-extrabold text-[22px] text-[var(--color-soft-black)] mb-4'
            }
          >
            {title}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

interface EatsToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function EatsToast({ message, onDismiss }: EatsToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismiss, 3000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div className="eats-toast-wrap" role="status" aria-live="polite">
      <div className="eats-toast">{message}</div>
    </div>
  );
}

interface EatsSkeletonProps {
  className?: string;
  height?: string;
  width?: string;
}

export function EatsSkeleton({ className = '', height = '24px', width = '100%' }: EatsSkeletonProps) {
  return (
    <span
      className={`eats-skeleton ${className}`.trim()}
      style={{ height, width }}
      aria-hidden="true"
    />
  );
}

interface EatsImagePlaceholderProps {
  className?: string;
}

export function EatsImagePlaceholder({ className = '' }: EatsImagePlaceholderProps) {
  return (
    <div className={`eats-placeholder ${className}`.trim()} aria-hidden="true">
      <img
        src="/yoyo-icon-192.png"
        alt=""
        width={56}
        height={56}
        loading="lazy"
        decoding="async"
        className="eats-placeholder-icon"
      />
    </div>
  );
}
