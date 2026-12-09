# Nuvio Add-on Manager Worker

A Cloudflare Workers-compatible Stremio/Nuvio protocol gateway. It is intentionally isolated from the Express/Node server so the upstream AIOStreams application remains unchanged.

## What is implemented

- Nuvio/Stremio-style `/manifest.json`, `/catalog`, `/meta`, and `/stream` endpoints.
- Aggregated movie and series catalogs from enabled add-on sources.
- Add-on source and filter management endpoints protected by `ADMIN_TOKEN`.
- Stream blocking and preference-based ranking, with no paid AI service.
- D1 schema in `schema.sql`.

## Cloudflare resources

Create a Worker, bind a D1 database as `DB`, and set the Worker secret `ADMIN_TOKEN`. Apply `schema.sql` to the D1 database. The exact deployment command and binding setup should follow the current Cloudflare CLI documentation and the account's available free-tier quotas.

Required bindings:
- `DB`: D1 database.
- `ADMIN_TOKEN`: secret used by dashboard management API.

The public add-on protocol endpoints do not require the admin token. Keep the dashboard token private. Only add trusted HTTPS add-on manifest URLs.

## Local type-check

From the repository root, install the repository's pnpm workspace dependencies, then run:

```sh
pnpm --filter @aiostreams/nuvio-worker typecheck
```

## API

- `GET /manifest.json`
- `GET /catalog/:type/:id.json`
- `GET /meta/:type/:id.json`
- `GET /stream/:type/:id.json`
- `GET /api/addons`, `POST /api/addons`, `PATCH /api/addons/:id`, `DELETE /api/addons/:id`
- `GET /api/filters`, `PUT /api/filters`

Management API requests require `Authorization: Bearer <ADMIN_TOKEN>`.

## Important

This is the first deployable adapter layer, not a claim that the full AIOStreams Node server has been ported. Add-on compatibility varies; validate against the Nuvio Android TV client and real upstream add-ons before public deployment. Add-on URLs are restricted to HTTPS and obvious local/private hostnames, but production deployments should also apply network egress controls.