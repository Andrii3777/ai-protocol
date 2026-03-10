import { Prisma } from "@prisma/client";

type StoredBlock = Record<string, unknown>;

type PersistedBlockRow = {
  type: string;
  content: Prisma.JsonValue;
};

export function sanitizeBlocks(blocks: unknown[] | undefined) {
  if (!blocks) {
    return [];
  }

  return blocks.filter(
    (block): block is StoredBlock =>
      typeof block === "object" && block !== null && !Array.isArray(block),
  );
}

export function toDocumentBlockRows(blocks: unknown[] | undefined) {
  return sanitizeBlocks(blocks).map((block, index) => ({
    type: typeof block.type === "string" ? block.type : "paragraph",
    content: block as Prisma.InputJsonValue,
    order: index,
  }));
}

export function fromDocumentBlockRows(blocks: PersistedBlockRow[]) {
  return blocks.map((block) => {
    if (block.content && typeof block.content === "object" && !Array.isArray(block.content)) {
      const content = block.content as StoredBlock;
      return "type" in content ? content : { type: block.type, ...content };
    }

    return { type: block.type };
  });
}
