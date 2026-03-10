"use client";

import { useEffect, useMemo, useState } from "react";

type PositionItem = {
  id: string;
  label: string;
  isCurrent?: boolean;
};

type PositionListProps = {
  items: PositionItem[];
  currentId?: string;
  draftLabel: string;
  onChange: (nextIds: string[]) => void;
};

const NEW_ITEM_ID = "__draft__";

export function PositionList({ items, currentId, draftLabel, onChange }: PositionListProps) {
  const initialIds = useMemo(
    () => (currentId ? items.map((item) => item.id) : [...items.map((item) => item.id), NEW_ITEM_ID]),
    [currentId, items],
  );
  const [orderedIds, setOrderedIds] = useState<string[]>(initialIds);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  useEffect(() => {
    setOrderedIds(initialIds);
  }, [initialIds]);

  useEffect(() => {
    onChange(orderedIds);
  }, [onChange, orderedIds]);

  const itemsById = useMemo(() => {
    const map = new Map(items.map((item) => [item.id, item]));
    map.set(NEW_ITEM_ID, {
      id: NEW_ITEM_ID,
      label: draftLabel || "New item",
      isCurrent: true,
    });
    return map;
  }, [draftLabel, items]);

  function moveBefore(targetId: string) {
    if (!draggedId || draggedId === targetId) {
      return;
    }

    setOrderedIds((current) => {
      const next = current.filter((id) => id !== draggedId);
      const targetIndex = next.indexOf(targetId);
      next.splice(targetIndex, 0, draggedId);
      return next;
    });
  }

  function moveToEnd() {
    if (!draggedId) {
      return;
    }

    setOrderedIds((current) => {
      const next = current.filter((id) => id !== draggedId);
      next.push(draggedId);
      return next;
    });
  }

  return (
    <div className="position-list">
      <div className="position-list__hint">
        Drag items to choose their order. The highlighted row is the item being saved.
      </div>

      <div className="position-list__items">
        {orderedIds.map((id) => {
          const item = itemsById.get(id);

          if (!item) {
            return null;
          }

          return (
            <div
              key={id}
              className={`position-list__row${item.isCurrent ? " position-list__row--current" : ""}${
                draggedId === id ? " position-list__row--dragging" : ""
              }`}
              draggable
              onDragEnd={() => setDraggedId(null)}
              onDragOver={(event) => {
                event.preventDefault();
                moveBefore(id);
              }}
              onDragStart={() => setDraggedId(id)}
            >
              <span className="position-list__grip" aria-hidden="true">
                ::
              </span>
              <span className="position-list__label">{item.label}</span>
              {item.isCurrent ? <span className="position-list__badge">Current</span> : null}
            </div>
          );
        })}

        <div
          className="position-list__dropzone"
          onDragOver={(event) => {
            event.preventDefault();
            moveToEnd();
          }}
        >
          Drop here to move to the end
        </div>
      </div>
    </div>
  );
}
