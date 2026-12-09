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
    qualityWeights: { "4K": 40, "2160p": 40, "1080p": 30, "720p": 20, "480p": 10 },
    cachedBonus: 15,
    catalogFilters: { blockedGenres: [], includeGenres: [], blockedWords: [], minYear: null, maxYear: null },
  };
}

test("saving a profile does not fetch disabled add-ons", async () => {
  let updated = false;
  const config = {
    addons: [{ id: "offline", name: "Offline source", manifest_url: "https://offline.example/manifest.json", enabled: 0 }],
    filters: defaultFilters(),
  };
  const env = { DB: makeDb({ name: "Test profile", config }, () => { updated = true; }), ADMIN_TOKEN: "unused" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("disabled add-on must not be contacted"); };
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
      { name: "1080p WEB-DL", url: "https://media.example/video.m3u8", behaviorHints: { bingeGroup: "test" } },
    ],
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const request = new Request(`https://nuvio.test/p/${profileId}/stream/movie/tt1234567.json`);
    const result = await worker.fetch(request, env);
    assert.equal(result.status, 200);
    const body = await result.json();
    assert.equal(body.streams.length, 1);
    assert.equal(body.streams[0].url, "https://media.example/video.m3u8");
    assert.deepEqual(body.streams[0].behaviorHints, { bingeGroup: "test" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
