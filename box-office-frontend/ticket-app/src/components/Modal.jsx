import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/** Native <dialog>: focus trapping and Escape handling come from the browser. */
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-line bg-surface p-0 text-ink shadow-lift"
    >
      <header className="flex items-center justify-between px-6 pt-5">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-off-soft hover:text-ink">
          <X size={20} strokeWidth={1.5} />
        </button>
      </header>
      <div className="p-6 pt-4">{children}</div>
    </dialog>
  );
}
