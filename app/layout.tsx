import type { Metadata } from "next";
import Link from "next/link";
import { Space_Grotesk } from "next/font/google";
import { unstable_noStore as noStore } from "next/cache";
import { ReactNode } from "react";

import { prisma } from "@/lib/prisma";
import { Providers } from "@/app/providers";
import { HeaderNav } from "@/components/HeaderNav";
import { UserBlock } from "@/components/UserBlock";
import { getAdminSession } from "@/lib/auth";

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

export default async function RootLayout({ children }: RootLayoutProps) {
  const [rootCategories, session] = await Promise.all([
    getRootCategories(),
    getAdminSession(),
  ]);

  return (
    <html lang="en">
      <body className={spaceGrotesk.className}>
        <Providers>
          <div className="shell">
            <Link className="shell__brand" href="/">
              <span className="shell__brand-title" aria-label="CODEIT AI PROTOCOL">
                CODE<span className="shell__brand-title-it">IT</span> AI PROTOCOL
              </span>
              <span className="shell__brand-tagline">BECAUSE WE KNOW HOW</span>
            </Link>

            <header className="shell__header">
              <div className="shell__island">
                <HeaderNav rootCategories={rootCategories} />
              </div>
            </header>

            {session ? (
              <UserBlock
                email={session.user.email}
                image={session.user.image ?? null}
              />
            ) : null}

            <main className="shell__main">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
