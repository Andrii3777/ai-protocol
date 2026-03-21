"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { authClient } from "@/lib/auth-client";

type RootCategory = {
  id: string;
  name: string;
  slug: string;
};

type HeaderViewer = {
  email: string;
  image: string | null;
};

type HeaderNavProps = {
  rootCategories: RootCategory[];
  viewer: HeaderViewer | null;
};

function isActiveCategory(pathname: string, slug: string) {
  return pathname === `/${slug}` || pathname.startsWith(`/${slug}/`);
}

function getInitial(email: string) {
  return email.trim().charAt(0).toUpperCase();
}

export function HeaderNav({ rootCategories, viewer }: HeaderNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isAdminRoute =
    pathname === "/admin" ||
    pathname === "/admin/login" ||
    pathname.startsWith("/admin/");

  function handleLogout() {
    startTransition(() => {
      void (async () => {
        const result = await authClient.signOut();

        if (!result.error) {
          router.push("/");
          router.refresh();
        }
      })();
    });
  }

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

        {viewer ? (
          <div className="shell__account">
            {viewer.image ? (
              <img
                alt={viewer.email}
                className="shell__avatar"
                height={36}
                src={viewer.image}
                width={36}
              />
            ) : (
              <span
                aria-hidden="true"
                className="shell__avatar shell__avatar--fallback"
              >
                {getInitial(viewer.email)}
              </span>
            )}

            <span className="shell__account-email" title={viewer.email}>
              {viewer.email}
            </span>

            <button
              className="shell__logout"
              disabled={isPending}
              onClick={handleLogout}
              type="button"
            >
              {isPending ? "Logging out..." : "Logout"}
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
