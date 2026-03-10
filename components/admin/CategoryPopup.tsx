"use client";

import { useEffect, useState, useTransition } from "react";

import { saveCategory } from "@/app/admin/actions";

type CategoryPopupProps = {
  open: boolean;
  parentId?: string | null;
  category?: {
    id: string;
    name: string;
    description: string | null;
    emoji: string;
    order: number;
    parentId: string | null;
  } | null;
  onClose: () => void;
};

export function CategoryPopup({ open, parentId, category, onClose }: CategoryPopupProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState("📁");
  const [order, setOrder] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) {
      return;
    }

    setName(category?.name ?? "");
    setDescription(category?.description ?? "");
    setEmoji(category?.emoji ?? "📁");
    setOrder(category?.order ?? 0);
    setError(null);
  }, [category, open]);

  if (!open) {
    return null;
  }

  function handleSubmit() {
    startTransition(async () => {
      const result = await saveCategory({
        id: category?.id,
        name,
        description,
        emoji,
        order,
        parentId: category?.parentId ?? parentId ?? null,
      });

      if (!result.ok) {
        setError(result.message ?? "Failed to save category.");
        return;
      }

      onClose();
    });
  }

  return (
    <div className="popup-backdrop" role="dialog" aria-modal="true">
      <div className="popup">
        <div className="popup__header">
          <h2 className="popup__title">{category ? "Edit Category" : "Add Category"}</h2>
          <button className="popup__close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <div className="popup__body">
          <label className="popup__field">
            <span>Name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>

          <label className="popup__field">
            <span>Emoji</span>
            <input value={emoji} onChange={(event) => setEmoji(event.target.value)} />
          </label>

          <label className="popup__field">
            <span>Description</span>
            <textarea
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className="popup__field">
            <span>Order</span>
            <input
              type="number"
              value={order}
              onChange={(event) => setOrder(Number(event.target.value))}
            />
          </label>

          {error ? <p className="popup__error">{error}</p> : null}
        </div>

        <div className="popup__footer">
          <button className="tree-action" onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className="tree-action tree-action--solid"
            disabled={isPending}
            onClick={handleSubmit}
            type="button"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
