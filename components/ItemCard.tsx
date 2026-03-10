import Link from "next/link";

type ItemCardProps = {
  title: string;
  description: string | null;
  image: string | null;
  link: string;
  badge: string | null;
};

export function ItemCard({ title, description, image, link, badge }: ItemCardProps) {
  return (
    <article className="item-card">
      <div className="item-card__media">
        {image ? (
          <img alt="" className="item-card__image" src={image} />
        ) : (
          <div className="item-card__image item-card__image--placeholder">No preview</div>
        )}
      </div>

      <div className="item-card__body">
        <div className="item-card__meta">
          {badge ? <span className="item-card__badge">{badge}</span> : null}
        </div>

        <h2 className="item-card__title">
          <Link href={link} rel="noreferrer" target="_blank">
            {title}
          </Link>
        </h2>

        <p className="item-card__description">
          {description ?? "No description yet. Open the external tool page for more details."}
        </p>
      </div>
    </article>
  );
}
