"use client";

import { PartialBlock } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { useState } from "react";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";

import { documentSchema } from "@/components/documents/blocknoteSchema";

type DocumentViewerProps = {
  blocks: unknown[];
};

export function DocumentViewer({ blocks }: DocumentViewerProps) {
  const editor = useCreateBlockNote({
    initialContent: (blocks.length > 0 ? blocks : undefined) as
      | PartialBlock[]
      | undefined,
    schema: documentSchema,
  });
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );

  async function handleCopy() {
    try {
      const html = await editor.blocksToHTMLLossy(editor.document);
      const temp = document.createElement("div");
      temp.innerHTML = html;
      const plain = temp.innerText;

      if ("ClipboardItem" in window) {
        const clipboardItem = new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([plain], { type: "text/plain" }),
        });

        await navigator.clipboard.write([clipboardItem]);
      } else {
        await navigator.clipboard.writeText(plain);
      }

      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("error");
      window.setTimeout(() => setCopyState("idle"), 2000);
    }
  }

  return (
    <div className="document-viewer">
      <button
        aria-label={copyState === "copied" ? "Copied" : "Copy document content"}
        className="document-viewer__copy-button"
        data-state={copyState}
        onClick={handleCopy}
        title={copyState === "copied" ? "Copied" : "Copy"}
        type="button"
      >
        {copyState === "copied" ? (
          <svg
            aria-hidden="true"
            className="document-viewer__copy-icon"
            viewBox="0 0 24 24"
          >
            <path
              d="M5 12.5 9.2 16.7 19 7.3"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            className="document-viewer__copy-icon"
            viewBox="0 0 24 24"
          >
            <path
              d="M9 9a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
            <path
              d="M6 15H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
        )}
      </button>

      <BlockNoteView editable={false} editor={editor} />
    </div>
  );
}
