import { prismaAdapter } from "@better-auth/prisma-adapter";
import { APIError, betterAuth } from "better-auth";
import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";

export const ALLOWED_ADMIN_EMAIL_DOMAIN = "codeit.pro";
export const ACCESS_DENIED_ERROR = "access_denied";
export const ACCESS_DENIED_MESSAGE =
  "Access denied. Use your @codeit.pro account.";
export const ACCESS_DENIED_REDIRECT = `/admin/login?error=${ACCESS_DENIED_ERROR}`;

function requireEnv(name: "GOOGLE_CLIENT_ID" | "GOOGLE_CLIENT_SECRET") {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isAllowedAdminEmail(email?: string | null) {
  return Boolean(email && normalizeEmail(email).endsWith(`@${ALLOWED_ADMIN_EMAIL_DOMAIN}`));
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  socialProviders: {
    google: {
      clientId: requireEnv("GOOGLE_CLIENT_ID"),
      clientSecret: requireEnv("GOOGLE_CLIENT_SECRET"),
      mapProfileToUser: (profile) => {
        const email = normalizeEmail(profile.email);

        if (!isAllowedAdminEmail(email)) {
          throw new APIError("FOUND", {
            code: ACCESS_DENIED_ERROR,
            message: ACCESS_DENIED_MESSAGE,
          }, {
            location: ACCESS_DENIED_REDIRECT,
          });
        }

        return {
          email,
          name: typeof profile.name === "string" ? profile.name : email.split("@")[0],
          image: typeof profile.picture === "string" ? profile.picture : undefined,
        };
      },
      prompt: "select_account",
    },
  },
  onAPIError: {
    errorURL: "/admin/login",
  },
});

export type AuthSession = typeof auth.$Infer.Session;

export async function getAdminSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireAdminSession() {
  const session = await getAdminSession();

  if (!session) {
    throw new Error("Unauthorized");
  }

  return session;
}
