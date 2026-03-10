import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";

import { CategoryCard } from "@/components/CategoryCard";
import { ItemCard } from "@/components/ItemCard";
import { prisma } from "@/lib/prisma";

type CategoryPageProps = {
  params: Promise<{
    categorySlug: string;
  }>;
};

async function getCategory(slug: string) {
  noStore();

  return prisma.category.findFirst({
    where: {
      slug,
    },
    select: {
      id: true,
      name: true,
      description: true,
      parent: {
        select: {
          slug: true,
          name: true,
        },
      },
      children: {
        select: {
          id: true,
          emoji: true,
          name: true,
          slug: true,
          description: true,
        },
        orderBy: [{ order: "asc" }, { name: "asc" }],
      },
      items: {
        select: {
          id: true,
          title: true,
          description: true,
          image: true,
          link: true,
          badge: true,
        },
        orderBy: [{ order: "asc" }, { title: "asc" }],
      },
    },
  });
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { categorySlug } = await params;
  const category = await getCategory(categorySlug);

  if (!category) {
    notFound();
  }

  const backHref = category.parent ? `/${category.parent.slug}` : "/";
  const backLabel = category.parent ? `Back to ${category.parent.name}` : "Back to Home";

  return (
    <section className="category-view">
      <div className="category-view__header">
        <div className="category-view__copy">
          <p className="category-view__eyebrow">Category</p>
          <h1 className="category-view__title">{category.name}</h1>
          {category.description ? (
            <p className="category-view__description">{category.description}</p>
          ) : null}
        </div>

        <Link className="category-view__back" href={backHref}>
          {backLabel}
        </Link>
      </div>

      {category.children.length > 0 ? (
        <section className="category-section">
          <div className="category-section__header">
            <h2 className="category-section__title">Subcategories</h2>
          </div>

          <div className="category-grid">
            {category.children.map((child) => (
              <CategoryCard
                key={child.id}
                description={child.description}
                emoji={child.emoji}
                name={child.name}
                slug={child.slug}
              />
            ))}
          </div>
        </section>
      ) : null}

      {category.items.length > 0 ? (
        <section className="category-section">
          <div className="category-section__header">
            <h2 className="category-section__title">Tools</h2>
          </div>

          <div className="item-grid">
            {category.items.map((item) => (
              <ItemCard
                key={item.id}
                badge={item.badge}
                description={item.description}
                image={item.image}
                link={item.link}
                title={item.title}
              />
            ))}
          </div>
        </section>
      ) : null}

      {category.children.length === 0 && category.items.length === 0 ? (
        <div className="category-view__empty">
          <h2 className="category-view__empty-title">This category is still empty</h2>
          <p className="category-view__empty-copy">
            Add subcategories or tools from the admin panel to populate this section.
          </p>
        </div>
      ) : null}
    </section>
  );
}
