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
      <div className="category-card__header">
        <div className="category-card__emoji" aria-hidden="true">
          {emoji}
        </div>

        <div>
          <p className="category-card__eyebrow">Knowledge Space</p>
          <h2 className="category-card__title">{name}</h2>
        </div>
      </div>

      <div className="category-card__body">
        <p className="category-card__description">
          {description ?? "No description yet. Open this category to start organizing content."}
        </p>
      </div>

      <div className="category-card__footer">
        <Link className="category-card__link" href={`/${slug}`}>
          Open
        </Link>
      </div>
    </article>
  );
}
