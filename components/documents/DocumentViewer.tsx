"use client";

import { PartialBlock } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";

type DocumentViewerProps = {
  blocks: unknown[];
};

export function DocumentViewer({ blocks }: DocumentViewerProps) {
  const editor = useCreateBlockNote({
    initialContent: (blocks.length > 0 ? blocks : undefined) as PartialBlock[] | undefined,
  });

  return <BlockNoteView editable={false} editor={editor} />;
}
