import { Suspense } from "react";
import { AdminTreeClient } from "@/app/admin/AdminTreeClient";
import { AdminSkeleton } from "@/components/ui/AdminSkeleton";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

// Separate component for loading tree data
async function AdminTreeLoader() {
  const { getCachedAdminTree } = await import("@/app/admin/tree-data");
  const tree = await getCachedAdminTree();
  return <AdminTreeClient tree={tree} />;
}

export default function AdminPage() {
  return (
    <section className="admin-page">
      <div className="admin-page__header">
        <div className="admin-page__copy">
          <p className="admin-page__eyebrow">Admin Panel</p>
          <h1 className="admin-page__title">
            Manage the full AI knowledge tree.
          </h1>
          <p className="admin-page__description">
            Categories, tools, and documents are shown fully expanded for fast
            structure edits.
          </p>
        </div>
      </div>

      <ErrorBoundary fallback={<AdminLoadError />}>
        <Suspense fallback={<AdminSkeleton />}>
          <AdminTreeLoader />
        </Suspense>
      </ErrorBoundary>
    </section>
  );
}

function AdminLoadError() {
  return (
    <div className="admin-page__error">
      <h2>Failed to load admin data</h2>
      <p>Please refresh the page or try again later.</p>
    </div>
  );
}
