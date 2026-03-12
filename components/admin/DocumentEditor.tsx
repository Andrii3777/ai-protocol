"use client";

import { Block, PartialBlock } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { useMemo, useRef } from "react";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";

import {
  createBookmarkEmbedBlock,
  createYouTubeEmbedBlock,
  documentSchema,
  getBookmarkUrlFromBlock,
  getYouTubeUrlFromBlock,
} from "@/components/documents/blocknoteSchema";
import { createEmptyLinkPreview, LinkPreviewData } from "@/lib/link-preview";

type DocumentEditorProps = {
  initialContent?: unknown[];
  editorKey: string;
  onBlocksChange: (blocks: unknown[]) => void;
};

function toInitialContent(blocks?: unknown[]) {
  if (!blocks || blocks.length === 0) {
    return undefined;
  }

  return blocks as PartialBlock[];
}

export function DocumentEditor({
  initialContent,
  editorKey,
  onBlocksChange,
}: DocumentEditorProps) {
  const isAutoEmbeddingRef = useRef(false);
  const processingBlockIdsRef = useRef(new Set<string>());

  const resolvedInitialContent = useMemo(
    () => toInitialContent(initialContent),
    [initialContent],
  );
  const editor = useCreateBlockNote(
    {
      initialContent: resolvedInitialContent,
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
        const currentBlockText = getYouTubeUrlFromBlock(
          currentBlock as Block<any, any, any>,
        );

        if (
          currentBlock.type === "paragraph" &&
          (!currentBlockText ||
            currentBlockText.text === pastedText ||
            !currentBlock.content?.length)
        ) {
          editor.replaceBlocks([currentBlock], [replacement]);
        } else {
          const insertedBlocks = editor.insertBlocks(
            [replacement],
            currentBlock,
            "after",
          );
          const insertedBlock = insertedBlocks[0];

          if (insertedBlock) {
            editor.setTextCursorPosition(insertedBlock, "end");
          }
        }

        return true;
      },
    },
    [editorKey],
  );

  async function loadLinkPreview(url: string): Promise<LinkPreviewData> {
    try {
      const response = await fetch(
        `/api/link-preview?url=${encodeURIComponent(url)}`,
      );

      if (!response.ok) {
        throw new Error("Failed to load preview.");
      }

      return (await response.json()) as LinkPreviewData;
    } catch {
      return createEmptyLinkPreview(url);
    }
  }

  function handleEditorChange() {
    onBlocksChange(editor.document as unknown[]);

    if (isAutoEmbeddingRef.current) {
      isAutoEmbeddingRef.current = false;
      return;
    }

    const candidate = editor.document.find((block) =>
      getYouTubeUrlFromBlock(block as Block<any, any, any>),
    );

    if (!candidate) {
      return;
    }

    const match = getYouTubeUrlFromBlock(candidate as Block<any, any, any>);

    if (!match) {
      return;
    }

    isAutoEmbeddingRef.current = true;
    editor.replaceBlocks(
      [candidate],
      [createYouTubeEmbedBlock(match.text, match.videoId)],
    );

    return;

    let bookmarkBlock: Block<any, any, any> | null = null;
    let bookmarkUrl: string | null = null;

    for (const block of editor.document) {
      const candidateUrl = getBookmarkUrlFromBlock(
        block as Block<any, any, any>,
      );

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
        editor.replaceBlocks(
          [resolvedBookmarkBlock],
          [createBookmarkEmbedBlock(preview)],
        );
      })
      .finally(() => {
        processingBlockIdsRef.current.delete(bookmarkBlockId);
      });
  }

  return <BlockNoteView editor={editor} onChange={handleEditorChange} />;
}
