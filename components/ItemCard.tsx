import Link from "next/link";

import { getToolBadgeMeta } from "@/lib/tool-badges";

type ItemCardProps = {
  title: string;
  description: string | null;
  image: string | null;
  link: string;
  badges: string[];
  documents?: {
    id: string;
    title: string;
    slug: string;
  }[];
};

export function ItemCard({ title, description, image, link, badges, documents = [] }: ItemCardProps) {
  return (
    <article className="item-card">
      <Link className="item-card__media" href={link} rel="noreferrer" target="_blank">
        {image ? (
          <>
            <img
              alt=""
              aria-hidden="true"
              className="item-card__image item-card__image--blur"
              src={image}
            />
            <img alt={title} className="item-card__image item-card__image--fit" src={image} />
          </>
        ) : (
          <div className="item-card__image item-card__image--placeholder">No preview</div>
        )}
      </Link>

      <div className="item-card__body">
        <div className="item-card__meta">
          {badges.length > 0 ? (
            <div className="item-card__badges">
              {badges.map((badge) => {
                const meta = getToolBadgeMeta(badge);

                return (
                  <span key={badge} className={`tool-badge tool-badge--${meta.tone}`}>
                    {meta.label}
                  </span>
                );
              })}
            </div>
          ) : null}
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

      {documents.length > 0 ? (
        <div className="item-card__documents">
          <span className="item-card__documents-label">Documents:</span>
          <div className="item-card__documents-list">
            {documents.map((document) => (
              <Link
                key={document.id}
                className="item-card__document-link"
                href={`/docs/${document.slug}`}
              >
                {document.title}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}
