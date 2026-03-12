import { Skeleton } from "./Skeleton";

export function ItemCardSkeleton() {
  return (
    <div className="item-card" aria-busy="true">
      <div className="item-card__media">
        <Skeleton style={{ width: "100%", height: "100%", borderRadius: "inherit" }} />
      </div>

      <div className="item-card__body">
        <div className="item-card__header">
          <div className="item-card__title-wrap" style={{ width: "100%" }}>
            <Skeleton className="item-card__eyebrow" style={{ width: "30%", height: 12, marginBottom: 8 }} />
            <Skeleton className="item-card__title" style={{ width: "70%", height: 24, marginBottom: 4 }} />
            <Skeleton className="item-card__domain" style={{ width: "40%", height: 14 }} />
          </div>
        </div>

        <div className="item-card__description">
          <Skeleton style={{ width: "100%", height: 16, marginBottom: 6 }} />
          <Skeleton style={{ width: "90%", height: 16 }} />
        </div>
      </div>

      <div className="item-card__documents">
        <Skeleton style={{ width: "25%", height: 14 }} />
        <div className="item-card__documents-list" style={{ marginTop: 8 }}>
          <Skeleton style={{ width: "40%", height: 20, borderRadius: 12 }} />
          <Skeleton style={{ width: "40%", height: 20, borderRadius: 12 }} />
        </div>
      </div>
    </div>
  );
}
