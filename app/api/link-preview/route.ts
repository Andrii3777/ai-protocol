import { load } from "cheerio";
import { NextRequest, NextResponse } from "next/server";

import { createEmptyLinkPreview, parseUrl } from "@/lib/link-preview";

function readMeta($: ReturnType<typeof load>, selectors: string[]) {
  for (const selector of selectors) {
    const value = $(selector).attr("content")?.trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function readIcon($: ReturnType<typeof load>, origin: string) {
  const iconHref =
    $('link[rel="icon"]').attr("href") ||
    $('link[rel="shortcut icon"]').attr("href") ||
    $('link[rel="apple-touch-icon"]').attr("href") ||
    "";

  if (!iconHref) {
    return `${origin}/favicon.ico`;
  }

  try {
    return new URL(iconHref, origin).toString();
  } catch {
    return `${origin}/favicon.ico`;
  }
}

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("url")?.trim() ?? "";
  const parsed = parseUrl(target);

  if (!parsed) {
    return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
  }

  try {
    const response = await fetch(parsed.toString(), {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Preview request failed with status ${response.status}`);
    }

    const html = await response.text();
    const finalUrl = response.url || parsed.toString();
    const finalParsed = parseUrl(finalUrl) ?? parsed;
    const origin = finalParsed.origin;
    const $ = load(html);

    const title =
      readMeta($, ['meta[property="og:title"]', 'meta[name="twitter:title"]']) ||
      $("title").first().text().trim() ||
      finalParsed.hostname.replace(/^www\./, "");
    const description =
      readMeta($, ['meta[property="og:description"]', 'meta[name="twitter:description"]']) ||
      $('meta[name="description"]').attr("content")?.trim() ||
      "";
    const image = (() => {
      const value = readMeta($, ['meta[property="og:image"]', 'meta[name="twitter:image"]']);

      if (!value) {
        return "";
      }

      try {
        return new URL(value, origin).toString();
      } catch {
        return "";
      }
    })();
    const siteName =
      readMeta($, ['meta[property="og:site_name"]']) || finalParsed.hostname.replace(/^www\./, "");
    const favicon = readIcon($, origin);

    return NextResponse.json(
      {
        url: finalUrl,
        title,
        description,
        image,
        favicon,
        siteName,
      },
      {
        headers: {
          "cache-control": "s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch {
    return NextResponse.json(createEmptyLinkPreview(parsed.toString()));
  }
}
