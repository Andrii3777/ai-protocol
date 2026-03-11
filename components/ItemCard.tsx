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
  let hostname = "";
  const visibleDocuments = documents.slice(0, 2);
  const remainingDocuments = documents.length - visibleDocuments.length;

  try {
    hostname = new URL(link).hostname.replace(/^www\./, "");
  } catch {
    hostname = link;
  }

  return (
    <article className="item-card">
      <div className="item-card__glow" aria-hidden="true" />
      <div className="item-card__hover" aria-hidden="true" />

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
        <div className="item-card__header">
          <div className="item-card__title-wrap">
            <p className="item-card__eyebrow">Tool</p>
            <h2 className="item-card__title">
              <Link className="item-card__title-link" href={link} rel="noreferrer" target="_blank">
                {title}
              </Link>
            </h2>
            <p className="item-card__domain">{hostname}</p>
          </div>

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
        </div>

        <p className="item-card__description">
          {description ?? "No description yet. Open the external tool page for more details."}
        </p>
      </div>

      <div className="item-card__documents">
        <span className="item-card__documents-label">Documents:</span>
        <div className="item-card__documents-list">
          {visibleDocuments.length > 0 ? (
            <>
              {visibleDocuments.map((document) => (
                <Link
                  key={document.id}
                  className="item-card__document-link"
                  href={`/docs/${document.slug}`}
                >
                  {document.title}
                </Link>
              ))}

              {remainingDocuments > 0 ? (
                <span className="item-card__documents-more">+{remainingDocuments} more</span>
              ) : null}
            </>
          ) : (
            <span className="item-card__documents-empty">No linked docs</span>
          )}
        </div>
      </div>
    </article>
  );
}
