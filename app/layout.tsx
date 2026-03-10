import type { Metadata } from "next";
import Link from "next/link";
import { Space_Grotesk } from "next/font/google";
import { unstable_noStore as noStore } from "next/cache";
import { ReactNode } from "react";

import { prisma } from "@/lib/prisma";
import { Providers } from "@/app/providers";

import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CodeIT AI Protocol",
    template: "%s | CodeIT AI Protocol",
  },
  description: "Internal knowledge hub for AI tools, methods, and practices.",
};

async function getRootCategories() {
  noStore();

  return prisma.category.findMany({
    where: {
      parentId: null,
    },
    select: {
      id: true,
      name: true,
      slug: true,
    },
    orderBy: [{ order: "asc" }, { name: "asc" }],
  });
}

type RootLayoutProps = {
  children: ReactNode;
};

type RootCategory = Awaited<ReturnType<typeof getRootCategories>>[number];

export default async function RootLayout({ children }: RootLayoutProps) {
  const rootCategories = await getRootCategories();

  return (
    <html lang="en">
      <body className={spaceGrotesk.className}>
        <Providers>
          <div className="shell">
            <header className="shell__header">
              <div className="shell__island">
                <Link className="shell__brand" href="/">
                  <span className="shell__brand-title">CodeIT AI Protocol</span>
                  <span className="shell__brand-copy">
                    Centralized AI tools, guides, and team practices
                  </span>
                </Link>

                <nav aria-label="Root categories" className="shell__nav">
                  {rootCategories.length > 0 ? (
                    rootCategories.map((category: RootCategory) => (
                      <Link
                        key={category.id}
                        className="shell__nav-link"
                        href={`/${category.slug}`}
                      >
                        {category.name}
                      </Link>
                    ))
                  ) : (
                    <span className="shell__empty">No root categories yet</span>
                  )}

                  <Link className="shell__nav-link shell__nav-link--admin" href="/admin">
                    Admin
                  </Link>
                </nav>
              </div>
            </header>

            <main className="shell__main">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
