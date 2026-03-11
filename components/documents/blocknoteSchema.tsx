import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import { createReactBlockSpec } from "@blocknote/react";
import { useEffect, useState } from "react";

import { createEmptyLinkPreview, isStandaloneUrl, LinkPreviewData } from "@/lib/link-preview";

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

export function extractYouTubeVideoId(value: string): string | null {
  try {
    const url = new URL(value.trim());

    if (!YOUTUBE_HOSTS.has(url.hostname)) {
      return null;
    }

    if (url.hostname.includes("youtu.be")) {
      return url.pathname.split("/").filter(Boolean)[0] ?? null;
    }

    if (url.pathname === "/watch") {
      return url.searchParams.get("v");
    }

    if (url.pathname.startsWith("/shorts/") || url.pathname.startsWith("/embed/")) {
      return url.pathname.split("/").filter(Boolean)[1] ?? null;
    }

    return null;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(videoId: string) {
  return `https://www.youtube.com/embed/${videoId}`;
}

async function fetchLinkPreview(url: string): Promise<LinkPreviewData> {
  const response = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);

  if (!response.ok) {
    throw new Error("Failed to load link preview.");
  }

  return (await response.json()) as LinkPreviewData;
}

function getBlockTextContent(block: {
  content?: unknown;
}) {
  const content = block.content;

  if (!Array.isArray(content)) {
    return "";
  }

  return content
    .map((item) => {
      if (!item || typeof item !== "object") {
        return "";
      }

      const record = item as Record<string, unknown>;
      return typeof record.text === "string" ? record.text : "";
    })
    .join("")
    .trim();
}

export function getYouTubeUrlFromBlock(block: {
  type?: string;
  content?: unknown;
}) {
  if (block.type !== "paragraph") {
    return null;
  }

  const text = getBlockTextContent(block);
  const videoId = extractYouTubeVideoId(text);

  if (!videoId) {
    return null;
  }

  return {
    text,
    videoId,
  };
}

export function getBookmarkUrlFromBlock(block: {
  type?: string;
  content?: unknown;
}) {
  if (block.type !== "paragraph") {
    return null;
  }

  const text = getBlockTextContent(block);

  if (!isStandaloneUrl(text) || extractYouTubeVideoId(text)) {
    return null;
  }

  return text;
}

export function createYouTubeEmbedBlock(url: string, videoId: string) {
  return {
    type: "youtubeEmbed" as const,
    props: {
      url,
      videoId,
    },
  };
}

export function createBookmarkEmbedBlock(preview: LinkPreviewData) {
  return {
    type: "bookmarkEmbed" as const,
    props: {
      url: preview.url,
      title: preview.title,
      description: preview.description,
      image: preview.image,
      favicon: preview.favicon,
      siteName: preview.siteName,
    },
  };
}

function BookmarkPreviewCard(props: {
  initialPreview: LinkPreviewData;
}) {
  const [preview, setPreview] = useState(props.initialPreview);

  useEffect(() => {
    const hasPreviewData =
      Boolean(preview.title && preview.title !== preview.url) ||
      Boolean(preview.description) ||
      Boolean(preview.image) ||
      Boolean(preview.siteName);

    if (hasPreviewData) {
      return;
    }

    let cancelled = false;

    fetchLinkPreview(preview.url)
      .then((nextPreview) => {
        if (!cancelled) {
          setPreview(nextPreview);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [preview]);

  return (
    <a
      className="bookmark-card"
      href={preview.url}
      rel="noreferrer"
      target="_blank"
      contentEditable={false}
    >
      <div className="bookmark-card__main">
        <div className="bookmark-card__title">{preview.title || preview.url}</div>
        {preview.description ? (
          <div className="bookmark-card__description">{preview.description}</div>
        ) : null}

        <div className="bookmark-card__meta">
          {preview.favicon ? (
            <img
              alt=""
              className="bookmark-card__favicon"
              height="16"
              src={preview.favicon}
              width="16"
            />
          ) : null}
          <span>{preview.siteName || preview.url}</span>
        </div>
      </div>

      {preview.image ? (
        <div className="bookmark-card__media">
          <img alt="" src={preview.image} />
        </div>
      ) : null}
    </a>
  );
}

const youtubeEmbed = createReactBlockSpec(
  {
    type: "youtubeEmbed" as const,
    propSchema: {
      url: {
        default: "",
      },
      videoId: {
        default: "",
      },
    },
    content: "none",
  },
  {
    render: ({ block }) => {
      const embedUrl = getYouTubeEmbedUrl(block.props.videoId);

      return (
        <div className="youtube-embed-block" contentEditable={false}>
          <div className="youtube-embed-block__frame">
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              src={embedUrl}
              title="YouTube video preview"
            />
          </div>

          <a
            className="youtube-embed-block__link"
            href={block.props.url}
            rel="noreferrer"
            target="_blank"
          >
            {block.props.url}
          </a>
        </div>
      );
    },
    toExternalHTML: ({ block }) => (
      <figure className="youtube-embed-export">
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          src={getYouTubeEmbedUrl(block.props.videoId)}
          title="YouTube video preview"
        />
        <figcaption>
          <a href={block.props.url}>{block.props.url}</a>
        </figcaption>
      </figure>
    ),
    parse: (element) => {
      if (element.tagName === "IFRAME") {
        const src = element.getAttribute("src") ?? "";
        const videoId = extractYouTubeVideoId(src.replace("/embed/", "/watch?v="));

        if (videoId) {
          return {
            url: `https://www.youtube.com/watch?v=${videoId}`,
            videoId,
          };
        }
      }

      if (element instanceof HTMLElement && element.dataset.contentType === "youtubeEmbed") {
        const url = element.dataset.url ?? "";
        const videoId = element.dataset.videoId ?? extractYouTubeVideoId(url) ?? "";

        if (url && videoId) {
          return { url, videoId };
        }
      }

      return undefined;
    },
  },
);

const bookmarkEmbed = createReactBlockSpec(
  {
    type: "bookmarkEmbed" as const,
    propSchema: {
      url: {
        default: "",
      },
      title: {
        default: "",
      },
      description: {
        default: "",
      },
      image: {
        default: "",
      },
      favicon: {
        default: "",
      },
      siteName: {
        default: "",
      },
    },
    content: "none",
  },
  {
    render: ({ block }) => (
      <BookmarkPreviewCard
        initialPreview={{
          url: block.props.url,
          title: block.props.title,
          description: block.props.description,
          image: block.props.image,
          favicon: block.props.favicon,
          siteName: block.props.siteName,
        }}
      />
    ),
    toExternalHTML: ({ block }) => (
      <a href={block.props.url}>
        <strong>{block.props.title || block.props.url}</strong>
        {block.props.description ? <span>{` ${block.props.description}`}</span> : null}
      </a>
    ),
    parse: (element) => {
      if (element instanceof HTMLAnchorElement && isStandaloneUrl(element.href)) {
        return {
          ...createEmptyLinkPreview(element.href),
          title: element.textContent?.trim() || element.href,
        };
      }

      if (element instanceof HTMLElement && element.dataset.contentType === "bookmarkEmbed") {
        const url = element.dataset.url ?? "";

        if (!url) {
          return undefined;
        }

        return {
          url,
          title: element.dataset.title ?? "",
          description: element.dataset.description ?? "",
          image: element.dataset.image ?? "",
          favicon: element.dataset.favicon ?? "",
          siteName: element.dataset.siteName ?? "",
        };
      }

      return undefined;
    },
  },
);

export const documentSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    youtubeEmbed,
    bookmarkEmbed,
  },
});
