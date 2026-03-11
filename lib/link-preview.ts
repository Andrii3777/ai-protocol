export type LinkPreviewData = {
  url: string;
  title: string;
  description: string;
  image: string;
  favicon: string;
  siteName: string;
};

export function parseUrl(value: string) {
  try {
    const url = new URL(value.trim());

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

export function isStandaloneUrl(value: string) {
  return parseUrl(value) !== null;
}

export function createEmptyLinkPreview(url: string): LinkPreviewData {
  const parsed = parseUrl(url);
  const hostname = parsed?.hostname.replace(/^www\./, "") ?? "";
  const origin = parsed?.origin ?? "";

  return {
    url,
    title: hostname || url,
    description: "",
    image: "",
    favicon: origin ? `${origin}/favicon.ico` : "",
    siteName: hostname,
  };
}
