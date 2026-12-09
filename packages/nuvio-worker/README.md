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
- Editable stream exclusions and preference-based ranking, with no paid AI service.
- Preservation of query-string configuration on source manifest URLs.
- A `/health` check that reports configured/reachable source counts and sanitized upstream errors.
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

The build command compiles `src/index.ts` into the deployable `worker.js` module.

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

This is a standalone adapter implementation, not a claim that the full AIOStreams Node server has been ported. Add-on compatibility varies; validate against the Nuvio Android TV client and real upstream add-ons before public deployment. Add-on URLs are restricted to HTTPS and obvious local/private hostnames, but hostname-based checks alone do not fully prevent DNS rebinding. A production deployment should add network egress controls and rate limiting.