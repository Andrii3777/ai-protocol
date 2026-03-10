import { unstable_noStore as noStore } from "next/cache";

import { CategoryCard } from "@/components/CategoryCard";
import { prisma } from "@/lib/prisma";

async function getRootCategories() {
  noStore();

  return prisma.category.findMany({
    where: {
      parentId: null,
    },
    select: {
      id: true,
      emoji: true,
      name: true,
      slug: true,
      description: true,
    },
    orderBy: [{ order: "asc" }, { name: "asc" }],
  });
}

export default async function HomePage() {
  const rootCategories = await getRootCategories();

  return (
    <section className="home">
      <div className="home__intro">
        <p className="home__eyebrow">AI Knowledge Hub</p>
        <h1 className="home__title">Find the right toolchain, pattern, or guide in one place.</h1>
        <p className="home__copy">
          Browse root categories curated for the team. Each category opens into nested
          workflows, documents, and external tool references.
        </p>
      </div>

      {rootCategories.length > 0 ? (
        <div className="category-grid">
          {rootCategories.map((category) => (
            <CategoryCard
              key={category.id}
              description={category.description}
              emoji={category.emoji}
              name={category.name}
              slug={category.slug}
            />
          ))}
        </div>
      ) : (
        <div className="home__empty">
          <h2 className="home__empty-title">No root categories yet</h2>
          <p className="home__empty-copy">
            Open the admin panel to create the first category and populate the portal.
          </p>
        </div>
      )}
    </section>
  );
}
