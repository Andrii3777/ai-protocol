import { Prisma } from "@prisma/client";
import { unstable_noStore as noStore } from "next/cache";

import { AdminTreeClient } from "@/app/admin/AdminTreeClient";
import { fromDocumentBlockRows } from "@/lib/document-blocks";
import { prisma } from "@/lib/prisma";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  emoji: string;
  parentId: string | null;
  order: number;
  depth: number;
};

type TreeCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  emoji: string;
  parentId: string | null;
  order: number;
  depth: number;
  children: TreeCategory[];
  items: {
    id: string;
    title: string;
    badge: string | null;
    description: string | null;
    image: string | null;
    link: string;
    order: number;
    documents: {
      id: string;
      title: string;
      slug: string;
      itemId: string | null;
      blocks: unknown[];
    }[];
  }[];
  documents: {
    id: string;
    title: string;
    slug: string;
    categoryId: string | null;
    blocks: unknown[];
  }[];
};

async function getAdminTree() {
  noStore();

  const categories = await prisma.$queryRaw<CategoryRow[]>(Prisma.sql`
    WITH RECURSIVE category_tree AS (
      SELECT
        c."id",
        c."name",
        c."slug",
        c."description",
        c."emoji",
        c."parentId",
        c."order",
        0 AS depth
      FROM "Category" c
      WHERE c."parentId" IS NULL

      UNION ALL

      SELECT
        child."id",
        child."name",
        child."slug",
        child."description",
        child."emoji",
        child."parentId",
        child."order",
        parent.depth + 1 AS depth
      FROM "Category" child
      INNER JOIN category_tree parent ON child."parentId" = parent."id"
    )
    SELECT *
    FROM category_tree
    ORDER BY depth ASC, "order" ASC, "name" ASC
  `);

  const [items, documents] = await Promise.all([
    prisma.item.findMany({
      select: {
        id: true,
        title: true,
        badge: true,
        description: true,
        image: true,
        link: true,
        order: true,
        categoryId: true,
      },
      orderBy: [{ order: "asc" }, { title: "asc" }],
    }),
    prisma.document.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        categoryId: true,
        itemId: true,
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
      orderBy: [{ createdAt: "asc" }, { title: "asc" }],
    }),
  ]);

  const itemMap = new Map<string, TreeCategory["items"]>();
  for (const item of items) {
    const list = itemMap.get(item.categoryId) ?? [];
    list.push({
      id: item.id,
      title: item.title,
      badge: item.badge,
      description: item.description,
      image: item.image,
      link: item.link,
      order: item.order,
      documents: [],
    });
    itemMap.set(item.categoryId, list);
  }

  const documentMap = new Map<string, TreeCategory["documents"]>();
  const itemDocumentMap = new Map<string, TreeCategory["items"][number]["documents"]>();
  for (const document of documents) {
    if (document.categoryId) {
      const list = documentMap.get(document.categoryId) ?? [];
      list.push({
        id: document.id,
        title: document.title,
        slug: document.slug,
        categoryId: document.categoryId,
        blocks: fromDocumentBlockRows(document.blocks),
      });
      documentMap.set(document.categoryId, list);
    }

    if (document.itemId) {
      const list = itemDocumentMap.get(document.itemId) ?? [];
      list.push({
        id: document.id,
        title: document.title,
        slug: document.slug,
        itemId: document.itemId,
        blocks: fromDocumentBlockRows(document.blocks),
      });
      itemDocumentMap.set(document.itemId, list);
    }
  }

  for (const [categoryId, categoryItems] of itemMap.entries()) {
    itemMap.set(
      categoryId,
      categoryItems.map((item) => ({
        ...item,
        documents: itemDocumentMap.get(item.id) ?? [],
      })),
    );
  }

  const categoryMap = new Map<string, TreeCategory>();
  for (const category of categories) {
    categoryMap.set(category.id, {
      ...category,
      children: [],
      items: itemMap.get(category.id) ?? [],
      documents: documentMap.get(category.id) ?? [],
    });
  }

  const roots: TreeCategory[] = [];

  for (const category of categories) {
    const current = categoryMap.get(category.id);

    if (!current) {
      continue;
    }

    if (category.parentId) {
      const parent = categoryMap.get(category.parentId);

      if (parent) {
        parent.children.push(current);
      }
    } else {
      roots.push(current);
    }
  }

  return roots;
}

export default async function AdminPage() {
  const tree = await getAdminTree();

  return (
    <section className="admin-page">
      <div className="admin-page__header">
        <div className="admin-page__copy">
          <p className="admin-page__eyebrow">Admin Panel</p>
          <h1 className="admin-page__title">Manage the full AI knowledge tree.</h1>
          <p className="admin-page__description">
            Categories, tools, and documents are shown fully expanded for fast structure edits.
          </p>
        </div>

      </div>

      <AdminTreeClient tree={tree} />
    </section>
  );
}
