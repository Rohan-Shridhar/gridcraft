import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import request from "supertest";
import { createApp } from "../../server/src/app.js";

/**
 * Parity harness: boots the legacy Express app (server/src/app.js) and the new
 * Nest app (server-nest/dist) side by side and asserts identical HTTP
 * behaviour — status, JSON body and redirect/cookie headers — for the full
 * route matrix. Run with `npm run test:server:nest`.
 */

const ISO_TS = /\d{4}-\d{2}-\d{2}T[\d:.]+Z/g;
const LONG_TOKEN = /[A-Za-z0-9_-]{32,}/g;

function scrubString(value) {
  return value.replace(ISO_TS, "<ts>").replace(LONG_TOKEN, "<token>");
}

function scrub(value) {
  if (Array.isArray(value)) return value.map(scrub);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, entry] of Object.entries(value)) out[key] = scrub(entry);
    return out;
  }
  return typeof value === "string" ? scrubString(value) : value;
}

function cookieNames(res) {
  const raw = res.headers["set-cookie"] || [];
  return raw
    .map((entry) => String(entry).split(";")[0])
    .map((pair) => {
      const [name, ...rest] = pair.split("=");
      const value = rest.join("=");
      return `${name}=${value ? (value.length > 24 ? "<value>" : value) : ""}`;
    })
    .sort();
}

const CASES = [
  // health
  { method: "get", path: "/health" },
  { method: "get", path: "/api/v1/health" },
  // auth
  { method: "get", path: "/api/v1/auth/me" },
  { method: "get", path: "/api/v1/auth/github?format=json" },
  { method: "get", path: "/api/v1/auth/github" },
  { method: "get", path: "/api/v1/auth/github/callback?error=access_denied" },
  { method: "get", path: "/api/v1/auth/github/callback?state=abc123" },
  { method: "post", path: "/api/v1/auth/logout" },
  { method: "post", path: "/api/v1/auth/disconnect" },
  // albums
  { method: "get", path: "/api/v1/albums" },
  { method: "post", path: "/api/v1/albums", body: { name: "Pixel Creatures" } },
  { method: "get", path: "/api/v1/albums/someone/album" },
  { method: "patch", path: "/api/v1/albums/someone/album", body: { name: "x" } },
  { method: "delete", path: "/api/v1/albums/someone/album", body: { confirmName: "x" } },
  { method: "get", path: "/api/v1/albums/someone/album/commits" },
  { method: "get", path: "/api/v1/albums/someone/album/tree" },
  { method: "get", path: "/api/v1/albums/someone/album/compare?base=a&head=b" },
  { method: "post", path: "/api/v1/albums/someone/album/initialize" },
  // stories
  { method: "get", path: "/api/v1/albums/someone/album/stories" },
  { method: "post", path: "/api/v1/albums/someone/album/stories", body: { name: "Intro" } },
  { method: "get", path: "/api/v1/albums/someone/album/stories/story-1" },
  { method: "put", path: "/api/v1/albums/someone/album/stories/story-1", body: { sha: "abc" } },
  { method: "delete", path: "/api/v1/albums/someone/album/stories/story-1", body: { sha: "abc" } },
  { method: "post", path: "/api/v1/albums/someone/album/stories/story-1/frames", body: {} },
  { method: "patch", path: "/api/v1/albums/someone/album/stories/story-1/frames/order", body: {} },
  // artworks
  { method: "get", path: "/api/v1/albums/someone/album/stories/story-1/artworks" },
  { method: "post", path: "/api/v1/albums/someone/album/stories/story-1/artworks", body: { name: "sprite" } },
  { method: "get", path: "/api/v1/albums/someone/album/stories/story-1/artworks/art-1" },
  { method: "put", path: "/api/v1/albums/someone/album/stories/story-1/artworks/art-1", body: { sha: "abc" } },
  { method: "patch", path: "/api/v1/albums/someone/album/stories/story-1/artworks/art-1", body: { name: "x" } },
  { method: "delete", path: "/api/v1/albums/someone/album/stories/story-1/artworks/art-1", body: { sha: "abc" } },
  { method: "get", path: "/api/v1/albums/someone/album/stories/story-1/artworks/art-1/commits" },
  // branches
  { method: "get", path: "/api/v1/albums/someone/album/branches" },
  { method: "post", path: "/api/v1/albums/someone/album/branches", body: { name: "feature" } },
  { method: "get", path: "/api/v1/albums/someone/album/branches/compare?base=a&head=b" },
  { method: "get", path: "/api/v1/albums/someone/album/branches/commits" },
  { method: "get", path: "/api/v1/albums/someone/album/branches/feature" },
  { method: "patch", path: "/api/v1/albums/someone/album/branches/feature", body: { newName: "rename" } },
  { method: "delete", path: "/api/v1/albums/someone/album/branches/feature" },
  // issues
  { method: "get", path: "/api/v1/albums/someone/album/issues" },
  { method: "post", path: "/api/v1/albums/someone/album/issues", body: { title: "Bug" } },
  { method: "get", path: "/api/v1/albums/someone/album/issues/1" },
  { method: "patch", path: "/api/v1/albums/someone/album/issues/1", body: { title: "x" } },
  { method: "post", path: "/api/v1/albums/someone/album/issues/1/comments", body: { body: "hi" } },
  // pulls
  { method: "get", path: "/api/v1/albums/someone/album/pulls" },
  { method: "post", path: "/api/v1/albums/someone/album/pulls", body: { title: "PR" } },
  { method: "get", path: "/api/v1/albums/someone/album/pulls/1" },
  { method: "patch", path: "/api/v1/albums/someone/album/pulls/1", body: { title: "x" } },
  { method: "post", path: "/api/v1/albums/someone/album/pulls/1/comments", body: { body: "hi" } },
  { method: "post", path: "/api/v1/albums/someone/album/pulls/1/reviews", body: { event: "APPROVE" } },
  { method: "put", path: "/api/v1/albums/someone/album/pulls/1/merge" },
  // forks
  { method: "post", path: "/api/v1/albums/someone/album/forks" },
  { method: "get", path: "/api/v1/forks" },
  // unmatched + malformed
  { method: "get", path: "/api/v1/definitely-not-a-route" },
  { method: "get", path: "/no-such-page?x=1" },
  { method: "delete", path: "/api/v1/albums" },
];

const OVERSIZED = { blob: "x".repeat(2.5 * 1024 * 1024) };

let oldApp;
let nestApp;

function call(app, testCase, body) {
  const runner = request(app)[testCase.method](testCase.path);
  return testCase.body || body ? runner.send(testCase.body || body) : runner;
}

async function snapshot(app, testCase, body, cookie) {
  const runner = call(app, testCase, body);
  const res = await (cookie ? runner.set("Cookie", [cookie]) : runner);
  return {
    status: res.status,
    body: scrub(res.body),
    location: scrub(res.headers.location || ""),
    cookies: cookieNames(res),
    cacheControl: res.headers["cache-control"] || "",
  };
}

before(async () => {
  oldApp = createApp();
  const nestMain = await import("../dist/main.js");
  const createNestApp = nestMain.createNestApp || nestMain.default?.createNestApp;
  nestApp = await createNestApp();
  await nestApp.init();
});

after(async () => {
  await nestApp?.close?.();
});

describe("Express ⇄ Nest parity", () => {
  for (const testCase of CASES) {
    it(`${testCase.method.toUpperCase()} ${testCase.path}`, async () => {
      const [legacy, nest] = await Promise.all([
        snapshot(oldApp, testCase),
        snapshot(nestApp.getHttpServer(), testCase),
      ]);
      assert.deepEqual(nest, legacy);
    });
  }

  // A signed session with a token GitHub will reject: exercises cookie verification,
  // token decryption, service dispatch and GitHub error normalisation on both servers.
  describe("with a signed session cookie", () => {
    const authedCases = [
      { method: "get", path: "/api/v1/auth/me" },
      { method: "get", path: "/api/v1/albums" },
      { method: "get", path: "/api/v1/albums/someone/album" },
      { method: "get", path: "/api/v1/forks" },
      { method: "post", path: "/api/v1/albums/someone/album/initialize" },
    ];

    let cookie;

    before(async () => {
      const { signSessionPayload, encryptToken } = await import("../../server/src/utils/crypto.js");
      const { config } = await import("../../server/src/config/env.js");
      const encryptedToken = encryptToken("ghp_gridcraft_parity_probe", config.session.encryptionKey);
      const signed = signSessionPayload(
        {
          user: { login: "parity-probe", id: 1, name: "Parity Probe", avatarUrl: "" },
          encryptedToken,
          createdAt: Date.now(),
        },
        config.session.secret
      );
      cookie = `gc_session=${signed}`;
    });

    for (const testCase of authedCases) {
      it(`${testCase.method.toUpperCase()} ${testCase.path}`, async () => {
        const [legacy, nest] = await Promise.all([
          snapshot(oldApp, testCase, undefined, cookie),
          snapshot(nestApp.getHttpServer(), testCase, undefined, cookie),
        ]);
        assert.deepEqual(nest, legacy);
      });
    }
  });

  it("returns the same public error for malformed JSON on both servers", async () => {
    for (const app of [oldApp, nestApp.getHttpServer()]) {
      const res = await request(app)
        .post("/api/v1/albums")
        .set("Content-Type", "application/json")
        .send('{"name": invalid}');
      assert.equal(res.status, 400);
      assert.deepEqual(res.body, {
        error: { code: "REQUEST_FAILED", message: "Request body must be valid JSON." },
      });
    }
  });

  it("POST /api/v1/albums rejects bodies over 2 MB with PAYLOAD_TOO_LARGE", async () => {
    const [legacy, nest] = await Promise.all([
      snapshot(oldApp, { method: "post", path: "/api/v1/albums" }, OVERSIZED),
      snapshot(nestApp.getHttpServer(), { method: "post", path: "/api/v1/albums" }, OVERSIZED),
    ]);
    assert.deepEqual(nest, legacy);
    assert.equal(nest.status, 413);
    assert.equal(nest.body.error.code, "PAYLOAD_TOO_LARGE");
  });
});
