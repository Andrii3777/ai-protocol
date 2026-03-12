"use client";

import { Badge } from "@/lib/types";
import Link from "next/link";
import { useState, useTransition } from "react";

import { DeleteConfirmPopup } from "@/components/admin/DeleteConfirmPopup";
import dynamic from "next/dynamic";
import { getToolBadgeMeta } from "@/lib/tool-badges";

const CategoryPopup = dynamic(
  () =>
    import("@/components/admin/CategoryPopup").then((mod) => mod.CategoryPopup),
  { ssr: false },
);

const ToolPopup = dynamic(
  () => import("@/components/admin/ToolPopup").then((mod) => mod.ToolPopup),
  { ssr: false },
);

const DocumentPopup = dynamic(
  () =>
    import("@/components/admin/DocumentPopup").then((mod) => mod.DocumentPopup),
  { ssr: false },
);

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
    }[];
  }[];
  documents: {
    id: string;
    title: string;
    slug: string;
    categoryId: string | null;
  }[];
};

type SiblingOption = {
  id: string;
  label: string;
};

type PopupState =
  | { type: "none" }
  | {
      type: "category-create";
      parentId: string | null;
      siblings: SiblingOption[];
    }
  | {
      type: "category-edit";
      category: {
        id: string;
        name: string;
        description: string | null;
        emoji: string;
        parentId: string | null;
      };
      siblings: SiblingOption[];
    }
  | {
      type: "tool-create";
      categoryId: string;
      siblings: SiblingOption[];
    }
  | {
      type: "tool-edit";
      categoryId: string;
      item: {
        id: string;
        title: string;
        description: string | null;
        image: string | null;
        link: string;
        badges: string[];
      };
      siblings: SiblingOption[];
    }
  | {
      type: "document-create";
      categoryId?: string | null;
      itemId?: string | null;
    }
  | {
      type: "document-edit";
      document: {
        id: string;
        title: string;
        categoryId?: string | null;
        itemId?: string | null;
      };
    };

type DeletePopupState =
  | { open: false }
  | {
      open: true;
      entityType: "category" | "item" | "document";
      entityId: string;
      title: string;
      message: string;
      confirmLabel: string;
    };

type AdminTreeClientProps = {
  tree: TreeCategory[];
};

function toCategorySiblings(categories: TreeCategory[]): SiblingOption[] {
  return categories.map((category) => ({
    id: category.id,
    label: category.name,
  }));
}

function toToolSiblings(items: TreeCategory["items"]): SiblingOption[] {
  return items.map((item) => ({
    id: item.id,
    label: item.title,
  }));
}

export function AdminTreeClient({ tree }: AdminTreeClientProps) {
  const [popup, setPopup] = useState<PopupState>({ type: "none" });
  const [deletePopup, setDeletePopup] = useState<DeletePopupState>({
    open: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending] = useTransition();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  function closePopup() {
    setPopup({ type: "none" });
  }

  function closeDeletePopup() {
    setDeletePopup({ open: false });
  }

  function handleDeleteRequest(
    type: "category" | "item" | "document",
    id: string,
    options: {
      title: string;
      message: string;
      confirmLabel: string;
    },
  ) {
    setError(null);
    setDeletePopup({
      open: true,
      entityType: type,
      entityId: id,
      title: options.title,
      message: options.message,
      confirmLabel: options.confirmLabel,
    });
  }

  function isExpanded(key: string, defaultValue: boolean) {
    return expanded[key] ?? defaultValue;
  }

  function toggleExpanded(key: string, defaultValue: boolean) {
    setExpanded((current) => ({
      ...current,
      [key]: !(current[key] ?? defaultValue),
    }));
  }

  function ToolNode({
    categoryId,
    item,
    siblings,
  }: {
    categoryId: string;
    item: TreeCategory["items"][number];
    siblings: SiblingOption[];
  }) {
    const toolKey = `tool:${item.id}`;
    const toolExpanded = isExpanded(toolKey, false);
    const hasDocuments = item.documents.length > 0;

    return (
      <li className="tree-branch">
        <div
          className={`tree-leaf${hasDocuments ? "" : " tree-leaf--no-toggle"}`}
        >
          {hasDocuments ? (
            <button
              aria-expanded={toolExpanded ? "true" : "false"}
              aria-label="Toggle tool documents"
              className="tree-toggle tree-toggle--leaf tree-toggle--corner"
              onClick={() => toggleExpanded(toolKey, false)}
              type="button"
            >
              <span className="tree-toggle__chevron" aria-hidden="true" />
            </button>
          ) : null}

          <div className="tree-leaf__content">
            <span className="tree-leaf__type">Tool</span>
            <Link
              className="tree-leaf__title tree-leaf__title--link"
              href={item.link}
              rel="noreferrer"
              target="_blank"
            >
              {item.title}
            </Link>
            {item.badges.length > 0 ? (
              <div className="tree-leaf__badges">
                {item.badges.map((badge) => {
                  const meta = getToolBadgeMeta(badge as Badge);

                  return (
                    <span
                      key={badge}
                      className={`tool-badge tool-badge--${meta.tone} tree-leaf__badge`}
                    >
                      {meta.label}
                    </span>
                  );
                })}
              </div>
            ) : null}
            {hasDocuments ? (
              <span className="tree-leaf__count">
                {item.documents.length}{" "}
                {item.documents.length === 1 ? "doc" : "docs"}
              </span>
            ) : null}
          </div>

          <div className="tree-leaf__actions">
            <button
              className="tree-action"
              aria-label="Edit"
              title="Edit"
              onClick={() =>
                setPopup({
                  type: "tool-edit",
                  categoryId,
                  siblings,
                  item: {
                    id: item.id,
                    title: item.title,
                    description: item.description,
                    image: item.image,
                    link: item.link,
                    badges: item.badges,
                  },
                })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M4 20l4-1 9-9-3-3-9 9-1 4z"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M14 6l3 3"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Edit</span>
              </span>
            </button>
            <button
              className="tree-action"
              aria-label="Add Document"
              title="Add Document"
              onClick={() =>
                setPopup({ type: "document-create", itemId: item.id })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M7 3h8l4 4v14H7z"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M15 3v4h4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 14v4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M10 16h4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Add Doc</span>
              </span>
            </button>
            <button
              className="tree-action tree-action--danger"
              aria-label="Delete"
              title="Delete"
              onClick={() =>
                handleDeleteRequest("item", item.id, {
                  title: "Delete Tool",
                  message:
                    "Deleting this tool will also remove all documents attached to it.",
                  confirmLabel: "Delete Tool",
                })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M3 6h18"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M9 6V4h6v2"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M10 11v6"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M14 11v6"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Delete</span>
              </span>
            </button>
          </div>
        </div>

        {!toolExpanded && hasDocuments ? (
          <button
            aria-label={`Expand ${item.title}`}
            className="tree-stack tree-stack--leaf"
            onClick={() => toggleExpanded(toolKey, false)}
            type="button"
          >
            <span className="tree-stack__layer tree-stack__layer--one" />
            <span className="tree-stack__layer tree-stack__layer--two" />
          </button>
        ) : null}

        {toolExpanded && hasDocuments ? (
          <ul className="tree-leaf-list tree-leaf-list--nested">
            {item.documents.map((document) => (
              <li key={document.id} className="tree-leaf tree-leaf--nested">
                <div className="tree-leaf__content">
                  <span className="tree-leaf__type">Tool Doc</span>
                  <Link
                    className="tree-leaf__title tree-leaf__title--link"
                    href={`/docs/${document.slug}`}
                  >
                    {document.title}
                  </Link>
                </div>

                <div className="tree-leaf__actions">
                  <button
                    className="tree-action"
                    aria-label="Edit Document"
                    title="Edit Document"
                    onClick={() =>
                      setPopup({
                        type: "document-edit",
                        document: {
                          id: document.id,
                          title: document.title,
                          itemId: document.itemId,
                        },
                      })
                    }
                    type="button"
                  >
                    <span className="tree-action__content">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                      >
                        <path
                          d="M4 20l4-1 9-9-3-3-9 9-1 4z"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M14 6l3 3"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                      </svg>
                      <span className="tree-action__label">Edit</span>
                    </span>
                  </button>
                  <button
                    className="tree-action tree-action--danger"
                    aria-label="Delete Document"
                    title="Delete Document"
                    onClick={() =>
                      handleDeleteRequest("document", document.id, {
                        title: "Delete Document",
                        message: "This document will be permanently removed.",
                        confirmLabel: "Delete Document",
                      })
                    }
                    type="button"
                  >
                    <span className="tree-action__content">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                      >
                        <path
                          d="M3 6h18"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M9 6V4h6v2"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M10 11v6"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M14 11v6"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                      </svg>
                      <span className="tree-action__label">Delete</span>
                    </span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </li>
    );
  }

  function CategoryNode({
    category,
    siblings,
  }: {
    category: TreeCategory;
    siblings: SiblingOption[];
  }) {
    const categoryKey = `category:${category.id}`;
    const categoryExpanded = isExpanded(categoryKey, false);
    const hasChildren =
      category.items.length > 0 ||
      category.documents.length > 0 ||
      category.children.length > 0;
    const toolSiblings = toToolSiblings(category.items);

    return (
      <li className="tree-node">
        <article
          className={`tree-card${hasChildren ? "" : " tree-card--no-toggle"}`}
        >
          {hasChildren ? (
            <button
              aria-expanded={categoryExpanded ? "true" : "false"}
              aria-label="Toggle category contents"
              className="tree-toggle tree-toggle--corner"
              onClick={() => toggleExpanded(categoryKey, false)}
              type="button"
            >
              <span className="tree-toggle__chevron" aria-hidden="true" />
            </button>
          ) : null}

          <div className="tree-card__content">
            <div className="tree-card__title-row">
              <span className="tree-card__emoji" aria-hidden="true">
                {category.emoji}
              </span>
              <div>
                <h2 className="tree-card__title">
                  <Link
                    className="tree-card__title-link"
                    href={`/${category.slug}`}
                  >
                    {category.name}
                  </Link>
                </h2>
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
            <button
              className="tree-action"
              aria-label="Edit Category"
              title="Edit Category"
              onClick={() =>
                setPopup({
                  type: "category-edit",
                  siblings,
                  category: {
                    id: category.id,
                    name: category.name,
                    description: category.description,
                    emoji: category.emoji,
                    parentId: category.parentId,
                  },
                })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M4 20l4-1 9-9-3-3-9 9-1 4z"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M14 6l3 3"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Edit</span>
              </span>
            </button>
            <button
              className="tree-action"
              aria-label="Add Category"
              title="Add Category"
              onClick={() =>
                setPopup({
                  type: "category-create",
                  parentId: category.id,
                  siblings: toCategorySiblings(category.children),
                })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M4 8h6l2-2h8v12H4z"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 12v4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M10 14h4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Add Category</span>
              </span>
            </button>
            <button
              className="tree-action"
              aria-label="Add Tool"
              title="Add Tool"
              onClick={() =>
                setPopup({
                  type: "tool-create",
                  categoryId: category.id,
                  siblings: toolSiblings,
                })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M3 8h18v11H3z"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M8 8V6h8v2"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 12v4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M10 14h4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Add Tool</span>
              </span>
            </button>
            <button
              className="tree-action"
              aria-label="Add Document"
              title="Add Document"
              onClick={() =>
                setPopup({ type: "document-create", categoryId: category.id })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M7 3h8l4 4v14H7z"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M15 3v4h4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 14v4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M10 16h4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Add Doc</span>
              </span>
            </button>
            <button
              className="tree-action tree-action--danger"
              aria-label="Delete Category"
              title="Delete Category"
              onClick={() =>
                handleDeleteRequest("category", category.id, {
                  title: "Delete Category",
                  message:
                    "Deleting this category will remove all subcategories, tools, and documents. This action cannot be undone.",
                  confirmLabel: "Delete Category",
                })
              }
              type="button"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M3 6h18"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M9 6V4h6v2"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M10 11v6"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M14 11v6"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">Delete</span>
              </span>
            </button>
          </div>
        </article>

        {!categoryExpanded && hasChildren ? (
          <button
            aria-label={`Expand ${category.name}`}
            className="tree-stack"
            onClick={() => toggleExpanded(categoryKey, false)}
            type="button"
          >
            <span className="tree-stack__layer tree-stack__layer--one" />
            <span className="tree-stack__layer tree-stack__layer--two" />
          </button>
        ) : null}

        {categoryExpanded && category.items.length > 0 ? (
          <ul className="tree-leaf-list">
            {category.items.map((item) => (
              <ToolNode
                key={item.id}
                categoryId={category.id}
                item={item}
                siblings={toolSiblings}
              />
            ))}
          </ul>
        ) : null}

        {categoryExpanded && category.documents.length > 0 ? (
          <ul className="tree-leaf-list">
            {category.documents.map((document) => (
              <li key={document.id} className="tree-leaf tree-leaf--no-toggle">
                <div className="tree-leaf__content">
                  <span className="tree-leaf__type">Document</span>
                  <Link
                    className="tree-leaf__title tree-leaf__title--link"
                    href={`/docs/${document.slug}`}
                  >
                    {document.title}
                  </Link>
                </div>

                <div className="tree-leaf__actions">
                  <button
                    className="tree-action"
                    aria-label="Edit Document"
                    title="Edit Document"
                    onClick={() =>
                      setPopup({
                        type: "document-edit",
                        document: {
                          id: document.id,
                          title: document.title,
                          categoryId: document.categoryId,
                        },
                      })
                    }
                    type="button"
                  >
                    <span className="tree-action__content">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                      >
                        <path
                          d="M4 20l4-1 9-9-3-3-9 9-1 4z"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M14 6l3 3"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                      </svg>
                      <span className="tree-action__label">Edit</span>
                    </span>
                  </button>
                  <button
                    className="tree-action"
                    aria-label="Add Document"
                    title="Add Document"
                    onClick={() =>
                      setPopup({
                        type: "document-create",
                        categoryId: category.id,
                      })
                    }
                    type="button"
                  >
                    <span className="tree-action__content">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                      >
                        <path
                          d="M7 3h8l4 4v14H7z"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M15 3v4h4"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M12 14v4"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M10 16h4"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                      </svg>
                      <span className="tree-action__label">Add Doc</span>
                    </span>
                  </button>
                  <button
                    className="tree-action tree-action--danger"
                    aria-label="Delete Document"
                    title="Delete Document"
                    onClick={() =>
                      handleDeleteRequest("document", document.id, {
                        title: "Delete Document",
                        message: "This document will be permanently removed.",
                        confirmLabel: "Delete Document",
                      })
                    }
                    type="button"
                  >
                    <span className="tree-action__content">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                      >
                        <path
                          d="M3 6h18"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M9 6V4h6v2"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M10 11v6"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M14 11v6"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                      </svg>
                      <span className="tree-action__label">Delete</span>
                    </span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {categoryExpanded && category.children.length > 0 ? (
          <ul className="tree-children">
            {category.children.map((child) => (
              <CategoryNode
                key={child.id}
                category={child}
                siblings={toCategorySiblings(category.children)}
              />
            ))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <>
      <div className="admin-page__root-actions">
        <button
          className="tree-action tree-action--solid"
          aria-label="Add Root Category"
          onClick={() =>
            setPopup({
              type: "category-create",
              parentId: null,
              siblings: toCategorySiblings(tree),
            })
          }
          type="button"
        >
          <span className="tree-action__content">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
              <path
                d="M4 8h6l2-2h8v12H4z"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
              <path
                d="M12 12v4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
              <path
                d="M10 14h4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
            <span className="tree-action__label">Add Category</span>
          </span>
        </button>
      </div>

      {error ? <p className="popup__error">{error}</p> : null}

      {tree.length > 0 ? (
        <ul className="tree-root">
          {tree.map((category) => (
            <CategoryNode
              key={category.id}
              category={category}
              siblings={toCategorySiblings(tree)}
            />
          ))}
        </ul>
      ) : (
        <div className="admin-page__empty">
          <h2 className="admin-page__empty-title">No content yet</h2>
          <p className="admin-page__empty-copy">
            Start by adding a root category, then expand the tree with tools and
            documents.
          </p>
        </div>
      )}

      <CategoryPopup
        category={popup.type === "category-edit" ? popup.category : null}
        onClose={closePopup}
        open={
          popup.type === "category-create" || popup.type === "category-edit"
        }
        parentId={popup.type === "category-create" ? popup.parentId : null}
        siblings={
          popup.type === "category-create" || popup.type === "category-edit"
            ? popup.siblings
            : []
        }
      />
      <ToolPopup
        categoryId={
          popup.type === "tool-create" || popup.type === "tool-edit"
            ? popup.categoryId
            : ""
        }
        item={popup.type === "tool-edit" ? popup.item : null}
        onClose={closePopup}
        open={popup.type === "tool-create" || popup.type === "tool-edit"}
        siblings={
          popup.type === "tool-create" || popup.type === "tool-edit"
            ? popup.siblings
            : []
        }
      />
      <DocumentPopup
        categoryId={popup.type === "document-create" ? popup.categoryId : null}
        document={popup.type === "document-edit" ? popup.document : null}
        itemId={popup.type === "document-create" ? popup.itemId : null}
        onClose={closePopup}
        open={
          popup.type === "document-create" || popup.type === "document-edit"
        }
      />
      <DeleteConfirmPopup
        confirmLabel={deletePopup.open ? deletePopup.confirmLabel : "Delete"}
        id={deletePopup.open ? deletePopup.entityId : ""}
        message={deletePopup.open ? deletePopup.message : ""}
        onClose={closeDeletePopup}
        onError={(message) => setError(message || null)}
        open={deletePopup.open}
        title={deletePopup.open ? deletePopup.title : ""}
        type={deletePopup.open ? deletePopup.entityType : "document"}
      />

      {isPending ? <p className="popup__hint">Updating tree...</p> : null}
    </>
  );
}
