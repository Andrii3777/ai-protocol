import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";

import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { fromDocumentBlockRows } from "@/lib/document-blocks";
import { prisma } from "@/lib/prisma";

type DocumentPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

import { cache } from "react";
import { revalidateTag } from "next/cache";

async function getDocument(slug: string) {
  return prisma.document.findUnique({
    where: { slug },
    select: {
      title: true,
      slug: true,
      cachedBlocks: true,
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
      item: {
        select: {
          title: true,
          category: {
            select: {
              slug: true,
            },
          },
        },
      },
      blocks: {
        select: {
          type: true,
          content: true,
        },
        orderBy: {
          order: "asc",
        },
      },
    },
  });
}

export default async function DocumentPage({ params }: DocumentPageProps) {
  const { slug } = await params;
  const document = await getDocument(slug);

  if (!document) {
    notFound();
  }

  const blocks = document.cachedBlocks 
    ? (document.cachedBlocks as any) 
    : fromDocumentBlockRows(document.blocks);
  const backHref = document.category?.slug
    ? `/${document.category.slug}`
    : document.item?.category.slug
      ? `/${document.item.category.slug}`
      : "/";
  const parentLabel = document.category?.name ?? document.item?.title ?? "Home";

  return (
    <section className="document-page">
      <div className="document-page__header">
        <div>
          <p className="document-page__eyebrow">Document</p>
          <h1 className="document-page__title">{document.title}</h1>
          <p className="document-page__description">
            Long-form team knowledge in a focused reading surface with full editor compatibility.
          </p>
        </div>

        <Link className="category-view__back" href={backHref}>
          Back to {parentLabel}
        </Link>
      </div>

      <div className="document-page__body">
        <DocumentViewer blocks={blocks} />
      </div>
    </section>
  );
}
