import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";

import { AdminTreeClient } from "@/app/admin/AdminTreeClient";
import { prisma } from "@/lib/prisma";

// Cache the admin tree data for 1 minute to reduce database load
const getCachedAdminTree = unstable_cache(
  async () => {
    return getAdminTreeData();
  },
  ["admin-tree"],
  {
    revalidate: 60, // Cache for 1 minute
    tags: ["admin-tree"],
  },
);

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
    badges: string[];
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

async function getAdminTreeData() {
  // Use parallel queries for better performance
  const [categories, items, documents] = await Promise.all([
    // Optimized recursive query with proper indexing
    prisma.$queryRaw<CategoryRow[]>(Prisma.sql`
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
    `),

    // Simplified item query
    prisma.item.findMany({
      select: {
        id: true,
        title: true,
        badges: true,
        description: true,
        image: true,
        link: true,
        order: true,
        categoryId: true,
      },
      orderBy: [{ order: "asc" }, { title: "asc" }],
    }),

    // Simplified document query - exclude blocks for initial load
    prisma.document.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        categoryId: true,
        itemId: true,
        // Don't load blocks initially - load on demand
      },
      orderBy: [{ createdAt: "asc" }, { title: "asc" }],
    }),
  ]);

  // Build maps for efficient lookup
  const itemMap = new Map<string, TreeCategory["items"]>(
    items.map((item) => [
      item.categoryId,
      items
        .filter((i) => i.categoryId === item.categoryId)
        .map((i) => ({
          id: i.id,
          title: i.title,
          badges: i.badges,
          description: i.description,
          image: i.image,
          link: i.link,
          order: i.order,
          documents: [], // Will be populated separately
        })),
    ]),
  );

  const documentMap = new Map<string, TreeCategory["documents"]>(
    categories.map((category) => [
      category.id,
      documents
        .filter((doc) => doc.categoryId === category.id)
        .map((doc) => ({
          id: doc.id,
          title: doc.title,
          slug: doc.slug,
          categoryId: doc.categoryId,
          blocks: [], // Load blocks on demand
        })),
    ]),
  );

  const itemDocumentMap = new Map<
    string,
    TreeCategory["items"][number]["documents"]
  >(
    items.map((item) => [
      item.id,
      documents
        .filter((doc) => doc.itemId === item.id)
        .map((doc) => ({
          id: doc.id,
          title: doc.title,
          slug: doc.slug,
          itemId: doc.itemId,
          blocks: [], // Load blocks on demand
        })),
    ]),
  );

  // Build tree structure
  const categoryMap = new Map<string, TreeCategory>();
  for (const category of categories) {
    categoryMap.set(category.id, {
      ...category,
      children: [],
      items: itemMap.get(category.id) || [],
      documents: documentMap.get(category.id) || [],
    });
  }

  // Add item documents
  for (const [categoryId, categoryItems] of itemMap.entries()) {
    const category = categoryMap.get(categoryId);
    if (category) {
      category.items = categoryItems.map((item) => ({
        ...item,
        documents: itemDocumentMap.get(item.id) || [],
      }));
    }
  }

  // Build hierarchical structure
  const roots: TreeCategory[] = [];
  for (const category of categories) {
    const current = categoryMap.get(category.id);
    if (!current) continue;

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
  // Use cached data instead of fresh fetch every time
  const tree = await getCachedAdminTree();

  return (
    <section className="admin-page">
      <div className="admin-page__header">
        <div className="admin-page__copy">
          <p className="admin-page__eyebrow">Admin Panel</p>
          <h1 className="admin-page__title">
            Manage the full AI knowledge tree.
          </h1>
          <p className="admin-page__description">
            Categories, tools, and documents are shown fully expanded for fast
            structure edits.
          </p>
        </div>
      </div>

      <AdminTreeClient tree={tree} />
    </section>
  );
}
