"use client";

import { useEffect, useState, useTransition } from "react";

import { saveCategory } from "@/app/admin/actions";
import { PositionList } from "@/components/admin/PositionList";
import { useLockBodyScroll } from "@/components/admin/useLockBodyScroll";

type CategoryPopupProps = {
  open: boolean;
  parentId?: string | null;
  siblings: {
    id: string;
    label: string;
  }[];
  category?: {
    id: string;
    name: string;
    description: string | null;
    emoji: string;
    parentId: string | null;
  } | null;
  onClose: () => void;
};

export function CategoryPopup({
  open,
  parentId,
  siblings,
  category,
  onClose,
}: CategoryPopupProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState("📁");
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) {
      return;
    }

    setName(category?.name ?? "");
    setDescription(category?.description ?? "");
    setEmoji(category?.emoji ?? "📁");
    setError(null);
  }, [category, open]);

  if (!open) {
    return null;
  }

  const siblingIds = orderedIds.filter((id) => id !== category?.id && id !== "__draft__");
  const positionIndex = category?.id
    ? Math.max(0, orderedIds.indexOf(category.id))
    : Math.max(0, orderedIds.indexOf("__draft__"));

  function handleSubmit() {
    startTransition(async () => {
      const result = await saveCategory({
        id: category?.id,
        name,
        description,
        emoji,
        parentId: category?.parentId ?? parentId ?? null,
        siblingIds,
        positionIndex,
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
            <span>Position</span>
            <PositionList
              currentId={category?.id}
              draftLabel={name || "New category"}
              items={siblings}
              onChange={setOrderedIds}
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
