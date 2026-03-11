"use client";

import { PartialBlock } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { useEffect, useMemo, useState, useTransition } from "react";

import { saveDocument } from "@/app/admin/actions";
import { useLockBodyScroll } from "@/components/admin/useLockBodyScroll";

type DocumentPopupProps = {
  open: boolean;
  document?: {
    id: string;
    title: string;
    categoryId?: string | null;
    itemId?: string | null;
    blocks?: unknown[];
  } | null;
  categoryId?: string | null;
  itemId?: string | null;
  onClose: () => void;
};

function toInitialContent(blocks?: unknown[]) {
  if (!blocks || blocks.length === 0) {
    return undefined;
  }

  return blocks as PartialBlock[];
}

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

  useLockBodyScroll(open);

  const initialContent = useMemo(() => toInitialContent(document?.blocks), [document?.blocks]);
  const editor = useCreateBlockNote(
    {
      initialContent,
    },
    [document?.id, open],
  );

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
        blocks: editor.document as unknown[],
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
      <div className="popup popup--wide">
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

          <div className="popup__editor-note">
            <span className="popup__editor-note-badge">Editor</span>
            <p className="popup__editor-note-copy">
              Rich text for this document is powered by{" "}
              <a
                className="popup__editor-note-link"
                href="https://www.blocknotejs.org/"
                rel="noreferrer"
                target="_blank"
              >
                BlockNote
              </a>
              .
            </p>
          </div>

          <div className={`popup__editor${document ? "" : " popup__editor--new"}`}>
            <BlockNoteView editor={editor} />
          </div>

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
