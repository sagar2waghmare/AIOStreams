# Nuvio Add-on Manager Worker

A Cloudflare Workers-compatible Stremio/Nuvio protocol gateway. It is intentionally isolated from the Express/Node server so the upstream AIOStreams application remains unchanged.

## What is implemented

- Nuvio/Stremio-style `/manifest.json`, `/catalog`, `/meta`, `/stream`, and `/subtitles` endpoints.
- Nuvio catalog extras (such as search and skip) advertised as object descriptors and forwarded using Nuvio's extra path segment. The deployed Worker is `https://nuvio-addon-manager.smart-upload-stream.workers.dev`.
- Aggregated movie and series catalogs from enabled add-on sources.
- Add-on source and filter management endpoints protected by `ADMIN_TOKEN`.
- A multi-section AIOStreams-inspired dashboard for add-ons, catalog rules, stream exclusions, ranking weights, and installation.
- Isolated configuration profiles, each with a private edit key and its own Nuvio installation URL (`/p/{profileId}/manifest.json`).
- Self-service profile creation with hashed edit-key storage and per-IP hourly creation limits.
- Editable stream exclusions and ranking preferences for quality, minimum seeders, release tags, languages, codecs, audio, visual tags, and source priority, using the original AIOStreams release-title parser.
- Multi-provider metadata merging, including episode-ID fallback for IMDb, TVDB, TMDB, and common anime ID forms.
- Catalog metadata merging and safe duplicate-resolver removal while preserving alternate playback URLs.
- Playback stream pass-through that preserves provider headers, behavior hints, and subtitle entries.
- Preservation of query-string configuration on source manifest URLs.
- A basic `/health` endpoint and per-source stream diagnostics at `/diagnostics/stream/:type/:id.json`.
- D1 schema in `schema.sql`.

## Cloudflare resources

Create a Worker, bind a D1 database as `DB`, and set the Worker secret `ADMIN_TOKEN`. Apply `schema.sql` to the D1 database. Use Cloudflare's current CLI guidance for Worker creation and deployment; no paid hosting is assumed, but usage must remain within the free-tier quotas.

Required bindings:
- `DB`: D1 database.
- `ADMIN_TOKEN`: secret used by dashboard management API.

The public add-on protocol endpoints do not require the admin token. Keep the dashboard token private. Only add trusted HTTPS add-on manifest URLs.

## Local type-check

From the repository root, install the repository's pnpm workspace dependencies, then run:

```sh
pnpm --filter @aiostreams/nuvio-worker typecheck
pnpm --filter @aiostreams/nuvio-worker build
```

The build command bundles `src/index.ts` and `@aiostreams/release-parser` into the deployable `worker.js` module.

## API

- `GET /manifest.json`
- `GET /catalog/:type/:id.json`
- `GET /meta/:type/:id.json`
- `GET /stream/:type/:id.json`
- `GET /subtitles/:type/:id.json` and the optional Nuvio extra path segment
- `POST /api/profiles` (creates a profile and returns its edit key once)
- `GET /api/profiles/:id`, `PUT /api/profiles/:id`, `DELETE /api/profiles/:id` (require that profile's private edit key)
- Legacy admin APIs: `GET /api/addons`, `POST /api/addons`, `PATCH /api/addons/:id`, `DELETE /api/addons/:id`, `GET /api/filters`, `PUT /api/filters`

Profile management requests require `Authorization: Bearer <profile-edit-key>`. The dashboard keeps this key in browser local storage. The public installation URL does not grant permission to edit a profile.

## Important

This is a Cloudflare adapter, not a complete port of the original AIOStreams Node server. The Worker preserves proxy-header and subtitle metadata but does not proxy the media bytes itself; Node-only dispatchers and SOCKS proxy modes are not supported. Add-on compatibility must still be checked against the Nuvio client and real upstream providers. Add-on URLs are restricted to HTTPS and obvious local/private hostnames, but hostname-based checks alone do not fully prevent DNS rebinding. A production deployment should add network egress controls and rate limiting.