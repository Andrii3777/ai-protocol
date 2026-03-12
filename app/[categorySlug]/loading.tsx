import { Skeleton } from "@/components/ui/Skeleton";
import { CategoryCardSkeleton } from "@/components/ui/CategoryCardSkeleton";
import { ItemCardSkeleton } from "@/components/ui/ItemCardSkeleton";

export default function Loading() {
  return (
    <section className="category-view">
      <div className="category-view__header">
        <div className="category-view__copy">
          <Skeleton className="category-view__eyebrow" style={{ width: 100, height: 14, marginBottom: 12 }} />
          <Skeleton className="category-view__title" style={{ width: 300, height: 48, marginBottom: 16 }} />
          <Skeleton className="category-view__description" style={{ width: "60%", height: 18 }} />
        </div>
        
        <Skeleton style={{ width: 120, height: 36, borderRadius: 18 }} />
      </div>

      <div className="category-section" style={{ marginTop: 40 }}>
         <Skeleton className="category-section__title" style={{ width: 150, height: 24, marginBottom: 24 }} />
         <div className="category-grid">
            {[1, 2, 3].map(i => <CategoryCardSkeleton key={i} />)}
         </div>
      </div>
      
       <div className="category-section" style={{ marginTop: 40 }}>
         <Skeleton className="category-section__title" style={{ width: 100, height: 24, marginBottom: 24 }} />
         <div className="item-grid">
            {[1, 2, 3].map(i => <ItemCardSkeleton key={i} />)}
         </div>
      </div>
    </section>
  );
}
