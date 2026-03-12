export const Badge = {
  recommended: "recommended",
  new: "new",
  popular: "popular",
  experimental: "experimental",
  internal: "internal",
} as const;

export type Badge = (typeof Badge)[keyof typeof Badge];
