import Link from "next/link";

type CategoryCardProps = {
  emoji: string;
  name: string;
  description: string | null;
  slug: string;
};

export function CategoryCard({ emoji, name, description, slug }: CategoryCardProps) {
  return (
    <article className="category-card">
      <div className="category-card__emoji" aria-hidden="true">
        {emoji}
      </div>

      <div className="category-card__body">
        <h2 className="category-card__title">{name}</h2>
        <p className="category-card__description">
          {description ?? "No description yet. Open this category to start organizing content."}
        </p>
      </div>

      <Link className="category-card__link" href={`/${slug}`}>
        Open
      </Link>
    </article>
  );
}
