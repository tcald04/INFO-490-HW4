import { type ReactNode, useEffect, useRef } from "react";

export function Dialog({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const returnTo = useRef<Element | null>(document.activeElement);

  useEffect(() => {
    // Children (e.g. the scheduling panel) may have placed focus already.
    if (!ref.current?.contains(document.activeElement)) {
      ref.current?.querySelector<HTMLElement>("[autofocus], input, select, textarea, button")?.focus();
    }
    const back = returnTo.current;
    return () => (back as HTMLElement | null)?.focus?.();
  }, []);

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div
        ref={ref}
        className={`dialog ${wide ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  body,
  choices,
  onCancel,
}: {
  title: string;
  body: ReactNode;
  choices: { label: string; danger?: boolean; onClick: () => void }[];
  onCancel: () => void;
}) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <h2>{title}</h2>
      <div className="dialog-body">{body}</div>
      <div className="dialog-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        {choices.map((c) => (
          <button key={c.label} type="button" className={c.danger ? "danger" : "primary"} onClick={c.onClick}>
            {c.label}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
