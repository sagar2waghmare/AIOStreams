import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "./worker.js";

const profileId = "11111111-1111-4111-8111-111111111111";
const editToken = "test-profile-edit-token";
const tokenHash = createHash("sha256").update(editToken).digest("hex");

function makeDb(profile, onRun = () => {}) {
  return {
    prepare(sql) {
      const statement = {
        values: [],
        bind(...values) { this.values = values; return this; },
        async first() {
          if (sql.includes("FROM config_profiles")) {
            return {
              id: profileId,
              name: profile.name,
              config_json: JSON.stringify(profile.config),
              edit_token_hash: tokenHash,
              created_at: "2026-01-01",
              updated_at: "2026-01-01",
            };
          }
          return null;
        },
        async all() { return { results: [] }; },
        async run() { onRun(sql, this.values); return { success: true }; },
      };
      return statement;
    },
  };
}

function defaultFilters() {
  return {
    blockedWords: [],
    minimumQuality: "SD",
    preferredLanguages: [],
    preferredSources: [],
    preferredAudio: [],
    preferredVisualTags: [],
    preferredCodecs: [],
    blockedReleaseTypes: [],
    minimumSeeders: 0,
    qualityWeights: { "4K": 40, "2160p": 40, "1080p": 30, "720p": 20, "480p": 10 },
    cachedBonus: 15,
    seedersBonus: 3,
    catalogFilters: { blockedGenres: [], includeGenres: [], blockedWords: [], minYear: null, maxYear: null },
  };
}

test("saving a profile does not depend on upstream add-on availability", async () => {
  let updated = false;
  const config = {
    addons: [{ id: "offline", name: "Offline source", manifest_url: "https://offline.example/manifest.json", enabled: 1 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }, () => { updated = true; }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("profile save must not contact upstream add-ons"); };
  try {
    const request = new Request(`https://nuvio.test/api/profiles/${profileId}`, {
      method: "PUT",
      headers: { authorization: `Bearer ${editToken}`, "content-type": "application/json" },
      body: JSON.stringify({ name: "Updated profile", config }),
    });
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    assert.equal(updated, true);
    assert.equal((await result.json()).name, "Updated profile");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("stream endpoint drops notices and keeps playable resolver entries", async () => {
  const config = {
    addons: [{ id: "source", name: "Test source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [
      { name: "Click here to donate", externalUrl: "https://donate.example" },
      { name: "1080p WEB-DL", url: "https://media.example/video.m3u8", subtitles: [{ id: "sub-1", url: "https://media.example/subtitles.vtt", lang: "eng" }], behaviorHints: { bingeGroup: "test", proxyHeaders: { request: { Referer: "https://provider.example/" } } } },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const body = await result.json();
    assert.equal(body.streams.length, 1);
    assert.equal(body.streams[0].url, "https://media.example/video.m3u8");
    assert.deepEqual(body.streams[0].behaviorHints, { bingeGroup: "test", proxyHeaders: { request: { Referer: "https://provider.example/" } } });
    assert.deepEqual(body.streams[0].subtitles, [{ id: "sub-1", url: "https://media.example/subtitles.vtt", lang: "eng" }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("metadata merges primary values with missing fields from fallback providers", async () => {
  const config = {
    addons: [
      { id: "primary", name: "Primary", manifest_url: "https://primary.example/manifest.json", enabled: 1 },
      { id: "fallback", name: "Fallback", manifest_url: "https://fallback.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    const meta = url.includes("primary.example")
      ? {
          id: "tt1234567",
          type: "movie",
          name: "Primary title",
          poster: "https://images.example/primary.jpg",
          description: "",
          genres: ["Action"],
          videos: [{ id: "tt1234567:1:1", season: 1, episode: 1, title: "Pilot" }],
        }
      : {
          id: "tt1234567",
          type: "movie",
          name: "Fallback title",
          poster: "https://images.example/fallback.jpg",
          description: "Description from fallback",
          genres: ["Comedy"],
          runtime: "90m",
          videos: [
            { id: "tt1234567:1:1", season: 1, episode: 1, overview: "Episode overview" },
            { id: "tt1234567:1:2", season: 1, episode: 2, title: "Second episode" },
          ],
        };
    return new Response(JSON.stringify({ meta }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/meta/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { meta } = await result.json();
    assert.equal(meta.name, "Primary title");
    assert.equal(meta.poster, "https://images.example/primary.jpg");
    assert.equal(meta.description, "Description from fallback");
    assert.equal(meta.runtime, "90m");
    assert.deepEqual(meta.genres, ["Action", "Comedy"]);
    assert.equal(meta.videos.length, 2);
    assert.equal(meta.videos[0].title, "Pilot");
    assert.equal(meta.videos[0].overview, "Episode overview");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("catalog duplicates are merged instead of losing fallback provider fields", async () => {
  const config = {
    addons: [
      { id: "primary", name: "Primary", manifest_url: "https://primary.example/manifest.json", enabled: 1 },
      { id: "fallback", name: "Fallback", manifest_url: "https://fallback.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    const payload = url.endsWith("/manifest.json")
      ? { catalogs: [{ type: "movie", id: "popular", extra: [] }] }
      : url.includes("primary.example")
        ? { metas: [{ id: "tt7654321", name: "Primary title", genres: ["Action"] }] }
        : { metas: [{ id: "tt7654321", name: "Fallback title", description: "Fallback summary", genres: ["Drama"] }] };
    return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/catalog/movie/nuvio_all_movie.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { metas } = await result.json();
    assert.equal(metas.length, 1);
    assert.equal(metas[0].name, "Primary title");
    assert.equal(metas[0].description, "Fallback summary");
    assert.deepEqual(metas[0].genres, ["Action", "Drama"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
for (const [type, id, baseId] of [
  ["series", "tt1234567:1:2", "tt1234567"],
  ["series", "tvdb:12345:1:2", "tvdb:12345"],
  ["series", "tmdb:456:1:2", "tmdb:456"],
  ["anime", "kitsu:123:5", "kitsu:123"],
]) {
  test(`episode metadata falls back from ${id} to its base ID`, async () => {
    const config = {
      addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
      filters: defaultFilters(),
    };
    const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
    const originalFetch = globalThis.fetch;
    const requestedIds = [];
    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      const requested = decodeURIComponent(url.pathname.split("/").at(-1).replace(/\.json$/, ""));
      requestedIds.push(requested);
      const meta = requested === baseId ? { id: baseId, type, name: "Resolved series" } : null;
      return new Response(JSON.stringify({ meta }), { status: 200, headers: { "content-type": "application/json" } });
    };
    try {
      const request = new Request(`https://nuvio.test/p/${profileId}/meta/${type}/${encodeURIComponent(id)}.json`);
      const result = await worker.fetch(request, env);
      assert.equal(result.status, 200);
      const { meta } = await result.json();
      assert.equal(meta.name, "Resolved series");
      assert.deepEqual(requestedIds, [id, baseId]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
}
test("stream dedup merges exact resolver duplicates but keeps alternate playback URLs", async () => {
  const config = {
    addons: [
      { id: "one", name: "Provider One", manifest_url: "https://one.example/manifest.json", enabled: 1 },
      { id: "two", name: "Provider Two", manifest_url: "https://two.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    const streams = url.includes("one.example")
      ? [{
          name: "1080p WEB-DL",
          url: "https://media.example/main",
          infoHash: "ABCD",
          description: "Primary resolver",
          subtitles: [{ id: "en", url: "https://media.example/en.vtt", lang: "eng" }],
          behaviorHints: { proxyHeaders: { request: { Referer: "https://one.example/" } } },
        }]
      : [
          {
            name: "1080p WEB-DL",
            url: "https://media.example/main",
            infoHash: "abcd",
            description: "Fallback resolver",
            subtitles: [{ id: "hi", url: "https://media.example/hi.vtt", lang: "hin" }],
            behaviorHints: { proxyHeaders: { response: { "Access-Control-Allow-Origin": "*" } } },
          },
          { name: "1080p WEB-DL", url: "https://mirror.example/main", infoHash: "abcd" },
        ];
    return new Response(JSON.stringify({ streams }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { streams } = await result.json();
    assert.equal(streams.length, 2);
    const primary = streams.find((stream) => stream.url === "https://media.example/main");
    assert.ok(primary);
    assert.equal(primary.subtitles.length, 2);
    assert.equal(primary.behaviorHints.proxyHeaders.request.Referer, "https://one.example/");
    assert.equal(primary.behaviorHints.proxyHeaders.response["Access-Control-Allow-Origin"], "*");
    assert.match(primary.description, /Provider One/);
    assert.match(primary.description, /Provider Two/);
    assert.ok(streams.some((stream) => stream.url === "https://mirror.example/main"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("provider failures do not discard successful streams from other add-ons", async () => {
  const config = {
    addons: [
      { id: "limited", name: "Rate-limited", manifest_url: "https://limited.example/manifest.json", enabled: 1 },
      { id: "healthy", name: "Healthy", manifest_url: "https://healthy.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    if (String(input).includes("limited.example")) {
      return new Response(JSON.stringify({ error: "rate limited" }), { status: 429 });
    }
    return new Response(JSON.stringify({ streams: [{ name: "1080p WEB-DL", url: "https://healthy.example/video.m3u8" }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { streams } = await result.json();
    assert.equal(streams.length, 1);
    assert.equal(streams[0].url, "https://healthy.example/video.m3u8");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("empty provider responses produce a valid empty stream list", async () => {
  const config = {
    addons: [{ id: "empty", name: "Empty", manifest_url: "https://empty.example/manifest.json", enabled: 1 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ streams: [] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    assert.deepEqual((await result.json()).streams, []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("original release parser recognizes pixel dimensions for minimum-quality filters", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: { ...defaultFilters(), minimumQuality: "1080p" },
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [
      { name: "The Beldham 2024 1920x1080 WEB-DL", url: "https://media.example/1080.mkv" },
      { name: "The Beldham 2024 720p WEB-DL", url: "https://media.example/720.mkv" },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { streams } = await result.json();
    assert.equal(streams.length, 1);
    assert.equal(streams[0].url, "https://media.example/1080.mkv");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("seeders improve ranking when stream quality is otherwise equal", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/low.mkv", torrent: { seeders: 1 } },
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/high.mkv", torrent: { seeders: 1000 } },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    const { streams } = await result.json();
    assert.equal(streams[0].url, "https://media.example/high.mkv");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("metadata resolution retries providers with IDs learned from another provider", async () => {
  const config = {
    addons: [
      { id: "primary", name: "IMDb provider", manifest_url: "https://primary.example/manifest.json", enabled: 1 },
      { id: "secondary", name: "TMDB provider", manifest_url: "https://secondary.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  const requested = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    const id = decodeURIComponent(url.pathname.split("/").at(-1).replace(/\.json$/, ""));
    const primary = url.hostname === "primary.example";
    requested.push(url.hostname + ":" + id);
    const meta = primary && id === "tt1234567"
      ? { id: "tt1234567", name: "Primary title", description: "", tmdb_id: 9876 }
      : !primary && id === "tmdb:9876"
        ? { id: "tmdb:9876", name: "Secondary title", description: "Resolved through TMDB", genres: ["Drama"] }
        : null;
    return new Response(JSON.stringify({ meta }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/meta/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { meta } = await result.json();
    assert.equal(meta.name, "Primary title");
    assert.equal(meta.description, "Resolved through TMDB");
    assert.deepEqual(meta.genres, ["Drama"]);
    assert.ok(requested.includes("secondary.example:tmdb:9876"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("seeder ranking bonus can be disabled in the saved filter profile", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: { ...defaultFilters(), seedersBonus: 0 },
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/low.mkv", torrent: { seeders: 1 } },
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/high.mkv", torrent: { seeders: 1000 } },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    const { streams } = await result.json();
    assert.equal(streams[0].url, "https://media.example/low.mkv");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("episode metadata uses matching video IDs as cross-provider fallbacks", async () => {
  const config = {
    addons: [
      { id: "primary", name: "Primary", manifest_url: "https://primary.example/manifest.json", enabled: 1 },
      { id: "secondary", name: "Secondary", manifest_url: "https://secondary.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  const requested = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    const id = decodeURIComponent(url.pathname.split("/").at(-1).replace(/\.json$/, ""));
    requested.push(url.hostname + ":" + id);
    const meta = url.hostname === "primary.example" && id === "tt1234567"
      ? { id: "tt1234567", name: "Primary series", videos: [{ id: "tvdb:12345:1:2", season: 1, episode: 2 }] }
      : url.hostname === "secondary.example" && id === "tvdb:12345:1:2"
        ? { id: "tvdb:12345", name: "Resolved episode provider", description: "Episode metadata" }
        : null;
    return new Response(JSON.stringify({ meta }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/meta/series/tt1234567%3A1%3A2.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { meta } = await result.json();
    assert.equal(meta.name, "Primary series");
    assert.equal(meta.description, "Episode metadata");
    assert.ok(requested.includes("secondary.example:tvdb:12345:1:2"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("minimum seeders and blocked release tags filter streams", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: { ...defaultFilters(), minimumSeeders: 10, blockedReleaseTypes: ["cam", "scr"] },
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/low.mkv", torrent: { seeders: 2 } },
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/high.mkv", torrent: { seeders: 100 } },
      { name: "Movie 2024 1080p CAM", url: "https://media.example/cam.mkv", torrent: { seeders: 1000 } },
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/unknown.mkv", torrent: { seeders: "unknown" } },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    const { streams } = await result.json();
    assert.equal(streams.length, 1);
    assert.equal(streams[0].url, "https://media.example/high.mkv");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("preferred audio and visual tags add editable ranking bonuses", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: { ...defaultFilters(), preferredAudio: ["Atmos"], preferredVisualTags: ["Dolby Vision"] },
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [
      { name: "Movie 2024 1080p WEB-DL", url: "https://media.example/basic.mkv" },
      { name: "Movie 2024 1080p WEB-DL DV Atmos", url: "https://media.example/premium.mkv" },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    const { streams } = await result.json();
    assert.equal(streams[0].url, "https://media.example/premium.mkv");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("nested torrent info hashes are accepted as playable stream entries", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [{ name: "Movie 2024 1080p", torrent: { infoHash: "0123456789abcdef", fileIdx: 2, seeders: 12 } }],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    const { streams } = await result.json();
    assert.equal(streams.length, 1);
    assert.equal(streams[0].torrent.infoHash, "0123456789abcdef");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("provider redirects preserve Stremio request headers", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init) => {
    calls.push({ url: String(input), headers: new Headers(init?.headers) });
    if (String(input).startsWith("https://source.example/")) {
      return new Response(null, { status: 302, headers: { location: "https://cdn.example/streams.json" } });
    }
    return new Response(JSON.stringify({ streams: [{ name: "1080p WEB-DL", url: "https://media.example/video.mkv" }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    assert.equal((await result.json()).streams.length, 1);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].headers.get("user-agent"), "Stremio/4.4.168");
    assert.equal(calls[0].headers.get("accept-language"), "en-US,en;q=0.9");
    assert.equal(calls[1].url, "https://cdn.example/streams.json");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("preferred codecs can reorder otherwise equal releases", async () => {
  const config = {
    addons: [{ id: "source", name: "Source", manifest_url: "https://source.example/manifest.json", enabled: 1 }],
    filters: { ...defaultFilters(), preferredCodecs: ["HEVC"] },
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    streams: [
      { name: "Movie 2024 1080p WEB-DL x264", url: "https://media.example/x264.mkv" },
      { name: "Movie 2024 1080p WEB-DL HEVC", url: "https://media.example/hevc.mkv" },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    const { streams } = await result.json();
    assert.equal(streams[0].url, "https://media.example/hevc.mkv");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("subtitle aggregation merges duplicate resolvers and preserves alternate subtitle URLs", async () => {
  const config = {
    addons: [
      { id: "one", name: "Provider One", manifest_url: "https://one.example/manifest.json", enabled: 1 },
      { id: "two", name: "Provider Two", manifest_url: "https://two.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const first = String(input).includes("one.example");
    const subtitles = first
      ? [{ id: "eng", lang: "eng", url: "https://subs.example/en.vtt", headers: { Referer: "https://one.example/" } }]
      : [
          { id: "eng", lang: "eng", url: "https://subs.example/en.vtt", headers: { "User-Agent": "Provider Two" } },
          { id: "eng-alt", lang: "eng", url: "https://mirror.example/en.vtt" },
        ];
    return new Response(JSON.stringify({ subtitles }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/subtitles/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { subtitles } = await result.json();
    assert.equal(subtitles.length, 2);
    const primary = subtitles.find((subtitle) => subtitle.url === "https://subs.example/en.vtt");
    assert.equal(primary.headers.Referer, "https://one.example/");
    assert.equal(primary.headers["User-Agent"], "Provider Two");
    assert.ok(subtitles.some((subtitle) => subtitle.url === "https://mirror.example/en.vtt"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("configured add-on query parameters survive stream endpoint construction", async () => {
  const config = {
    addons: [{ id: "source", name: "Configured source", manifest_url: "https://source.example/addon/manifest.json?token=secret-value&profile=custom", enabled: 1 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify({ streams: [{ name: "1080p WEB-DL", url: "https://media.example/video.mkv" }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const parsed = new URL(requestedUrl);
    assert.equal(parsed.searchParams.get("token"), "secret-value");
    assert.equal(parsed.searchParams.get("profile"), "custom");
    assert.ok(parsed.pathname.endsWith("/stream/movie/tt1234567.json"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("dashboard diagnostics report playable counts and provider failures", async () => {
  const config = {
    addons: [
      { id: "healthy", name: "Healthy source", manifest_url: "https://healthy.example/manifest.json", enabled: 1 },
      { id: "broken", name: "Broken source", manifest_url: "https://broken.example/manifest.json", enabled: 1 },
    ],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    if (String(input).includes("broken.example")) {
      return new Response(JSON.stringify({ error: "upstream unavailable" }), { status: 503 });
    }
    return new Response(JSON.stringify({
      streams: [
        { name: "1080p WEB-DL", url: "https://media.example/video.mkv" },
        { name: "Click here to donate", externalUrl: "https://donate.example" },
      ],
    }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/diagnostics/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const { sources } = await result.json();
    assert.equal(sources.length, 2);
    const healthy = sources.find((source) => source.source === "Healthy source");
    const broken = sources.find((source) => source.source === "Broken source");
    assert.equal(healthy.returned, 2);
    assert.equal(healthy.playable, 1);
    assert.equal(healthy.afterFilters, 1);
    assert.equal(broken.status, "error");
    assert.match(broken.error, /503/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
