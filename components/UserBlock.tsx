"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { authClient } from "@/lib/auth-client";

type UserBlockProps = {
  email: string;
  image: string | null;
};

function getInitial(email: string) {
  return email.trim().charAt(0).toUpperCase();
}

export function UserBlock({ email, image }: UserBlockProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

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
    <div className="user-block">
      <div className="user-block__identity">
        {image ? (
          <img
            alt={email}
            className="user-block__avatar"
            height={34}
            referrerPolicy="no-referrer"
            src={image}
            width={34}
          />
        ) : (
          <span
            aria-hidden="true"
            className="user-block__avatar user-block__avatar--fallback"
          >
            {getInitial(email)}
          </span>
        )}

        <span className="user-block__email" title={email}>
          {email}
        </span>
      </div>

      <button
        className="user-block__logout"
        disabled={isPending}
        onClick={handleLogout}
        type="button"
      >
        {isPending ? "Logging out…" : "Log out"}
      </button>
    </div>
  );
}
