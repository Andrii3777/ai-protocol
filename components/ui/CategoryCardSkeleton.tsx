import { Skeleton } from "./Skeleton";

export function CategoryCardSkeleton() {
  return (
    <div className="category-card" aria-busy="true">
      <div className="category-card__header">
        <Skeleton 
          className="category-card__emoji" 
          style={{ width: 48, height: 48, borderRadius: "50%" }} 
        />

        <div style={{ flex: 1 }}>
          <Skeleton 
            className="category-card__eyebrow" 
            style={{ width: "40%", height: 14, marginBottom: 8 }} 
          />
          <Skeleton 
            className="category-card__title" 
            style={{ width: "70%", height: 28 }} 
          />
        </div>
      </div>

      <div className="category-card__body">
        <Skeleton style={{ width: "100%", height: 16, marginBottom: 8 }} />
        <Skeleton style={{ width: "80%", height: 16 }} />
      </div>

      <div className="category-card__footer">
        <Skeleton style={{ width: 24, height: 24, borderRadius: "50%" }} />
      </div>
    </div>
  );
}
