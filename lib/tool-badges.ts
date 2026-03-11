import { Badge } from "@prisma/client";

export const TOOL_BADGE_META: Record<
  Badge,
  {
    label: string;
    tone: "sky" | "amber" | "green" | "violet" | "slate";
  }
> = {
  recommended: {
    label: "Recommended",
    tone: "green",
  },
  new: {
    label: "New",
    tone: "sky",
  },
  popular: {
    label: "Popular",
    tone: "amber",
  },
  experimental: {
    label: "Experimental",
    tone: "violet",
  },
  internal: {
    label: "Internal",
    tone: "slate",
  },
};

export const TOOL_BADGE_OPTIONS = Object.values(Badge).map((value) => ({
  value,
  ...TOOL_BADGE_META[value],
}));

export function getToolBadgeMeta(badge: Badge | string) {
  const knownBadge = badge in TOOL_BADGE_META ? (badge as Badge) : null;

  if (!knownBadge) {
    return {
      label: String(badge),
      tone: "slate" as const,
    };
  }

  return TOOL_BADGE_META[knownBadge];
}
