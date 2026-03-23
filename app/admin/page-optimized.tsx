import { AdminTreeClient } from "@/app/admin/AdminTreeClient";
import { getCachedAdminTree } from "@/app/admin/tree-data";

export default async function AdminPage() {
  // Use cached data instead of fresh fetch every time
  const tree = await getCachedAdminTree();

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

      <AdminTreeClient tree={tree} />
    </section>
  );
}
