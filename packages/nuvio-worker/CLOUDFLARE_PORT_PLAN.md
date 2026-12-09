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
