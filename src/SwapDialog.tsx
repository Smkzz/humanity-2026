import { useEffect, useRef } from 'react';
import { momentById } from './content';

// Explicit swap choice when the capsule already holds three moments.
// Escape or Cancel leaves the selection unchanged; choosing a button
// replaces exactly that moment, preserving order.
export function SwapDialog({
  incoming,
  carried,
  onChoose,
  onDismiss,
}: {
  incoming: string;
  carried: readonly string[];
  onChoose: (outgoing: string) => void;
  onDismiss: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      try {
        dialog.showModal();
      } catch {
        /* a dialog that cannot open still renders its content inertly */
      }
    }
  }, []);

  const incomingTitle = momentById.get(incoming)?.title ?? incoming;

  return (
    <dialog
      ref={dialogRef}
      className="swap-dialog"
      aria-labelledby="swap-heading"
      aria-describedby="swap-description"
      onClose={() => {
        // safety net only: every intentional exit already cleared state
        // synchronously, so a late close event is always a no-op
        onDismiss();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onDismiss();
      }}
    >
      <h2 id="swap-heading">Swap into my letter</h2>
      <p id="swap-description">Which moment should {incomingTitle} replace?</p>
      <div className="swap-choices">
        {carried.map((id) => {
          const title = momentById.get(id)?.title ?? id;
          return (
            <button
              key={id}
              type="button"
              className="btn secondary swap-choice"
              onClick={() => onChoose(id)}
            >
              Replace {title}
            </button>
          );
        })}
        <button
          type="button"
          className="btn secondary swap-cancel"
          autoFocus
          onClick={() => onDismiss()}
        >
          Cancel
        </button>
      </div>
    </dialog>
  );
}
