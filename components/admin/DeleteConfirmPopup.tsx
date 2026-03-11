"use client";

import { useEffect, useState, useTransition } from "react";

import { deleteEntity } from "@/app/admin/actions";
import { useLockBodyScroll } from "@/components/admin/useLockBodyScroll";

type DeleteConfirmPopupProps = {
  open: boolean;
  type: "category" | "item" | "document";
  id: string;
  title: string;
  message: string;
  confirmLabel?: string;
  onClose: () => void;
  onError: (message: string) => void;
};

export function DeleteConfirmPopup({
  open,
  type,
  id,
  title,
  message,
  confirmLabel = "Delete",
  onClose,
  onError,
}: DeleteConfirmPopupProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) {
      return;
    }

    setLocalError(null);
  }, [open, id, type]);

  if (!open) {
    return null;
  }

  function handleDelete() {
    setLocalError(null);
    onError("");

    startTransition(async () => {
      const result = await deleteEntity({ type, id });

      if (!result.ok) {
        const message = result.message ?? "Delete failed.";
        setLocalError(message);
        onError(message);
        return;
      }

      onClose();
    });
  }

  return (
    <div className="popup-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-popup-title">
      <div className="popup popup--confirm">
        <div className="popup__header">
          <h2 className="popup__title" id="delete-popup-title">
            {title}
          </h2>
          <button className="popup__close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <div className="popup__body">
          <p className="popup__copy">{message}</p>
          {localError ? <p className="popup__error">{localError}</p> : null}
        </div>

        <div className="popup__footer popup__footer--end">
          <button className="tree-action" onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className="tree-action tree-action--danger tree-action--danger-solid"
            disabled={isPending}
            onClick={handleDelete}
            type="button"
          >
            {isPending ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
