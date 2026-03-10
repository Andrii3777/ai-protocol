"use client";

import { Badge } from "@prisma/client";
import { useEffect, useState, useTransition } from "react";

import { extractToolMetadata, saveTool } from "@/app/admin/actions";
import { PositionList } from "@/components/admin/PositionList";

type ToolPopupProps = {
  open: boolean;
  categoryId: string;
  siblings: {
    id: string;
    label: string;
  }[];
  item?: {
    id: string;
    title: string;
    description: string | null;
    image: string | null;
    link: string;
    badge: string | null;
  } | null;
  onClose: () => void;
};

const badgeOptions = Object.values(Badge);

export function ToolPopup({ open, categoryId, siblings, item, onClose }: ToolPopupProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [link, setLink] = useState("");
  const [badge, setBadge] = useState("");
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [overrideMetadata, setOverrideMetadata] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadataStatus, setMetadataStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle(item?.title ?? "");
    setDescription(item?.description ?? "");
    setImage(item?.image ?? "");
    setLink(item?.link ?? "");
    setBadge(item?.badge ?? "");
    setOverrideMetadata(Boolean(item));
    setError(null);
    setMetadataStatus(null);
  }, [item, open]);

  useEffect(() => {
    if (!open || !link || overrideMetadata) {
      return;
    }

    const timeout = setTimeout(() => {
      startTransition(async () => {
        const result = await extractToolMetadata(link);

        if (!result.ok || !result.data) {
          setMetadataStatus(result.message ?? "Metadata fetch failed.");
          return;
        }

        setTitle((current) => current || result.data?.title || "");
        setDescription((current) => current || result.data?.description || "");
        setImage((current) => current || result.data?.image || "");
        setMetadataStatus("Metadata loaded.");
      });
    }, 500);

    return () => clearTimeout(timeout);
  }, [link, open, overrideMetadata, startTransition]);

  if (!open) {
    return null;
  }

  const siblingIds = orderedIds.filter((id) => id !== item?.id && id !== "__draft__");
  const positionIndex = item?.id
    ? Math.max(0, orderedIds.indexOf(item.id))
    : Math.max(0, orderedIds.indexOf("__draft__"));

  function handleSubmit() {
    startTransition(async () => {
      const result = await saveTool({
        id: item?.id,
        categoryId,
        title,
        description,
        image,
        link,
        badge: badge || null,
        siblingIds,
        positionIndex,
      });

      if (!result.ok) {
        setError(result.message ?? "Failed to save tool.");
        return;
      }

      onClose();
    });
  }

  return (
    <div className="popup-backdrop" role="dialog" aria-modal="true">
      <div className="popup">
        <div className="popup__header">
          <h2 className="popup__title">{item ? "Edit Tool" : "Add Tool"}</h2>
          <button className="popup__close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <div className="popup__body">
          <label className="popup__field">
            <span>Link</span>
            <input value={link} onChange={(event) => setLink(event.target.value)} />
          </label>

          <label className="popup__toggle">
            <input
              checked={overrideMetadata}
              onChange={(event) => setOverrideMetadata(event.target.checked)}
              type="checkbox"
            />
            <span>Override metadata</span>
          </label>

          {metadataStatus ? <p className="popup__hint">{metadataStatus}</p> : null}

          <label className="popup__field">
            <span>Title</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} />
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
            <span>Image URL</span>
            <input value={image} onChange={(event) => setImage(event.target.value)} />
          </label>

          <label className="popup__field">
            <span>Badge</span>
            <select value={badge} onChange={(event) => setBadge(event.target.value)}>
              <option value="">None</option>
              {badgeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="popup__field">
            <span>Position</span>
            <PositionList
              currentId={item?.id}
              draftLabel={title || "New tool"}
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
