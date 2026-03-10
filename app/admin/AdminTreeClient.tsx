"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { deleteEntity } from "@/app/admin/actions";
import { CategoryPopup } from "@/components/admin/CategoryPopup";
import { DocumentPopup } from "@/components/admin/DocumentPopup";
import { ToolPopup } from "@/components/admin/ToolPopup";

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

type PopupState =
  | { type: "none" }
  | { type: "category-create"; parentId: string | null }
  | {
      type: "category-edit";
      category: {
        id: string;
        name: string;
        description: string | null;
        emoji: string;
        order: number;
        parentId: string | null;
      };
    }
  | { type: "tool-create"; categoryId: string }
  | {
      type: "tool-edit";
      categoryId: string;
      item: {
        id: string;
        title: string;
        description: string | null;
        image: string | null;
        link: string;
        badge: string | null;
        order: number;
      };
    }
  | { type: "document-create"; categoryId?: string | null; itemId?: string | null }
  | {
      type: "document-edit";
      document: {
        id: string;
        title: string;
        categoryId?: string | null;
        itemId?: string | null;
        blocks?: unknown[];
      };
    };

type AdminTreeClientProps = {
  tree: TreeCategory[];
};

export function AdminTreeClient({ tree }: AdminTreeClientProps) {
  const [popup, setPopup] = useState<PopupState>({ type: "none" });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function closePopup() {
    setPopup({ type: "none" });
  }

  function handleDelete(
    type: "category" | "item" | "document",
    id: string,
    warning: string,
  ) {
    setError(null);

    if (!window.confirm(warning)) {
      return;
    }

    startTransition(async () => {
      const result = await deleteEntity({ type, id });

      if (!result.ok) {
        setError(result.message ?? "Delete failed.");
      }
    });
  }

  function CategoryNode({ category }: { category: TreeCategory }) {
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
            <button
              className="tree-action"
              onClick={() =>
                setPopup({
                  type: "category-edit",
                  category: {
                    id: category.id,
                    name: category.name,
                    description: category.description,
                    emoji: category.emoji,
                    order: category.order,
                    parentId: category.parentId,
                  },
                })
              }
              type="button"
            >
              Edit
            </button>
            <button
              className="tree-action"
              onClick={() => setPopup({ type: "category-create", parentId: category.id })}
              type="button"
            >
              Add Category
            </button>
            <button
              className="tree-action"
              onClick={() => setPopup({ type: "tool-create", categoryId: category.id })}
              type="button"
            >
              Add Tool
            </button>
            <button
              className="tree-action"
              onClick={() => setPopup({ type: "document-create", categoryId: category.id })}
              type="button"
            >
              Add Document
            </button>
            <button
              className="tree-action tree-action--danger"
              onClick={() =>
                handleDelete(
                  "category",
                  category.id,
                  "Deleting this category will remove all subcategories, tools, and documents. Continue?",
                )
              }
              type="button"
            >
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
                  <button
                    className="tree-action"
                    onClick={() =>
                      setPopup({
                        type: "tool-edit",
                        categoryId: category.id,
                        item: {
                          id: item.id,
                          title: item.title,
                          description: item.description,
                          image: item.image,
                          link: item.link,
                          badge: item.badge,
                          order: item.order,
                        },
                      })
                    }
                    type="button"
                  >
                    Edit
                  </button>
                  <button
                    className="tree-action"
                    onClick={() => setPopup({ type: "document-create", itemId: item.id })}
                    type="button"
                  >
                    Add
                  </button>
                  <button
                    className="tree-action tree-action--danger"
                    onClick={() => handleDelete("item", item.id, "Delete this tool and its documents?")}
                    type="button"
                  >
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
                  <button
                    className="tree-action"
                    onClick={() =>
                      setPopup({
                        type: "document-edit",
                        document: {
                          id: document.id,
                          title: document.title,
                          categoryId: document.categoryId,
                          blocks: document.blocks,
                        },
                      })
                    }
                    type="button"
                  >
                    Edit
                  </button>
                  <button
                    className="tree-action"
                    onClick={() => setPopup({ type: "document-create", categoryId: category.id })}
                    type="button"
                  >
                    Add
                  </button>
                  <button
                    className="tree-action tree-action--danger"
                    onClick={() => handleDelete("document", document.id, "Delete this document?")}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {category.items.length > 0 ? (
          <ul className="tree-leaf-list">
            {category.items.flatMap((item) =>
              item.documents.map((document) => (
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
                      onClick={() =>
                        setPopup({
                          type: "document-edit",
                          document: {
                            id: document.id,
                            title: document.title,
                            itemId: document.itemId,
                            blocks: document.blocks,
                          },
                        })
                      }
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      className="tree-action tree-action--danger"
                      onClick={() => handleDelete("document", document.id, "Delete this document?")}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              )),
            )}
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

  return (
    <>
      <div className="admin-page__root-actions">
        <button
          className="tree-action tree-action--solid"
          onClick={() => setPopup({ type: "category-create", parentId: null })}
          type="button"
        >
          Add Root Category
        </button>
      </div>

      {error ? <p className="popup__error">{error}</p> : null}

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

      <CategoryPopup
        category={popup.type === "category-edit" ? popup.category : null}
        onClose={closePopup}
        open={popup.type === "category-create" || popup.type === "category-edit"}
        parentId={popup.type === "category-create" ? popup.parentId : null}
      />
      <ToolPopup
        categoryId={
          popup.type === "tool-create" || popup.type === "tool-edit" ? popup.categoryId : ""
        }
        item={popup.type === "tool-edit" ? popup.item : null}
        onClose={closePopup}
        open={popup.type === "tool-create" || popup.type === "tool-edit"}
      />
      <DocumentPopup
        categoryId={popup.type === "document-create" ? popup.categoryId : null}
        document={popup.type === "document-edit" ? popup.document : null}
        itemId={popup.type === "document-create" ? popup.itemId : null}
        onClose={closePopup}
        open={popup.type === "document-create" || popup.type === "document-edit"}
      />

      {isPending ? <p className="popup__hint">Updating tree...</p> : null}
    </>
  );
}
