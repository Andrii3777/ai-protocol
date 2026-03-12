"use client";

import { Badge } from "@/lib/types";
import { useEffect, useState, useTransition } from "react";

import { extractToolMetadata, saveTool } from "@/app/admin/actions";
import { PositionList } from "@/components/admin/PositionList";
import { useLockBodyScroll } from "@/components/admin/useLockBodyScroll";
import { TOOL_BADGE_OPTIONS } from "@/lib/tool-badges";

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
    badges: string[];
  } | null;
  onClose: () => void;
};

export function ToolPopup({
  open,
  categoryId,
  siblings,
  item,
  onClose,
}: ToolPopupProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [link, setLink] = useState("");
  const [selectedBadges, setSelectedBadges] = useState<Badge[]>([]);
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [overrideMetadata, setOverrideMetadata] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadataStatus, setMetadataStatus] = useState<string | null>(null);
  const [metadataState, setMetadataState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [isPending, startTransition] = useTransition();

  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle(item?.title ?? "");
    setDescription(item?.description ?? "");
    setImage(item?.image ?? "");
    setLink(item?.link ?? "");
    setSelectedBadges((item?.badges ?? []) as Badge[]);
    setOverrideMetadata(Boolean(item));
    setError(null);
    setMetadataStatus(null);
    setMetadataState("idle");
  }, [item, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!link) {
      setMetadataState("idle");
      setMetadataStatus(
        "Paste a link and we'll try to fill Title, Description, and Image URL.",
      );
      return;
    }

    if (overrideMetadata) {
      setMetadataState("idle");
      setMetadataStatus(
        "Auto-fill is off. Title, Description, and Image URL stay fully manual.",
      );
      return;
    }

    const requestedLink = link;
    let isActive = true;

    const timeout = setTimeout(() => {
      setMetadataState("loading");
      setMetadataStatus(
        "Fetching page metadata and updating the fields from the link...",
      );

      startTransition(async () => {
        const result = await extractToolMetadata(requestedLink);

        if (!isActive) {
          return;
        }

        if (!result.ok || !result.data) {
          setMetadataState("error");
          setMetadataStatus(result.message ?? "Metadata fetch failed.");
          return;
        }

        setTitle(result.data.title || "");
        setDescription(result.data.description || "");
        setImage(result.data.image || "");
        setMetadataState("success");
        setMetadataStatus(
          "Metadata loaded. Title, Description, and Image URL were updated from the link.",
        );
      });
    }, 500);

    return () => {
      isActive = false;
      clearTimeout(timeout);
    };
  }, [link, open, overrideMetadata, startTransition]);

  if (!open) {
    return null;
  }

  const siblingIds = orderedIds.filter(
    (id) => id !== item?.id && id !== "__draft__",
  );
  const positionIndex = item?.id
    ? Math.max(0, orderedIds.indexOf(item.id))
    : Math.max(0, orderedIds.indexOf("__draft__"));

  function toggleBadge(badge: Badge) {
    setSelectedBadges((current) =>
      current.includes(badge)
        ? current.filter((itemBadge) => itemBadge !== badge)
        : [...current, badge],
    );
  }

  function handleSubmit() {
    startTransition(async () => {
      const result = await saveTool({
        id: item?.id,
        categoryId,
        title,
        description,
        image,
        link,
        badges: selectedBadges,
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
          <h2 className="popup__title">{item ? "Edit Tool" : "Add Tool"}</h2>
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
          <label className="popup__field popup__field--full">
            <span>Link</span>
            <input
              value={link}
              onChange={(event) => setLink(event.target.value)}
            />
          </label>

          <div className="popup__autofill popup__field--full">
            <div className="popup__autofill-header">
              <strong>Auto-fill from link</strong>
              <span
                className={`popup__status-badge popup__status-badge--${metadataState}`}
                aria-live="polite"
              >
                {metadataState === "loading"
                  ? "Loading..."
                  : metadataState === "success"
                    ? "Loaded"
                    : metadataState === "error"
                      ? "Problem"
                      : overrideMetadata
                        ? "Manual"
                        : "Ready"}
              </span>
            </div>
            <p className="popup__hint">
              After you paste a link, the form can pull in the page title,
              description, and preview image for you. If you change the link
              again, these fields will update to match the new page.
            </p>
            {metadataStatus ? (
              <p
                className={
                  metadataState === "error"
                    ? "popup__error popup__error--inline"
                    : "popup__hint"
                }
              >
                {metadataStatus}
              </p>
            ) : null}
          </div>

          <label className="popup__toggle popup__field--full">
            <input
              checked={overrideMetadata}
              onChange={(event) => setOverrideMetadata(event.target.checked)}
              type="checkbox"
            />
            <span>Fill fields manually</span>
          </label>

          <label className="popup__field popup__field--full">
            <span>Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>

          <label className="popup__field popup__field--full">
            <span>Description</span>
            <textarea
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className="popup__field">
            <span>Image URL</span>
            <input
              value={image}
              onChange={(event) => setImage(event.target.value)}
            />
          </label>

          {image ? (
            <div className="popup__image-preview">
              <p className="popup__image-preview-label">Image preview</p>
              <img
                alt={title || "Tool preview"}
                className="popup__image-preview-media"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
                src={image}
              />
            </div>
          ) : null}

          <div className="popup__field popup__field--full">
            <span>Badges</span>
            <div className="popup__badge-grid">
              {TOOL_BADGE_OPTIONS.map((option) => {
                const checked = selectedBadges.includes(option.value);

                return (
                  <label
                    key={option.value}
                    className={`popup__badge-option popup__badge-option--${option.tone}${checked ? " popup__badge-option--active" : ""}`}
                  >
                    <input
                      checked={checked}
                      onChange={() => toggleBadge(option.value)}
                      type="checkbox"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="popup__field popup__field--full">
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

        <div className="popup__footer popup__footer--end" />
      </div>
    </div>
  );
}
