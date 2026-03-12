import { Skeleton } from "./Skeleton";

export function DocumentSkeleton() {
  return (
    <section className="document-page" aria-busy="true">
      <div className="document-page__header">
        <div>
          <Skeleton className="document-page__eyebrow" style={{ width: 100, height: 14, marginBottom: 12 }} />
          <Skeleton className="document-page__title" style={{ width: 320, height: 48, marginBottom: 16 }} />
          <Skeleton className="document-page__description" style={{ width: "60%", height: 18 }} />
        </div>

        <Skeleton style={{ width: 120, height: 36, borderRadius: 18 }} />
      </div>

      <div className="document-page__body" style={{ marginTop: 32 }}>
        <div style={{ padding: "0 24px" }}>
          <Skeleton style={{ width: "80%", height: 32, marginBottom: 24 }} />
          
          <Skeleton style={{ width: "100%", height: 16, marginBottom: 12 }} />
          <Skeleton style={{ width: "95%", height: 16, marginBottom: 12 }} />
          <Skeleton style={{ width: "98%", height: 16, marginBottom: 32 }} />
          
          <Skeleton style={{ width: "60%", height: 28, marginBottom: 20 }} />
          
          <Skeleton style={{ width: "90%", height: 16, marginBottom: 12 }} />
          <Skeleton style={{ width: "92%", height: 16, marginBottom: 12 }} />
          <Skeleton style={{ width: "96%", height: 16, marginBottom: 12 }} />
        </div>
      </div>
    </section>
  );
}
