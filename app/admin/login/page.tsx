import { redirect } from "next/navigation";

import { LoginButton } from "@/app/admin/login/LoginButton";
import {
  ACCESS_DENIED_ERROR,
  ACCESS_DENIED_MESSAGE,
  getAdminSession,
} from "@/lib/auth";

type AdminLoginPageProps = {
  searchParams?: {
    error?: string;
  };
};

function getLoginMessage(error?: string) {
  if (!error) {
    return null;
  }

  if (error === ACCESS_DENIED_ERROR) {
    return ACCESS_DENIED_MESSAGE;
  }

  return "Authentication failed. Try again.";
}

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const session = await getAdminSession();

  if (session) {
    redirect("/admin");
  }

  const message = getLoginMessage(searchParams?.error);

  return (
    <section className="admin-login">
      <div className="admin-login__panel">
        <p className="admin-login__eyebrow">Admin Access</p>
        <h1 className="admin-login__title">Sign in before opening the admin workspace.</h1>
        <p className="admin-login__description">
          The admin area is restricted to Google accounts with an email ending in
          {" "}
          <strong>@codeit.pro</strong>.
        </p>

        {message ? (
          <p className="admin-login__status admin-login__status--error" role="alert">
            {message}
          </p>
        ) : null}

        <LoginButton />
      </div>
    </section>
  );
}
