"use client";

import { useState, useTransition } from "react";

import { authClient } from "@/lib/auth-client";

export function LoginButton() {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleLogin() {
    setErrorMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await authClient.signIn.social({
          provider: "google",
          callbackURL: "/admin",
        });

        if (result.error) {
          setErrorMessage(result.error.message ?? "Authentication failed. Try again.");
        }
      })();
    });
  }

  return (
    <div className="admin-login__actions">
      <button
        className="admin-login__button"
        disabled={isPending}
        onClick={handleLogin}
        type="button"
      >
        {isPending ? "Redirecting..." : "Login with Google"}
      </button>

      {errorMessage ? (
        <p className="admin-login__status admin-login__status--error" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
