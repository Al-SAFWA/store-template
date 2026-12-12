import { test } from "node:test";
import assert from "node:assert/strict";
import { parseVideoLink } from "../assets/js/domain/video-links.js";

test("YouTube watch, short and mobile links become a canonical link with a thumbnail", () => {
  const id = "dQw4w9WgXcQ";
  for (const link of [
    `https://www.youtube.com/watch?v=${id}&t=10s`,
    `https://youtu.be/${id}`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://www.youtube.com/shorts/${id}`
  ]) {
    const info = parseVideoLink(link);
    assert.equal(info.href, `https://www.youtube.com/watch?v=${id}`, link);
    assert.equal(info.thumb, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, link);
  }
});

test("other https links are accepted as plain links without a thumbnail", () => {
  const info = parseVideoLink("https://vimeo.com/123456789");
  assert.equal(info.href, "https://vimeo.com/123456789");
  assert.equal(info.thumb, "");
});

test("non-https, script and malformed links are rejected", () => {
  for (const link of [
    "http://example.com/v.mp4",
    "javascript:alert(1)",
    "data:text/html,hi",
    "not a url",
    "",
    null,
    undefined
  ]) {
    assert.equal(parseVideoLink(link), null, String(link));
  }
});

test("a YouTube-looking host with a bad id falls back to a plain link", () => {
  const info = parseVideoLink("https://www.youtube.com/watch?v=a");
  assert.equal(info.thumb, "");
});

import { videoFileError, videoExtensionFor, isVideoType, videoMimeFor } from "../assets/js/domain/video-links.js";

test("video files: any video/* format up to 50 MB is accepted", () => {
  for (const type of [
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-msvideo",
    "video/x-matroska",
    "video/3gpp"
  ]) {
    assert.equal(videoFileError({ type, size: 1024 }), null, type);
  }
  assert.equal(videoFileError({ type: "video/mp4", size: 50 * 1024 * 1024 }), null);
});

test("video files: non-video types, empty files and files over 50 MB are refused", () => {
  assert.notEqual(videoFileError({ type: "image/png", size: 1024 }), null);
  assert.notEqual(videoFileError({ type: "application/pdf", size: 1024 }), null);
  assert.notEqual(videoFileError({ type: "video/mp4", size: 0 }), null);
  assert.notEqual(videoFileError({ type: "video/mp4", size: 50 * 1024 * 1024 + 1 }), null);
  assert.notEqual(videoFileError(null), null);
});

test("video extension comes from the file name, else from the MIME subtype", () => {
  assert.equal(videoExtensionFor({ name: "Holiday.MOV", type: "video/quicktime" }), "mov");
  assert.equal(
    videoExtensionFor({ name: "clip", type: "video/x-matroska" }),
    "x-matroska".replace(/[^a-z0-9]/g, "").slice(0, 5)
  );
  assert.equal(videoExtensionFor({ name: "a.b.webm", type: "video/webm" }), "webm");
  assert.equal(isVideoType("video/mp4"), true);
  assert.equal(isVideoType("video/"), false);
  assert.equal(isVideoType("image/png"), false);
});

test("a video with no browser MIME type is still accepted when its extension is a video format", () => {
  assert.equal(videoFileError({ name: "trip.avi", type: "", size: 1024 }), null);
  assert.equal(videoMimeFor({ name: "trip.avi", type: "" }), "video/x-msvideo");
  assert.equal(videoMimeFor({ name: "trip.mkv", type: "" }), "video/x-matroska");
  assert.notEqual(videoFileError({ name: "notes.txt", type: "", size: 1024 }), null);
  assert.equal(videoMimeFor({ name: "trip.mp4", type: "video/mp4" }), "video/mp4");
});

import { visibleVideos } from "../assets/js/domain/video-links.js";

test("YouTube links carry an embed URL built only from the video id", () => {
  const info = parseVideoLink("https://youtu.be/dQw4w9WgXcQ");
  assert.equal(info.kind, "youtube");
  assert.equal(info.embed, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&playsinline=1");
});

test("uploaded or direct video files are played in the page; other links open out", () => {
  assert.equal(
    parseVideoLink("https://abc.supabase.co/storage/v1/object/public/restore-media/videos/2026-11-21/x.mp4").kind,
    "file"
  );
  assert.equal(parseVideoLink("https://cdn.example.com/Clip.WEBM").kind, "file");
  assert.equal(parseVideoLink("https://vimeo.com/123456789").kind, "link");
  assert.equal(parseVideoLink("https://vimeo.com/123456789").embed, "");
});

test("visibleVideos keeps the owner's order and drops invalid links", () => {
  const list = [
    { url: "https://youtu.be/dQw4w9WgXcQ", title: "A" },
    { url: "http://insecure.example.com/x.mp4", title: "B" },
    { url: "https://vimeo.com/1", title: "C" },
    { url: "", title: "D" }
  ];
  const shown = visibleVideos(list);
  assert.deepEqual(
    shown.map((v) => v.title),
    ["A", "C"]
  );
  assert.equal(shown[0].info.kind, "youtube");
  assert.deepEqual(visibleVideos(undefined), []);
});
