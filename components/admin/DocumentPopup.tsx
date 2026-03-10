"use client";

import { useEffect, useState, useTransition } from "react";

import { saveDocument } from "@/app/admin/actions";

type DocumentPopupProps = {
  open: boolean;
  document?: {
    id: string;
    title: string;
    categoryId?: string | null;
    itemId?: string | null;
  } | null;
  categoryId?: string | null;
  itemId?: string | null;
  onClose: () => void;
};

export function DocumentPopup({
  open,
  document,
  categoryId,
  itemId,
  onClose,
}: DocumentPopupProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle(document?.title ?? "");
    setError(null);
  }, [document, open]);

  if (!open) {
    return null;
  }

  function handleSubmit() {
    startTransition(async () => {
      const result = await saveDocument({
        id: document?.id,
        title,
        categoryId: document?.categoryId ?? categoryId ?? null,
        itemId: document?.itemId ?? itemId ?? null,
      });

      if (!result.ok) {
        setError(result.message ?? "Failed to save document.");
        return;
      }

      onClose();
    });
  }

  return (
    <div className="popup-backdrop" role="dialog" aria-modal="true">
      <div className="popup">
        <div className="popup__header">
          <h2 className="popup__title">{document ? "Edit Document" : "Add Document"}</h2>
          <button className="popup__close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <div className="popup__body">
          <label className="popup__field">
            <span>Title</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>

          <p className="popup__hint">
            BlockNote editing lands in Task 7. This popup currently creates the validated document
            shell only.
          </p>

          {error ? <p className="popup__error">{error}</p> : null}
        </div>

        <div className="popup__footer">
          <button className="tree-action" onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className="tree-action tree-action--solid"
            disabled={isPending}
            onClick={handleSubmit}
            type="button"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
