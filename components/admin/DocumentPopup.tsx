"use client";

import { Block, PartialBlock } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { saveDocument } from "@/app/admin/actions";
import { useLockBodyScroll } from "@/components/admin/useLockBodyScroll";
import {
  createBookmarkEmbedBlock,
  createYouTubeEmbedBlock,
  documentSchema,
  getBookmarkUrlFromBlock,
  getYouTubeUrlFromBlock,
} from "@/components/documents/blocknoteSchema";
import { createEmptyLinkPreview, LinkPreviewData } from "@/lib/link-preview";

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
  const isAutoEmbeddingRef = useRef(false);
  const processingBlockIdsRef = useRef(new Set<string>());

  useLockBodyScroll(open);

  const initialContent = useMemo(() => toInitialContent(document?.blocks), [document?.blocks]);
  const editor = useCreateBlockNote(
    {
      initialContent,
      schema: documentSchema,
      pasteHandler: ({ event, editor, defaultPasteHandler }) => {
        const pastedText = event.clipboardData?.getData("text/plain")?.trim();
        const match = pastedText
          ? getYouTubeUrlFromBlock({
              type: "paragraph",
              content: [{ text: pastedText }],
            })
          : null;

        if (!match) {
          return defaultPasteHandler();
        }

        event.preventDefault();

        const currentBlock = editor.getTextCursorPosition().block;
        const replacement = createYouTubeEmbedBlock(match.text, match.videoId);
        const currentBlockText = getYouTubeUrlFromBlock(currentBlock as Block<any, any, any>);

        if (
          currentBlock.type === "paragraph" &&
          (!currentBlockText || currentBlockText.text === pastedText || !currentBlock.content?.length)
        ) {
          editor.replaceBlocks([currentBlock], [replacement]);
        } else {
          const insertedBlocks = editor.insertBlocks([replacement], currentBlock, "after");
          const insertedBlock = insertedBlocks[0];

          if (insertedBlock) {
            editor.setTextCursorPosition(insertedBlock, "end");
          }
        }

        return true;
      },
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

  async function loadLinkPreview(url: string): Promise<LinkPreviewData> {
    try {
      const response = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);

      if (!response.ok) {
        throw new Error("Failed to load preview.");
      }

      return (await response.json()) as LinkPreviewData;
    } catch {
      return createEmptyLinkPreview(url);
    }
  }

  function handleEditorChange() {
    if (isAutoEmbeddingRef.current) {
      isAutoEmbeddingRef.current = false;
      return;
    }

    const candidate = editor.document.find((block) => getYouTubeUrlFromBlock(block as Block<any, any, any>));

    if (!candidate) {
      return;
    }

    const match = getYouTubeUrlFromBlock(candidate as Block<any, any, any>);

    if (!match) {
      return;
    }

    isAutoEmbeddingRef.current = true;
    editor.replaceBlocks([candidate], [createYouTubeEmbedBlock(match.text, match.videoId)]);

    return;

    let bookmarkBlock: Block<any, any, any> | null = null;
    let bookmarkUrl: string | null = null;

    for (const block of editor.document) {
      const candidateUrl = getBookmarkUrlFromBlock(block as Block<any, any, any>);

      if (candidateUrl) {
        bookmarkBlock = block as Block<any, any, any>;
        bookmarkUrl = candidateUrl;
        break;
      }
    }

    if (!bookmarkBlock || !bookmarkUrl) {
      return;
    }

    const resolvedBookmarkBlock = bookmarkBlock!;
    const resolvedBookmarkUrl = bookmarkUrl!;
    const bookmarkBlockId = resolvedBookmarkBlock.id;

    if (processingBlockIdsRef.current.has(bookmarkBlockId)) {
      return;
    }

    processingBlockIdsRef.current.add(bookmarkBlockId);

    void loadLinkPreview(resolvedBookmarkUrl)
      .then((preview) => {
        isAutoEmbeddingRef.current = true;
        editor.replaceBlocks([resolvedBookmarkBlock], [createBookmarkEmbedBlock(preview)]);
      })
      .finally(() => {
        processingBlockIdsRef.current.delete(bookmarkBlockId);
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
            <BlockNoteView editor={editor} onChange={handleEditorChange} />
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
