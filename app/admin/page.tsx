import Link from "next/link";
import { Prisma } from "@prisma/client";
import { unstable_noStore as noStore } from "next/cache";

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
  }[];
  documents: {
    id: string;
    title: string;
    slug: string;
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
      },
      where: {
        categoryId: {
          not: null,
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
    });
    itemMap.set(item.categoryId, list);
  }

  const documentMap = new Map<string, TreeCategory["documents"]>();
  for (const document of documents) {
    if (!document.categoryId) {
      continue;
    }

    const list = documentMap.get(document.categoryId) ?? [];
    list.push({
      id: document.id,
      title: document.title,
      slug: document.slug,
    });
    documentMap.set(document.categoryId, list);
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

type CategoryNodeProps = {
  category: TreeCategory;
};

function CategoryNode({ category }: CategoryNodeProps) {
  return (
    <li className="tree-node">
      <article className="tree-card">
        <div className="tree-card__content">
          <div className="tree-card__title-row">
            <span className="tree-card__emoji" aria-hidden="true">
              {category.emoji}
            </span>
            <div>
              <h2 className="tree-card__title">{category.name}</h2>
              <p className="tree-card__slug">/{category.slug}</p>
            </div>
          </div>

          {category.description ? (
            <p className="tree-card__description">{category.description}</p>
          ) : null}

          <div className="tree-card__meta">
            <span>{category.children.length} subcategories</span>
            <span>{category.items.length} tools</span>
            <span>{category.documents.length} documents</span>
          </div>
        </div>

        <div className="tree-card__actions">
          <button className="tree-action" type="button">
            Edit
          </button>
          <button className="tree-action" type="button">
            Add
          </button>
          <button className="tree-action tree-action--danger" type="button">
            Delete
          </button>
        </div>
      </article>

      {category.items.length > 0 ? (
        <ul className="tree-leaf-list">
          {category.items.map((item) => (
            <li key={item.id} className="tree-leaf">
              <div className="tree-leaf__content">
                <span className="tree-leaf__type">Tool</span>
                <span className="tree-leaf__title">{item.title}</span>
                {item.badge ? <span className="tree-leaf__badge">{item.badge}</span> : null}
              </div>

              <div className="tree-leaf__actions">
                <button className="tree-action" type="button">
                  Edit
                </button>
                <button className="tree-action" type="button">
                  Add
                </button>
                <button className="tree-action tree-action--danger" type="button">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {category.documents.length > 0 ? (
        <ul className="tree-leaf-list">
          {category.documents.map((document) => (
            <li key={document.id} className="tree-leaf">
              <div className="tree-leaf__content">
                <span className="tree-leaf__type">Document</span>
                <Link className="tree-leaf__title tree-leaf__title--link" href={`/docs/${document.slug}`}>
                  {document.title}
                </Link>
              </div>

              <div className="tree-leaf__actions">
                <button className="tree-action" type="button">
                  Edit
                </button>
                <button className="tree-action" type="button">
                  Add
                </button>
                <button className="tree-action tree-action--danger" type="button">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {category.children.length > 0 ? (
        <ul className="tree-children">
          {category.children.map((child) => (
            <CategoryNode key={child.id} category={child} />
          ))}
        </ul>
      ) : null}
    </li>
  );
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

        <div className="admin-page__root-actions">
          <button className="tree-action tree-action--solid" type="button">
            Add Root Category
          </button>
          <button className="tree-action" type="button">
            Add Tool
          </button>
          <button className="tree-action" type="button">
            Add Document
          </button>
        </div>
      </div>

      {tree.length > 0 ? (
        <ul className="tree-root">
          {tree.map((category) => (
            <CategoryNode key={category.id} category={category} />
          ))}
        </ul>
      ) : (
        <div className="admin-page__empty">
          <h2 className="admin-page__empty-title">No content yet</h2>
          <p className="admin-page__empty-copy">
            Start by adding a root category, then expand the tree with tools and documents.
          </p>
        </div>
      )}
    </section>
  );
}
