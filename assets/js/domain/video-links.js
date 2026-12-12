// @ts-check
/* Storefront video links. The merchant pastes a link; the video itself is not uploaded.
   Only https links are accepted. YouTube links get a thumbnail; any other https link is shown as a plain card.
   Invalid links return null and are not shown on the storefront. */

const YOUTUBE_ID = /^[A-Za-z0-9_-]{6,20}$/;
/** A path ending in a video file extension: played by the browser's own player. */
const FILE_PATH = /\.(mp4|m4v|webm|mov|ogv|avi|mkv|3gp)$/i;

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
 * @returns {{ href: string, thumb: string, kind: "youtube" | "file" | "link", embed: string } | null}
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
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      kind: "youtube",
      embed: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`
    };
  }
  const kind = FILE_PATH.test(url.pathname) ? "file" : "link";
  return { href: url.href, thumb: "", kind, embed: "" };
}

/** Videos the storefront shows, in the owner's order: invalid links are dropped. */
export function visibleVideos(list) {
  return (Array.isArray(list) ? list : [])
    .map((video) => ({ ...video, info: parseVideoLink(video?.url) }))
    .filter((video) => video.info);
}

export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;

/** Any video/* MIME type (mp4, webm, mov, avi, mkv, 3gp, ...). */
export function isVideoType(type) {
  return /^video\/[a-z0-9.+-]+$/i.test(String(type || ""));
}

const VIDEO_EXTENSION_TYPES = {
  mp4: "video/mp4",
  m4v: "video/x-m4v",
  webm: "video/webm",
  mov: "video/quicktime",
  avi: "video/x-msvideo",
  mkv: "video/x-matroska",
  "3gp": "video/3gpp",
  mpeg: "video/mpeg",
  mpg: "video/mpeg",
  ogv: "video/ogg",
  wmv: "video/x-ms-wmv",
  flv: "video/x-flv"
};

/** Lower-case extension of a file name, or "" when it has none. */
function fileExtension(name) {
  const text = String(name || "");
  return text.includes(".") ? text.split(".").pop().toLowerCase() : "";
}

/** The video MIME type to send: the browser's type, or one inferred from the extension when the browser gives none. */
export function videoMimeFor(file) {
  if (isVideoType(file?.type)) return file.type;
  return VIDEO_EXTENSION_TYPES[fileExtension(file?.name)] || "";
}

/** File extension used in storage: from the file name when it is sensible, else from the MIME subtype. */
export function videoExtensionFor(file) {
  const fromName = fileExtension(file?.name);
  if (/^[a-z0-9]{1,5}$/.test(fromName)) return fromName;
  const subtype = String(file?.type || "").split("/")[1] || "";
  return (
    subtype
      .replace(/[^a-z0-9]/gi, "")
      .slice(0, 5)
      .toLowerCase() || "bin"
  );
}

/**
 * Checks a picked video file before upload.
 * @param {{ name?: string, type?: string, size?: number } | null | undefined} file
 * @returns {string | null} an error message, or null when the file is acceptable
 */
export function videoFileError(file) {
  if (!file) return "لم يتم اختيار ملف";
  if (!videoMimeFor(file)) return "الملف ليس فيديو. اختر ملف فيديو.";
  if (!(Number(file.size) > 0)) return "الملف فارغ";
  if (Number(file.size) > VIDEO_MAX_BYTES) return "الفيديو أكبر من 50MB";
  return null;
}
