"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type RootCategory = {
  id: string;
  name: string;
  slug: string;
};

type HeaderNavProps = {
  rootCategories: RootCategory[];
};

function isActiveCategory(pathname: string, slug: string) {
  return pathname === `/${slug}` || pathname.startsWith(`/${slug}/`);
}

export function HeaderNav({ rootCategories }: HeaderNavProps) {
  const pathname = usePathname();
  const isAdminRoute =
    pathname === "/admin" ||
    pathname === "/admin/login" ||
    pathname.startsWith("/admin/");

  return (
    <>
      <nav aria-label="Root categories" className="shell__nav">
        {rootCategories.length > 0 ? (
          rootCategories.map((category) => {
            const isActive = isActiveCategory(pathname, category.slug);

            return (
              <Link
                key={category.id}
                aria-current={isActive ? "page" : undefined}
                className={`shell__nav-link${isActive ? " shell__nav-link--active" : ""}`}
                href={`/${category.slug}`}
              >
                {category.name}
              </Link>
            );
          })
        ) : (
          <span className="shell__empty">No root categories yet</span>
        )}
      </nav>

      <div className="shell__actions">
        <Link
          aria-current={isAdminRoute ? "page" : undefined}
          className={`shell__nav-link shell__nav-link--admin${
            isAdminRoute ? " shell__nav-link--active" : ""
          }`}
          href="/admin/login"
        >
          Manage Content
        </Link>
      </div>
    </>
  );
}
