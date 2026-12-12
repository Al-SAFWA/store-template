// @ts-check
/* Storefront video links. The merchant pastes a link; the video itself is not uploaded.
   Only https links are accepted. YouTube links get a thumbnail; any other https link is shown as a plain card.
   Invalid links return null and are not shown on the storefront. */

const YOUTUBE_ID = /^[A-Za-z0-9_-]{6,20}$/;

/** @param {string} host */
function normalizeHost(host) {
  return host.toLowerCase().replace(/^(www|m)\./, "");
}

/** @param {URL} url */
function youtubeIdFrom(url) {
  const host = normalizeHost(url.hostname);
  if (host === "youtu.be") return url.pathname.slice(1).split("/")[0] || "";
  if (host !== "youtube.com" && host !== "youtube-nocookie.com") return "";
  if (url.pathname === "/watch") return url.searchParams.get("v") || "";
  const match = url.pathname.match(/^\/(shorts|embed|live)\/([^/?#]+)/);
  return match ? match[2] : "";
}

/**
 * @param {unknown} raw
 * @returns {{ href: string, thumb: string } | null}
 */
export function parseVideoLink(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  let url;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const id = youtubeIdFrom(url);
  if (id && YOUTUBE_ID.test(id)) {
    return {
      href: `https://www.youtube.com/watch?v=${id}`,
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
    };
  }
  return { href: url.href, thumb: "" };
}
