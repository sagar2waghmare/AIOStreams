# Cloudflare restoration plan for Nuvio Add-on Manager

## Current state (verified 2026-12-09)

- The original AIOStreams source is already present in this repository on `main` and `nuvio-manager`: `packages/core`, `packages/server`, the original stream pipeline, metadata services, Stremio transformer, and playback/proxy modules.
- The deployed Nuvio Worker is a separate lightweight implementation in `packages/nuvio-worker/src/index.ts`. Its README explicitly says it is an adapter, not a port of the full AIOStreams server.
- The existing Worker currently fetches add-on JSON directly and performs its own simplified filtering/ranking. It does not invoke `AIOStreams`, `StreamFetcher`, `StreamFilterer`, `StreamDeduplicator`, `StreamSorter`, `StremioTransformer`, or the original metadata resolver.
- Original core package is AGPL-3.0-only. Preserve the upstream license and notices for any distributed derivative.

## Target architecture

Keep the Nuvio dashboard and D1 profile model as the control plane. Introduce a Cloudflare runtime adapter that translates each Nuvio profile into the original AIOStreams `UserData` model and calls the original core pipeline. Do not duplicate the original pipeline in the Worker.

### Preserve from original core

- `Wrapper` manifest/resource validation and per-add-on request behavior.
- `StreamFetcher`, `StreamFilterer`, `StreamPrecomputer`, `StreamDeduplicator`, `StreamSorter`, and `StreamContext`.
- Original file/release parser and stream expression evaluation.
- `IdParser`, metadata ID mapping, metadata merging, and episode resolver.
- `StremioTransformer` conversion, subtitle and behavior-hint preservation.
- Original proxy decision logic and resolver URL formats where the runtime supports them.

## Cloudflare compatibility audit

| Original dependency/behavior | Cloudflare finding | Required adaptation |
| --- | --- | --- |
| Express server and Node listener | Worker entrypoints are Fetch-event/request handlers; the existing Express server lifecycle is not a drop-in Worker entrypoint. | Add a Worker-native router for Nuvio protocol endpoints; call core services behind it. |
| `better-sqlite3` | Native SQLite bindings and synchronous local DB driver are not a suitable Workers storage backend. | Implement a D1-backed `DbDriver` and migrate/validate the original schema and SQL dialect assumptions. |
| PostgreSQL driver | Requires an external network database and connection behavior not included in a free-only Cloudflare deployment. | Do not require PostgreSQL; use D1 for persistent configuration/state where supported. |
| Redis cache | Requires an external Redis service. | Use request-local memory for ephemeral values, Cache API/KV/D1 for suitable shared cache cases; define TTL and consistency semantics explicitly. |
| `undici` `ProxyAgent`, `fetch-socks`, custom dispatchers | Workers does not provide general Node socket/dispatcher behavior for arbitrary HTTP/SOCKS proxy tunnels. | Replace outbound HTTP with Worker `fetch`; support only proxy protocols implementable through fetch or a compatible remote proxy endpoint. |
| Built-in media proxy | Must preserve Range requests, response status/headers, streaming bodies, subtitles and auth headers. Video proxy traffic can exceed free quotas. | Implement a separate streaming route with strict header allowlists and end-to-end Range tests; default to pass-through when no supported proxy is configured. Never claim proxy parity until tested. |
| Node filesystem/disk caches and background timers | Workers has a different execution and persistence model; filesystem support is virtual and not a durable disk. | Use D1/KV/R2 only for the specific durable data that needs them; use scheduled events/Queues only where needed and available. |
| Native/unsupported npm packages | Node compatibility is broad but not universal; import shims can exist without functional implementations. | Bundle-test the actual Worker dependency graph and replace unsupported packages rather than relying on import success. |

Cloudflare Node.js compatibility documentation (current): https://developers.cloudflare.com/workers/runtime-apis/nodejs/
Cloudflare compatibility flags: https://developers.cloudflare.com/workers/configuration/compatibility-flags/

## Implementation sequence

1. **Lock the existing dashboard/control plane.** Keep its D1 schema, profiles, install URLs, and editable filter data stable. Add explicit conversion tests from profile configuration to AIOStreams `UserData`.
2. **Create the Worker core adapter.** Establish config bootstrap without importing the Express server. Identify every module-level side effect before importing core.
3. **Storage/cache adapters.** Implement and test D1 `DbDriver`; replace SQL/Redis/disk cache assumptions with documented Cloudflare bindings/backends. Preserve transaction semantics and migrations.
4. **Restore stream pipeline.** Route Nuvio `/stream/:type/:id.json` through original `AIOStreams.initialise()`, `getStreams()`, and `StremioTransformer.transformStreams()`. Map profile filters into native AIOStreams filter/sort configuration rather than maintaining a second pipeline.
5. **Restore metadata and episodes.** Route meta/catalog/subtitles through original core APIs; test IMDb, TMDB, TVDB and Stremio/Cinemeta ID forms, series IDs, season/episode IDs, and cross-provider metadata merging.
6. **Restore playback semantics.** Preserve stream types, `behaviorHints.proxyHeaders`, subtitles, file indexes, torrent sources, external URLs and resolver fields. Add Worker proxy only for supported paths; do not rewrite media URLs unnecessarily.
7. **Regression suite.** Add deterministic fixture tests for movie, series, episode, ID variants, multiple providers, duplicate releases, empty results, malformed manifests, provider timeouts/429/5xx, headers, subtitles, Range/206 playback, redirects and proxy failure. Run core tests and Worker integration tests.
8. **Deploy only after gates pass.** Run typecheck, core tests, Worker build, local Miniflare integration tests, then deploy to a staging Worker and verify live Nuvio responses and actual playback before changing the production install URL.

## Release gates

- No regressions to profile CRUD or dashboard configuration.
- Original stream pipeline is demonstrably called by the deployed Worker.
- All provider errors are isolated and visible without converting notices into playable streams.
- Metadata/episode IDs resolve correctly in fixture coverage.
- Stream response preserves original resolver fields and playback headers.
- Proxy behavior is tested separately from stream discovery.
- Worker dependency graph contains no required native binding, unsupported socket dispatcher, or server-listener assumption.
- Free-tier feasibility is measured; high-bandwidth proxying is not assumed to be free.

## Important scope note

This plan restores the original AIOStreams engine behind the Nuvio interface. It does not promise that every upstream add-on always has a result, that every provider permits Cloudflare egress, or that proxying arbitrary video traffic fits within Cloudflare's free quotas.


## Follow-up source inspection (2026-12-09)

The first implementation pass must respect several details confirmed directly in the source:

1. **There is already a database abstraction.** `packages/core/src/db/driver/types.ts` defines `DbDriver` with async `exec/query/one/maybeOne/count/tx`, dialect-aware fragments, ping and close. This is the right seam for a D1 adapter. However, `Dialect` currently permits only `sqlite | postgres`, and `packages/core/src/db/connect.ts` statically imports both native drivers plus Node `path/fs/url`. A D1 adapter therefore needs a new binding-based driver registration path and SQL compatibility tests; it is not enough to implement the interface and keep the existing connector.
2. **D1 is not a drop-in SQLite connection.** The current SQLite driver uses synchronous `better-sqlite3`, WAL pragmas, a connection mutex and synchronous transaction ownership. D1 exposes asynchronous prepared statements and transaction/batch semantics. The adapter must preserve transaction guarantees or explicitly refactor callers that depend on them. D1 SQL parameter binding and supported SQLite syntax must be tested against every migration and repository query used by the stream path.
3. **The original runtime has module-load and process-lifecycle assumptions.** `packages/core/src/config/index.ts` creates a SettingsStore and registers a recurring settings-sync task during `initialiseConfig()`. `packages/core/src/utils/env.ts` reads `process.env`, dotenv files, local resource JSON and Node filesystem/crypto modules. A Worker entrypoint must supply a Worker-safe bootstrap and avoid running process-global scheduled tasks per request.
4. **The original core cache is backend-selecting, not just a simple map.** `packages/core/src/utils/cache.ts` can instantiate memory, SQL or Redis backends. Redis is a Node client; SQL cache uses the core DB. The Worker adapter must select a request-isolated memory backend or a Cloudflare binding backend, and must prevent cross-request mutable cache leakage.
5. **The core engine is configured through its full `UserData` schema.** `AIOStreams` constructs Fetcher, Filterer, Precomputer, Deduplicator, Sorter, Limiter and Proxifier from `UserData`, then `initialise()` runs preset generation and manifest discovery. The current Nuvio profile shape (`addons[]` plus custom filters) is not a native `UserData` object. A tested translation model is required; arbitrary Stremio addon manifests must not be incorrectly treated as AIOStreams preset definitions.
6. **Outbound HTTP is a major compatibility seam.** The original Wrapper calls shared `makeRequest`, which can use header presets, redirects, cooldowns and custom dispatchers. Cloudflare `fetch` cannot implement arbitrary Node socket dispatchers or SOCKS tunnels. Keep standard HTTPS add-on fetching first; mark unsupported proxy/impersonation modes as unsupported rather than silently dropping headers or proxy behavior.

### Immediate technical gates before wiring the stream route

- Add D1 as an explicit driver/runtime binding without importing `better-sqlite3` or `pg` into the Worker bundle.
- Run the original migration set against D1 and compare schema/migration outcomes.
- Prove transaction behavior for the repositories used by configuration, cache, metadata and locks.
- Introduce a Worker bootstrap that initializes settings from supported bindings without dotenv, filesystem reads, recurring in-process tasks or Redis.
- Define and validate the Nuvio-profile-to-`UserData` mapping, including how ordinary external Stremio add-ons enter the original pipeline.
- Bundle the core entrypoint and inspect the complete dependency graph; a successful TypeScript compile alone is not a runtime compatibility test.
- Only after these gates pass, connect `/stream/:type/:id.json` to `AIOStreams.initialise()`, `getStreams()` and `StremioTransformer.transformStreams()`.

