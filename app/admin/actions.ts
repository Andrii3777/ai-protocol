"use server";

import { Badge } from "@prisma/client";
import { revalidatePath } from "next/cache";
import * as cheerio from "cheerio";

import { toDocumentBlockRows } from "@/lib/document-blocks";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { isValidExternalUrl, requireDocumentParent } from "@/lib/validators";

type ActionResult<T = undefined> = {
  ok: boolean;
  message?: string;
  data?: T;
};

async function makeUniqueCategorySlug(name: string, parentId: string | null, excludeId?: string) {
  const base = slugify(name);

  if (!base) {
    throw new Error("Category name must contain letters or numbers.");
  }

  let candidate = base;
  let suffix = 2;

  for (;;) {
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

  for (;;) {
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
  order?: number;
}): Promise<ActionResult> {
  try {
    const name = input.name.trim();
    const emoji = input.emoji.trim();
    const description = input.description?.trim() || null;
    const parentId = input.parentId || null;
    const order = input.order ?? 0;

    if (!name) {
      return { ok: false, message: "Category name is required." };
    }

    if (!emoji) {
      return { ok: false, message: "Emoji is required." };
    }

    const slug = await makeUniqueCategorySlug(name, parentId, input.id);

    if (input.id) {
      await prisma.category.update({
        where: { id: input.id },
        data: { name, slug, description, emoji, parentId, order },
      });
    } else {
      await prisma.category.create({
        data: { name, slug, description, emoji, parentId, order },
      });
    }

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
  badge?: string | null;
  order?: number;
}): Promise<ActionResult> {
  try {
    const title = input.title.trim();
    const description = input.description?.trim() || null;
    const image = input.image?.trim() || null;
    const link = input.link.trim();
    const order = input.order ?? 0;
    const badge = input.badge ? (input.badge as Badge) : null;

    if (!title) {
      return { ok: false, message: "Tool title is required." };
    }

    if (!isValidExternalUrl(link)) {
      return { ok: false, message: "Tool link must start with http:// or https://." };
    }

    if (input.id) {
      await prisma.item.update({
        where: { id: input.id },
        data: { categoryId: input.categoryId, title, description, image, link, badge, order },
      });
    } else {
      await prisma.item.create({
        data: { categoryId: input.categoryId, title, description, image, link, badge, order },
      });
    }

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
          data: { title, slug, categoryId, itemId },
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
          data: { title, slug, categoryId, itemId },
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

export async function deleteEntity(input: {
  type: "category" | "item" | "document";
  id: string;
}): Promise<ActionResult> {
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
