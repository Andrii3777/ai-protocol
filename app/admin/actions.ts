"use server";

import { Badge } from "@prisma/client";
import { revalidatePath } from "next/cache";
import * as cheerio from "cheerio";

import { fromDocumentBlockRows, toDocumentBlockRows } from "@/lib/document-blocks";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { isValidExternalUrl, requireDocumentParent } from "@/lib/validators";

type ActionResult<T = undefined> = {
  ok: boolean;
  message?: string;
  data?: T;
};

function clampIndex(index: number, max: number) {
  return Math.min(Math.max(index, 0), max);
}

async function reorderCategories(
  parentId: string | null,
  targetId: string,
  siblingIds: string[],
  positionIndex: number,
) {
  const siblings = await prisma.category.findMany({
    where: {
      parentId,
      NOT: { id: targetId },
    },
    select: {
      id: true,
    },
    orderBy: [{ order: "asc" }, { name: "asc" }],
  });

  const knownSiblingIds = new Set(siblings.map((sibling) => sibling.id));
  const orderedSiblingIds = siblingIds.filter((id) => knownSiblingIds.has(id));
  const missingSiblingIds = siblings
    .map((sibling) => sibling.id)
    .filter((id) => !orderedSiblingIds.includes(id));
  const finalIds = [...orderedSiblingIds, ...missingSiblingIds];
  finalIds.splice(clampIndex(positionIndex, finalIds.length), 0, targetId);

  await prisma.$transaction(
    finalIds.map((id, index) =>
      prisma.category.update({
        where: { id },
        data: { order: index },
      }),
    ),
  );
}

async function reorderTools(
  categoryId: string,
  targetId: string,
  siblingIds: string[],
  positionIndex: number,
) {
  const siblings = await prisma.item.findMany({
    where: {
      categoryId,
      NOT: { id: targetId },
    },
    select: {
      id: true,
    },
    orderBy: [{ order: "asc" }, { title: "asc" }],
  });

  const knownSiblingIds = new Set(siblings.map((sibling) => sibling.id));
  const orderedSiblingIds = siblingIds.filter((id) => knownSiblingIds.has(id));
  const missingSiblingIds = siblings.map((sibling) => sibling.id).filter((id) => !orderedSiblingIds.includes(id));
  const finalIds = [...orderedSiblingIds, ...missingSiblingIds];
  finalIds.splice(clampIndex(positionIndex, finalIds.length), 0, targetId);

  await prisma.$transaction(
    finalIds.map((id, index) =>
      prisma.item.update({
        where: { id },
        data: { order: index },
      }),
    ),
  );
}

async function makeUniqueCategorySlug(name: string, parentId: string | null, excludeId?: string) {
  const base = slugify(name);

  if (!base) {
    throw new Error("Category name must contain letters or numbers.");
  }

  let candidate = base;
  let suffix = 2;

  for (; ;) {
    const existing = await prisma.category.findFirst({
      where: {
        parentId,
        slug: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return candidate;
    }

    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

async function makeUniqueDocumentSlug(title: string, excludeId?: string) {
  const base = slugify(title);

  if (!base) {
    throw new Error("Document title must contain letters or numbers.");
  }

  let candidate = base;
  let suffix = 2;

  for (; ;) {
    const existing = await prisma.document.findFirst({
      where: {
        slug: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return candidate;
    }

    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function extractToolMetadata(
  link: string,
): Promise<ActionResult<{ title: string; description: string; image: string }>> {
  await requireAdminSession();

  if (!isValidExternalUrl(link)) {
    return {
      ok: false,
      message: "Link must start with http:// or https://.",
    };
  }

  try {
    const response = await fetch(link, {
      headers: {
        "user-agent": "CodeIT AI Protocol Metadata Fetcher",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        message: `Metadata request failed with status ${response.status}.`,
      };
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    const title =
      $('meta[property="og:title"]').attr("content")?.trim() ||
      $("title").text().trim() ||
      "";
    const description =
      $('meta[property="og:description"]').attr("content")?.trim() ||
      $('meta[name="description"]').attr("content")?.trim() ||
      "";
    const imageCandidate =
      $('meta[property="og:image"]').attr("content")?.trim() ||
      $('link[rel="icon"]').attr("href")?.trim() ||
      $('link[rel="shortcut icon"]').attr("href")?.trim() ||
      "";

    return {
      ok: true,
      data: {
        title,
        description,
        image: imageCandidate ? new URL(imageCandidate, link).toString() : "",
      },
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to fetch metadata.",
    };
  }
}

export async function saveCategory(input: {
  id?: string;
  name: string;
  description?: string;
  emoji: string;
  parentId?: string | null;
  siblingIds?: string[];
  positionIndex?: number;
}): Promise<ActionResult> {
  await requireAdminSession();

  try {
    const name = input.name.trim();
    let emoji = input.emoji.trim();
    
    if (emoji) {
      if (typeof Intl !== "undefined" && Intl.Segmenter) {
        const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
        const segments = Array.from(segmenter.segment(emoji));
        if (segments.length > 0) {
          emoji = segments[0].segment;
        }
      } else {
        emoji = Array.from(emoji)[0] ?? "";
      }
    }

    const description = input.description?.trim() || null;
    const parentId = input.parentId || null;
    const siblingIds = input.siblingIds ?? [];

    if (!name) {
      return { ok: false, message: "Category name is required." };
    }

    if (!emoji) {
      return { ok: false, message: "Emoji is required." };
    }

    const slug = await makeUniqueCategorySlug(name, parentId, input.id);

    let categoryId = input.id;

    if (input.id) {
      await prisma.category.update({
        where: { id: input.id },
        data: { name, slug, description, emoji, parentId },
      });
    } else {
      const category = await prisma.category.create({
        data: { name, slug, description, emoji, parentId },
        select: { id: true },
      });
      categoryId = category.id;
    }

    if (!categoryId) {
      return { ok: false, message: "Failed to resolve category id." };
    }

    await reorderCategories(parentId, categoryId, siblingIds, input.positionIndex ?? siblingIds.length);

    revalidatePath("/");
    revalidatePath("/admin");

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to save category.",
    };
  }
}

export async function saveTool(input: {
  id?: string;
  categoryId: string;
  title: string;
  description?: string;
  image?: string;
  link: string;
  badges?: string[];
  siblingIds?: string[];
  positionIndex?: number;
}): Promise<ActionResult> {
  await requireAdminSession();

  try {
    const title = input.title.trim();
    const description = input.description?.trim() || null;
    const image = input.image?.trim() || null;
    const link = input.link.trim();
    const badges = (input.badges ?? []).filter((badge): badge is Badge => Object.values(Badge).includes(badge as Badge));
    const siblingIds = input.siblingIds ?? [];

    if (!title) {
      return { ok: false, message: "Tool title is required." };
    }

    if (!isValidExternalUrl(link)) {
      return { ok: false, message: "Tool link must start with http:// or https://." };
    }

    let itemId = input.id;

    if (input.id) {
      await prisma.item.update({
        where: { id: input.id },
        data: { categoryId: input.categoryId, title, description, image, link, badges },
      });
    } else {
      const item = await prisma.item.create({
        data: { categoryId: input.categoryId, title, description, image, link, badges },
        select: { id: true },
      });
      itemId = item.id;
    }

    if (!itemId) {
      return { ok: false, message: "Failed to resolve tool id." };
    }

    await reorderTools(input.categoryId, itemId, siblingIds, input.positionIndex ?? siblingIds.length);

    revalidatePath("/admin");

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to save tool.",
    };
  }
}

export async function saveDocument(input: {
  id?: string;
  title: string;
  categoryId?: string | null;
  itemId?: string | null;
  blocks?: unknown[];
}): Promise<ActionResult> {
  await requireAdminSession();

  try {
    const title = input.title.trim();
    const categoryId = input.categoryId || null;
    const itemId = input.itemId || null;
    const blockRows = toDocumentBlockRows(input.blocks);

    if (!title) {
      return { ok: false, message: "Document title is required." };
    }

    if (!requireDocumentParent(itemId, categoryId)) {
      return {
        ok: false,
        message: "Document must belong to exactly one parent: a category or a tool.",
      };
    }

    const slug = await makeUniqueDocumentSlug(title, input.id);

    if (input.id) {
      await prisma.$transaction(async (tx) => {
        await tx.document.update({
          where: { id: input.id },
          data: {
            title,
            slug,
            categoryId,
            itemId,
            cachedBlocks: input.blocks ? (input.blocks as any) : undefined,
          },
        });

        if (input.blocks) {
          await tx.documentBlock.deleteMany({
            where: { documentId: input.id },
          });

          if (blockRows.length > 0) {
            await tx.documentBlock.createMany({
              data: blockRows.map((block) => ({
                ...block,
                documentId: input.id as string,
              })),
            });
          }
        }
      });
    } else {
      await prisma.$transaction(async (tx) => {
        const document = await tx.document.create({
          data: {
            title,
            slug,
            categoryId,
            itemId,
            cachedBlocks: input.blocks ? (input.blocks as any) : undefined,
          },
          select: { id: true },
        });

        if (blockRows.length > 0) {
          await tx.documentBlock.createMany({
            data: blockRows.map((block) => ({
              ...block,
              documentId: document.id,
            })),
          });
        }
      });
    }

    revalidatePath("/admin");
    revalidatePath(`/docs/${slug}`);

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to save document.",
    };
  }
}

export async function getDocumentBlocks(documentId: string): Promise<ActionResult<{ blocks: unknown[] }>> {
  await requireAdminSession();

  try {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: {
        cachedBlocks: true,
        blocks: {
          select: {
            type: true,
            content: true,
          },
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    if (!document) {
      return { ok: false, message: "Document not found." };
    }

    const blocks = document.cachedBlocks
      ? (document.cachedBlocks as any)
      : fromDocumentBlockRows(document.blocks);

    return {
      ok: true,
      data: {
        blocks,
      },
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to load document blocks.",
    };
  }
}

export async function deleteEntity(input: {
  type: "category" | "item" | "document";
  id: string;
}): Promise<ActionResult> {
  await requireAdminSession();

  try {
    if (input.type === "category") {
      await prisma.category.delete({ where: { id: input.id } });
    } else if (input.type === "item") {
      await prisma.item.delete({ where: { id: input.id } });
    } else {
      await prisma.document.delete({ where: { id: input.id } });
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to delete entity.",
    };
  }
}
