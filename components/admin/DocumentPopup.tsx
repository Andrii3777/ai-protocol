"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, useTransition } from "react";

import { getDocumentBlocks, saveDocument } from "@/app/admin/actions";
import { useLockBodyScroll } from "@/components/admin/useLockBodyScroll";

const DocumentEditor = dynamic(
  () =>
    import("@/components/admin/DocumentEditor").then(
      (mod) => mod.DocumentEditor,
    ),
  {
    ssr: false,
    loading: () => <div>Loading editor...</div>,
  },
);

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

export function DocumentPopup({
  open,
  document,
  categoryId,
  itemId,
  onClose,
}: DocumentPopupProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loadedBlocks, setLoadedBlocks] = useState<unknown[] | undefined>(
    undefined,
  );
  const [editorBlocks, setEditorBlocks] = useState<unknown[] | undefined>(
    undefined,
  );
  const [isLoadingBlocks, setIsLoadingBlocks] = useState(false);
  const [isPending, startTransition] = useTransition();

  useLockBodyScroll(open);

  const editorKey = useMemo(
    () =>
      `${document?.id ?? "new"}:${open ? "open" : "closed"}:${
        loadedBlocks === undefined ? "pending" : "ready"
      }`,
    [document?.id, open, loadedBlocks],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle(document?.title ?? "");
    setError(null);
    setLoadedBlocks(undefined);
    setEditorBlocks(undefined);
    setIsLoadingBlocks(false);
  }, [document, open]);

  useEffect(() => {
    if (!open || !document?.id) {
      return;
    }

    setIsLoadingBlocks(true);
    getDocumentBlocks(document.id)
      .then((result) => {
        if (!result.ok) {
          setError(result.message ?? "Failed to load document blocks.");
          return;
        }

        setLoadedBlocks(result.data?.blocks ?? []);
      })
      .finally(() => {
        setIsLoadingBlocks(false);
      });
  }, [document?.id, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (document?.id) {
      if (loadedBlocks !== undefined) {
        setEditorBlocks(loadedBlocks);
      }
      return;
    }

    setEditorBlocks(loadedBlocks ?? []);
  }, [document?.id, loadedBlocks, open]);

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
        blocks: editorBlocks ?? [],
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
          <button
            className="tree-action"
            onClick={onClose}
            type="button"
            title="Cancel"
          >
            <span className="tree-action__content">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="20"
                height="20"
              >
                <path
                  d="M5 5l14 14M19 5L5 19"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
              <span className="tree-action__label">Cancel</span>
            </span>
          </button>
          <h2 className="popup__title">
            {document ? "Edit Document" : "Add Document"}
          </h2>
          <div className="popup__header-actions">
            <button
              className="tree-action tree-action--solid"
              disabled={isPending || (!!document?.id && isLoadingBlocks)}
              onClick={handleSubmit}
              type="button"
              title="Save"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M5 12l4 4 10-10"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">
                  {isPending ? "Saving..." : "Save"}
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="popup__body popup__form-grid">
          <label className="popup__field popup__field--full">
            <span>Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>

          <div className="popup__editor-note popup__field--full">
            <span className="popup__editor-note-badge">Editor</span>
            <p className="popup__editor-note-copy">
              Rich text for this document is powered by{" "}
              <a
                className="popup__editor-note-link"
                href="https://www.blocknotejs.org/"
                rel="noreferrer noopener"
                target="_blank"
              >
                BlockNote
              </a>
              .
            </p>
          </div>

          <div
            className={`popup__editor popup__field--full${document ? "" : " popup__editor--new"}`}
            onCopyCapture={(event) => {
              event.stopPropagation();
            }}
          >
            {document?.id && isLoadingBlocks ? (
              <div>Loading document...</div>
            ) : (
              <DocumentEditor
                editorKey={editorKey}
                initialContent={loadedBlocks ?? editorBlocks}
                onBlocksChange={setEditorBlocks}
              />
            )}
          </div>

          {error ? <p className="popup__error">{error}</p> : null}
        </div>

        <div className="popup__footer popup__footer--end" />
      </div>
    </div>
  );
}
