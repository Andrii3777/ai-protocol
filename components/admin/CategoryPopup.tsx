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

  const siblingIds = orderedIds.filter(
    (id) => id !== category?.id && id !== "__draft__",
  );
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
          <button
            className="tree-action"
            onClick={onClose}
            type="button"
            title="Cancel"
          >
            <span className="tree-action__content">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="20"
                height="20"
              >
                <path
                  d="M5 5l14 14M19 5L5 19"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
              <span className="tree-action__label">Cancel</span>
            </span>
          </button>
          <h2 className="popup__title">
            {category ? "Edit Category" : "Add Category"}
          </h2>
          <div className="popup__header-actions">
            <button
              className="tree-action tree-action--solid"
              disabled={isPending}
              onClick={handleSubmit}
              type="button"
              title="Save"
            >
              <span className="tree-action__content">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                >
                  <path
                    d="M5 12l4 4 10-10"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="tree-action__label">
                  {isPending ? "Saving..." : "Save"}
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="popup__body popup__form-grid">
          <label className="popup__field">
            <span>Name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>

          <label className="popup__field">
            <span>Emoji</span>
            <input
              className="popup__emoji-input"
              value={emoji}
              onChange={(event) => {
                const val = event.target.value;
                if (!val) {
                  setEmoji("");
                  return;
                }
                
                if (typeof Intl !== "undefined" && Intl.Segmenter) {
                  const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
                  const segments = Array.from(segmenter.segment(val));
                  setEmoji(segments[0].segment);
                } else {
                  setEmoji(Array.from(val)[0] ?? "");
                }
              }}
            />
          </label>

          <p className="popup__hint popup__field--full">
            Pick the perfect emoji on{" "}
            <a
              className="popup__editor-note-link"
              href="https://emojipedia.org/"
              rel="noreferrer"
              target="_blank"
            >
              Emojipedia
            </a>
            .
          </p>

          <label className="popup__field popup__field--full">
            <span>Description</span>
            <textarea
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className="popup__field popup__field--full">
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

        <div className="popup__footer popup__footer--end" />
      </div>
    </div>
  );
}
