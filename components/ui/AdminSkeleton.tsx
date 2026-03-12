import { Skeleton } from "./Skeleton";

export function AdminSkeleton() {
  return (
    <section className="admin-page" aria-busy="true">
      <div className="admin-page__header">
        <div>
          <Skeleton
            className="admin-page__eyebrow"
            style={{ width: 120, height: 14, marginBottom: 12 }}
          />
          <Skeleton
            className="admin-page__title"
            style={{ width: 280, height: 48 }}
          />
          <Skeleton
            className="admin-page__copy"
            style={{ width: 400, height: 16, marginTop: 12 }}
          />
        </div>
      </div>

      <div className="admin-page__tree">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="tree-leaf"
            style={{
              marginBottom: 8,
              display: "flex",
              alignItems: "center",
              height: 56,
              padding: "0 16px",
              background: "rgba(255, 255, 255, 0.03)",
              borderRadius: 12,
              border: "1px solid var(--border)",
            }}
          >
            <Skeleton
              style={{
                width: 20,
                height: 20,
                marginRight: 16,
                borderRadius: 4,
              }}
            />
            <Skeleton style={{ width: 240, height: 20 }} />
            <div style={{ flex: 1 }} />
            <Skeleton
              style={{
                width: 60,
                height: 24,
                borderRadius: 12,
                marginRight: 16,
              }}
            />
            <Skeleton style={{ width: 60, height: 24, borderRadius: 12 }} />
          </div>
        ))}
      </div>
    </section>
  );
}
