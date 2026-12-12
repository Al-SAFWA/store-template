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

import { videoFileError, VIDEO_FILE_TYPES } from "../assets/js/domain/video-links.js";

test("video files: MP4, WebM and MOV up to 50 MB are accepted", () => {
  for (const type of Object.keys(VIDEO_FILE_TYPES)) {
    assert.equal(videoFileError({ type, size: 1024 }), null, type);
  }
  assert.equal(videoFileError({ type: "video/mp4", size: 50 * 1024 * 1024 }), null);
});

test("video files: other types, empty files and files over 50 MB are refused", () => {
  assert.notEqual(videoFileError({ type: "image/png", size: 1024 }), null);
  assert.notEqual(videoFileError({ type: "video/x-msvideo", size: 1024 }), null);
  assert.notEqual(videoFileError({ type: "video/mp4", size: 0 }), null);
  assert.notEqual(videoFileError({ type: "video/mp4", size: 50 * 1024 * 1024 + 1 }), null);
  assert.notEqual(videoFileError(null), null);
});
