import { parseTorrentTitle } from "@aiostreams/release-parser";
type Source = { id: string; name: string; manifest_url: string; enabled: number };
type Filters = { blockedWords: string[]; minimumQuality: string; preferredLanguages: string[]; preferredSources: string[]; preferredAudio: string[]; preferredVisualTags: string[]; preferredCodecs: string[]; blockedReleaseTypes: string[]; minimumSeeders: number; qualityWeights: Record<string, number>; cachedBonus: number; seedersBonus: number; catalogFilters: { blockedGenres: string[]; includeGenres: string[]; blockedWords: string[]; minYear: number | null; maxYear: number | null } };
interface Statement { bind(...values: unknown[]): Statement; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
interface Database { prepare(sql: string): Statement }
interface Env { DB: Database; ADMIN_TOKEN: string }
type JsonObject = Record<string, any>;
type ProfileConfig = { addons: Source[]; filters: Filters };
type ConfigProfile = { id: string; name: string; config: ProfileConfig; edit_token_hash?: string; created_at?: string; updated_at?: string };
const DEFAULT_FILTERS: Filters = { blockedWords: [], minimumQuality: "SD", preferredLanguages: [], preferredSources: [], preferredAudio: [], preferredVisualTags: [], preferredCodecs: [], blockedReleaseTypes: [], minimumSeeders: 0, qualityWeights: { "4K": 40, "2160p": 40, "1080p": 30, "720p": 20, "480p": 10 }, cachedBonus: 15, seedersBonus: 3, catalogFilters: { blockedGenres: [], includeGenres: [], blockedWords: [], minYear: null, maxYear: null } };
const QUALITY: Record<string, number> = { SD: 0, "480p": 1, "720p": 2, "1080p": 3, "2160p": 4, "4K": 4 };
function response(data: unknown, status = 200): Response { return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" } }); }
function error(message: string, status = 400): Response { return response({ error: message }, status); }
function authorized(req: Request, env: Env): boolean { return Boolean(env.ADMIN_TOKEN) && req.headers.get("authorization") === "Bearer " + env.ADMIN_TOKEN; }
function safeManifestUrl(input: string): URL {
  const url = new URL(input);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Use an HTTPS manifest URL without embedded credentials.");
  const host = url.hostname.toLowerCase();
  if (host.startsWith("[") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) throw new Error("Use a public DNS hostname, not an IP address.");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host === "0.0.0.0") throw new Error("Local and private network addresses are not allowed.");
  return url;
}
function addonBase(manifestUrl: string): string { const u = new URL(manifestUrl); u.search = ""; u.hash = ""; u.pathname = u.pathname.replace(/\/manifest\.json\/?$/i, "").replace(/\/+$/, "") + "/"; return u.toString(); }
async function fetchJson(url: string): Promise<JsonObject> {
  let current = safeManifestUrl(url);
  for (let redirects = 0; redirects <= 3; redirects++) {
    const res = await fetch(current, { headers: { accept: "application/json", "accept-language": "en-US,en;q=0.9", "user-agent": "Stremio/4.4.168" }, signal: AbortSignal.timeout(10000), redirect: "manual" });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get("location");
      if (!location) throw new Error("Upstream redirect did not include a location.");
      current = safeManifestUrl(new URL(location, current).toString());
      continue;
    }
    if (!res.ok) throw new Error("Upstream returned HTTP " + res.status);
    const data = await res.json(); if (!data || typeof data !== "object") throw new Error("Upstream returned invalid JSON."); return data as JsonObject;
  }
  throw new Error("Upstream returned too many redirects.");
}
async function hashToken(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2,"0")).join("");
}
async function profileAuthorized(request: Request, profile: ConfigProfile): Promise<boolean> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i,"") ?? "";
  return Boolean(token && profile.edit_token_hash && (await hashToken(token)) === profile.edit_token_hash);
}
async function getProfile(env: Env, id: string): Promise<ConfigProfile | null> {
  const row = await env.DB.prepare("SELECT id,name,config_json,edit_token_hash,created_at,updated_at FROM config_profiles WHERE id=?").bind(id).first<{ id: string; name: string; config_json: string; edit_token_hash?: string; created_at?: string; updated_at?: string }>();
  if (!row) return null;
  try { return { id: row.id, name: row.name, config: JSON.parse(row.config_json), edit_token_hash: row.edit_token_hash, created_at: row.created_at, updated_at: row.updated_at }; } catch { return null; }
}
async function getSources(env: Env, profileId?: string): Promise<Source[]> {
  if (profileId) { const profile = await getProfile(env, profileId); return (profile?.config.addons ?? []).filter((source) => source.enabled === 1); }
  const result = await env.DB.prepare("SELECT id,name,manifest_url,enabled FROM addon_sources WHERE enabled=1 ORDER BY name").all<Source>(); return result.results ?? [];
}
async function getFilters(env: Env, profileId?: string): Promise<Filters> {
  if (profileId) { const profile = await getProfile(env, profileId); return profile?.config.filters ?? DEFAULT_FILTERS; }
  const row = await env.DB.prepare("SELECT value FROM manager_settings WHERE key='filters'").first<{ value: string }>();
  if (!row) return DEFAULT_FILTERS; try { return { ...DEFAULT_FILTERS, ...JSON.parse(row.value) }; } catch { return DEFAULT_FILTERS; }
}
async function sourceManifest(source: Source): Promise<JsonObject> { return fetchJson(source.manifest_url); }
function sourceEndpoint(source: Source, path: string): string { const target = new URL(path.replace(/^\/+/, ""), addonBase(source.manifest_url)); const original = new URL(source.manifest_url); original.searchParams.forEach((value, key) => target.searchParams.set(key, value)); return target.toString(); }
function sourceRequestEndpoint(source: Source, path: string, request: Request): string { const target = new URL(sourceEndpoint(source, path)); new URL(request.url).searchParams.forEach((value, key) => { if (!target.searchParams.has(key)) target.searchParams.set(key, value); }); return target.toString(); }
function queryString(req: Request): string { return new URL(req.url).searchParams.toString(); }
const releaseParseCache = new Map<string, ReturnType<typeof parseTorrentTitle>>();
function parseReleaseTitle(title: string): ReturnType<typeof parseTorrentTitle> {
  const cached = releaseParseCache.get(title);
  if (cached) {
    releaseParseCache.delete(title);
    releaseParseCache.set(title, cached);
    return cached;
  }
  const parsed = parseTorrentTitle(title);
  if (releaseParseCache.size >= 2000) {
    const oldest = releaseParseCache.keys().next().value;
    if (oldest !== undefined) releaseParseCache.delete(oldest);
  }
  releaseParseCache.set(title, parsed);
  return parsed;
}
function streamQuality(text: string): string {
  const quickQuality = text.match(/\b(2160p|4k|1080p|720p|480p)\b/i)?.[1];
  const matchedQuality = quickQuality ?? parseReleaseTitle(text).resolution ?? "SD";
  return matchedQuality.toLowerCase() === "4k" ? "4K" : matchedQuality.toLowerCase();
}
function scoreStream(stream: JsonObject, filters: Filters): number {
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  const quality = streamQuality(text);
  let score = filters.qualityWeights?.[quality] ?? 0;
  if (/cached|⚡|real.?debrid|torbox/i.test(text)) score += filters.cachedBonus ?? 0;
  if (filters.preferredLanguages?.some((v) => text.includes(v.toLowerCase()))) score += 20;
  if (filters.preferredSources?.some((v) => text.includes(v.toLowerCase()))) score += 15;
  if (filters.preferredAudio?.length || filters.preferredVisualTags?.length || filters.preferredCodecs?.length) {
    const parsed = parseReleaseTitle(text);
    const parsedAudio = (parsed.audio ?? []).map((value) => value.toLowerCase());
    const parsedVisual = (parsed.hdr ?? []).map((value) => value.toLowerCase());
    const parsedCodecs = (parsed.codec ? [parsed.codec] : []).map((value) => value.toLowerCase());
    if (filters.preferredAudio?.some((v) => text.includes(v.toLowerCase()) || parsedAudio.some((value) => value.includes(v.toLowerCase())))) score += 10;
    if (filters.preferredVisualTags?.some((v) => text.includes(v.toLowerCase()) || parsedVisual.some((value) => value.includes(v.toLowerCase())))) score += 10;
    if (filters.preferredCodecs?.some((v) => text.includes(v.toLowerCase()) || parsedCodecs.some((value) => value.includes(v.toLowerCase())))) score += 10;
  }
  const seeders = Number(stream.torrent?.seeders ?? stream.seeders ?? 0);
  if (Number.isFinite(seeders) && seeders > 0) score += Math.min(20, Math.round(Math.log2(seeders + 1) * (filters.seedersBonus ?? 3)));
  return score;
}
function isPlayableStream(stream: JsonObject): boolean {
  if (!stream || typeof stream !== "object" || Array.isArray(stream)) return false;
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  if (/donat|support the project|join (our |the )?discord|no streams found|click here to donate|latest updates.*support|rate.?limit exceeded|too many requests|temporarily unavailable|service unavailable|upstream error|failed to fetch|request failed/i.test(text)) return false;
  return ["url", "infoHash", "ytId", "externalUrl"].some((key) => typeof stream[key] === "string" && stream[key].trim().length > 0) || (typeof stream.torrent?.infoHash === "string" && stream.torrent.infoHash.trim().length > 0);
}
function isBlocked(stream: JsonObject, filters: Filters): boolean {
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  if ((filters.blockedWords ?? []).some((word) => word && text.includes(word.toLowerCase()))) return true;
  const quality = streamQuality(text);
  if ((QUALITY[quality] ?? 0) < (QUALITY[filters.minimumQuality] ?? 0)) return true;
  const seeders = Number(stream.torrent?.seeders ?? stream.seeders ?? 0);
  const minimumSeeders = Number(filters.minimumSeeders ?? 0);
  if (minimumSeeders > 0 && (!Number.isFinite(seeders) || seeders < minimumSeeders)) return true;
  if (filters.blockedReleaseTypes?.length) {
    const releaseTypes = (parseReleaseTitle(text).releaseTypes ?? []).map((value) => value.toLowerCase());
    if (filters.blockedReleaseTypes.some((tag) => tag && (text.includes(tag.toLowerCase()) || releaseTypes.some((value) => value.includes(tag.toLowerCase()))))) return true;
  }
  return false;
}
function isRecord(value: unknown): value is JsonObject {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function deduplicateSubtitles(items: JsonObject[]): JsonObject[] {
  const unique: JsonObject[] = [];
  const byKey = new Map<string, JsonObject>();
  for (const item of items) {
    const lang = String(item.lang ?? item.language ?? "").toLowerCase();
    const format = String(item.format ?? "").toLowerCase();
    const identity = typeof item.url === "string" && item.url ? "url:" + item.url : typeof item.id === "string" && item.id ? "id:" + item.id : "";
    if (!identity) { unique.push(item); continue; }
    const key = identity + "|lang:" + lang + "|format:" + format;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      unique.push(item);
    } else {
      Object.assign(existing, mergeMetadataObjects(existing, item));
    }
  }
  return unique;
}
function streamDedupKey(stream: JsonObject): string | null {
  const fileIndex = stream.fileIdx ?? stream.torrent?.fileIdx ?? 0;
  if (typeof stream.url === "string" && stream.url) return "url:" + stream.url + "|file:" + fileIndex;
  if (typeof stream.externalUrl === "string" && stream.externalUrl) return "external:" + stream.externalUrl + "|file:" + fileIndex;
  if (typeof stream.ytId === "string" && stream.ytId) return "youtube:" + stream.ytId;
  const infoHash = stream.infoHash ?? stream.torrent?.infoHash;
  if (typeof infoHash === "string" && infoHash) return "hash:" + infoHash.toLowerCase() + "|file:" + fileIndex;
  return null;
}
function deduplicateStreams(streams: JsonObject[]): JsonObject[] {
  const unique: JsonObject[] = [];
  const byKey = new Map<string, JsonObject>();
  for (const stream of streams) {
    const key = streamDedupKey(stream);
    if (!key) { unique.push(stream); continue; }
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, stream);
      unique.push(stream);
      continue;
    }
    const merged = mergeMetadataObjects(existing, stream);
    const descriptions = [...new Set([existing.description, stream.description].filter((value) => typeof value === "string" && value.trim()))];
    if (descriptions.length) merged.description = descriptions.join("\n");
    Object.assign(existing, merged);
  }
  return unique;
}
function metadataLookupIds(type: string, id: string): string[] {
  const ids = [id];
  if (type === "series" || type.startsWith("anime")) {
    const seriesEpisodeId = id.match(/^(.*):([0-9]+):([0-9]+)$/);
    const animeEpisodeId = type.startsWith("anime") ? id.match(/^(.*):([0-9]+)$/) : null;
    const baseId = type.startsWith("anime") ? (animeEpisodeId?.[1] ?? seriesEpisodeId?.[1]) : seriesEpisodeId?.[1];
    if (baseId) ids.push(baseId);
  }
  return ids;
}
function mergeMetadataObjects(primary: JsonObject, fallback: JsonObject): JsonObject {
  const merged: JsonObject = { ...fallback, ...primary };
  for (const [key, fallbackValue] of Object.entries(fallback)) {
    const primaryValue = primary[key];
    if (key === "videos" && Array.isArray(primaryValue) && Array.isArray(fallbackValue)) {
      const videos = new Map<string, JsonObject>();
      for (const video of [...primaryValue, ...fallbackValue]) {
        if (!isRecord(video)) continue;
        const videoKey = String(video.id ?? String(video.season ?? "") + ":" + String(video.episode ?? "") + ":" + String(video.title ?? ""));
        const existing = videos.get(videoKey);
        videos.set(videoKey, existing ? mergeMetadataObjects(existing, video) : video);
      }
      merged.videos = [...videos.values()];
    } else if (Array.isArray(primaryValue) && Array.isArray(fallbackValue)) {
      const values = new Map<string, unknown>();
      for (const value of [...primaryValue, ...fallbackValue]) {
        const valueKey = isRecord(value) ? String(value.id ?? value.name ?? JSON.stringify(value)) : String(value);
        if (!values.has(valueKey)) values.set(valueKey, value);
      }
      merged[key] = [...values.values()];
    } else if (isRecord(primaryValue) && isRecord(fallbackValue)) {
      merged[key] = mergeMetadataObjects(primaryValue, fallbackValue);
    } else if (primaryValue === undefined || primaryValue === null || primaryValue === "") {
      merged[key] = fallbackValue;
    }
  }
  return merged;
}
function metadataAliases(metas: JsonObject[], requestedId: string): string[] {
  const aliases = new Set<string>();
  const add = (prefix: string, value: unknown) => {
    if (typeof value !== "string" && typeof value !== "number") return;
    const raw = String(value).trim();
    if (!raw) return;
    if (prefix === "imdb") {
      const imdb = raw.replace(/^imdb:/i, "");
      aliases.add(imdb.startsWith("tt") ? imdb : "tt" + imdb);
    } else {
      const normalized = raw.replace(new RegExp("^" + prefix + ":", "i"), "");
      aliases.add(prefix + ":" + normalized);
    }
  };
  const requestedEpisode = requestedId.match(/^(.*):([0-9]+):([0-9]+)$/);
  for (const meta of metas) {
    if (typeof meta.id === "string" && meta.id !== requestedId) aliases.add(meta.id);
    if (requestedEpisode && Array.isArray(meta.videos)) {
      const season = Number(requestedEpisode[2]), episode = Number(requestedEpisode[3]);
      for (const video of meta.videos) {
        if (isRecord(video) && Number(video.season) === season && Number(video.episode) === episode && typeof video.id === "string" && video.id !== requestedId) aliases.add(video.id);
      }
    }
    const ids = isRecord(meta.ids) ? meta.ids : {};
    const external = isRecord(meta.external_ids) ? meta.external_ids : {};
    add("imdb", meta.imdb_id ?? meta.imdbId ?? meta.imdb ?? ids.imdb ?? ids.imdb_id ?? external.imdb_id);
    add("tmdb", meta.tmdb_id ?? meta.tmdbId ?? meta.themoviedb_id ?? ids.tmdb ?? ids.tmdb_id ?? external.tmdb_id);
    add("tvdb", meta.tvdb_id ?? meta.tvdbId ?? meta.thetvdb_id ?? ids.tvdb ?? ids.tvdb_id ?? external.tvdb_id);
    add("mal", meta.mal_id ?? meta.malId ?? ids.mal ?? ids.mal_id);
    add("anilist", meta.anilist_id ?? meta.anilistId ?? ids.anilist ?? ids.anilist_id);
    add("kitsu", meta.kitsu_id ?? meta.kitsuId ?? ids.kitsu ?? ids.kitsu_id);
    add("anidb", meta.anidb_id ?? meta.anidbId ?? ids.anidb ?? ids.anidb_id);
  }
  return [...aliases].filter((id) => id !== requestedId).slice(0, 8);
}
function mergeMetadataList(items: JsonObject[]): JsonObject | null {
  if (!items.length) return null;
  return items.slice(1).reduce((merged, item) => mergeMetadataObjects(merged, item), items[0]);
}
function uniqueMetas(items: JsonObject[]): JsonObject[] {
  const metas = new Map<string, JsonObject>();
  for (const item of items) {
    const key = String(item.imdb_id || item.imdbId || item.id || (String(item.name || item.title || "").toLowerCase() + "|" + (item.releaseInfo || "")));
    const existing = metas.get(key);
    metas.set(key, existing ? mergeMetadataObjects(existing, item) : item);
  }
  return [...metas.values()];
}
function catalogAllowed(meta: JsonObject, filters: Filters): boolean {
  const rules = filters.catalogFilters ?? DEFAULT_FILTERS.catalogFilters;
  const genres = Array.isArray(meta.genres) ? meta.genres.map((g: unknown) => String(g).toLowerCase()) : String(meta.genres ?? "").split(/[,|]/).map((g) => g.trim().toLowerCase()).filter(Boolean);
  if (rules.blockedGenres.some((g) => genres.includes(g.toLowerCase()))) return false;
  if (rules.includeGenres.length && !rules.includeGenres.some((g) => genres.includes(g.toLowerCase()))) return false;
  const text = [meta.name, meta.title, meta.description].filter(Boolean).join(" ").toLowerCase();
  if (rules.blockedWords.some((word) => word && text.includes(word.toLowerCase()))) return false;
  const year = Number(String(meta.releaseInfo ?? meta.releaseDate ?? "").match(/(19|20)\d{2}/)?.[0] ?? 0);
  if (rules.minYear !== null && year && year < rules.minYear) return false;
  if (rules.maxYear !== null && year && year > rules.maxYear) return false;
  return true;
}
async function aggregateCatalog(type: string, req: Request, env: Env, extraSegment = "", profileId?: string): Promise<JsonObject> {
  const sources = await getSources(env, profileId);
  const manifests = await Promise.all(sources.map(async (s) => { try { return { source: s, manifest: await sourceManifest(s) }; } catch { return null; } }));
  const requested = new URLSearchParams(extraSegment);
  new URL(req.url).searchParams.forEach((value, key) => requested.set(key, value));
  const tasks = [];
  for (const item of manifests) {
    if (!item) continue;
    for (const catalog of (item.manifest.catalogs ?? []).filter((c: JsonObject) => c.type === type)) {
      const supported = new Set([
        ...(Array.isArray(catalog.extra) ? catalog.extra.map((v: unknown) => typeof v === "string" ? v : (v as JsonObject)?.name).filter((v: unknown): v is string => typeof v === "string") : []),
        ...(Array.isArray(catalog.extraSupported) ? catalog.extraSupported.filter((v: unknown): v is string => typeof v === "string") : [])
      ]);
      const forwarded = new URLSearchParams();
      requested.forEach((value, key) => { if (supported.has(key)) forwarded.set(key, value); });
      const extraPath = forwarded.toString().replace(/\+/g, "%20");
      const endpoint = "catalog/" + encodeURIComponent(type) + "/" + encodeURIComponent(catalog.id) + (extraPath ? "/" + extraPath : "") + ".json";
      tasks.push(fetchJson(sourceEndpoint(item.source, endpoint)).then((v) => Array.isArray(v.metas) ? v.metas : []).catch(() => []));
    }
  }
  const filters = await getFilters(env, profileId);
  return { metas: uniqueMetas((await Promise.all(tasks)).flat()).filter((meta) => catalogAllowed(meta, filters)) };
}
const DASHBOARD = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#10131b"><title>Nuvio Add-on Manager</title>
<style>
:root{color-scheme:dark;--bg:#0c0f16;--panel:#141a25;--panel2:#1a2230;--line:#283244;--muted:#9aa8bd;--text:#edf2fa;--blue:#6385f5;--green:#36c99a;--red:#e26b78;font:14px Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text)}button,input,select,textarea{font:inherit}button{cursor:pointer}.shell{min-height:100vh}.top{height:68px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 26px;background:#10151f;position:sticky;top:0;z-index:5}.brand{display:flex;align-items:center;gap:12px;font-weight:750;font-size:16px}.logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#7090ff,#435bc4);display:grid;place-items:center;font-weight:900}.topright{display:flex;align-items:center;gap:10px}.profile-select{width:220px}.layout{display:grid;grid-template-columns:230px minmax(0,1fr);max-width:1440px;margin:auto}.side{padding:24px 14px;border-right:1px solid var(--line);min-height:calc(100vh - 68px)}.side-label{font-size:10px;letter-spacing:1.5px;color:#75839a;font-weight:800;padding:12px 12px 8px}.nav{width:100%;text-align:left;border:0;background:transparent;color:#aab6c9;padding:11px 12px;border-radius:9px;margin:2px 0;display:flex;gap:12px;align-items:center}.nav:hover{background:#1a2230;color:white}.nav.active{background:#202d4b;color:#cbd8ff}.nav .ico{width:18px;text-align:center}.main{padding:32px clamp(18px,4vw,54px);max-width:1120px;width:100%;margin:auto}.eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:1.4px;color:#8fa6ff;font-weight:800}.heading{font-size:27px;letter-spacing:-.5px;margin:7px 0}.sub{color:var(--muted);line-height:1.6;margin:0 0 24px}.page{display:none}.page.active{display:block}.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px;margin:14px 0}.card h3{font-size:15px;margin:0 0 6px}.desc{color:var(--muted);font-size:12px;line-height:1.55;margin:0 0 16px}.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.field{display:flex;flex-direction:column;gap:7px;margin:12px 0}.field label{font-size:12px;color:#c6d0df;font-weight:650}.field small{font-size:11px;color:#8492a8}.input,select,textarea{width:100%;background:#0e1420;border:1px solid #303c50;color:var(--text);border-radius:9px;padding:11px 12px;outline:none}.input:focus,select:focus,textarea:focus{border-color:var(--blue);box-shadow:0 0 0 3px #6385f522}.btn{border:1px solid #3a4963;background:#202a3b;color:#eaf0ff;padding:10px 14px;border-radius:9px;font-weight:650}.btn:hover{filter:brightness(1.12)}.btn.primary{background:var(--blue);border-color:var(--blue);color:white}.btn.ghost{background:transparent}.btn.danger{color:#ffabb2;border-color:#6a3943;background:#2a1c25}.btn.small{font-size:12px;padding:7px 10px}.actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center}.addon{display:flex;align-items:center;gap:12px;padding:13px 0;border-top:1px solid var(--line)}.addon:first-child{border-top:0}.addon-icon{width:36px;height:36px;border-radius:10px;background:#26334a;display:grid;place-items:center;color:#a8bcff;font-weight:800;flex:none}.addon-info{min-width:0;flex:1}.addon-name{font-weight:700}.addon-url{color:#8594aa;font-size:11px;overflow-wrap:anywhere;margin-top:3px}.pill{font-size:10px;color:#83e1bf;background:#15372f;padding:4px 8px;border-radius:20px}.switch{width:38px;height:22px;border-radius:20px;background:#39465a;position:relative;border:0;flex:none}.switch:after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;background:#dce4f1;border-radius:50%;transition:.15s}.switch.on{background:#357f6a}.switch.on:after{left:19px;background:white}.installbox{display:flex;gap:8px;align-items:center}.installbox input{font-family:ui-monospace,monospace;font-size:12px}.statrow{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.stat{background:#111824;border:1px solid var(--line);border-radius:11px;padding:16px}.stat b{display:block;font-size:23px;margin-bottom:3px}.stat span{color:var(--muted);font-size:11px}.notice{border:1px solid #355c54;background:#142720;color:#b9f1df;padding:12px 14px;border-radius:10px;font-size:12px;line-height:1.5}.warning{border-color:#66512e;background:#2a2418;color:#f3d8a3}.savebar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0 4px}.save-status{color:var(--muted);font-size:12px}.empty{text-align:center;padding:28px;color:var(--muted)}.empty b{display:block;color:var(--text);margin-bottom:5px}.tokenrow{display:flex;gap:8px}.tokenrow input{flex:1}.mobile-menu{display:none}
@media(max-width:800px){.layout{grid-template-columns:1fr}.side{display:flex;overflow:auto;min-height:0;padding:8px;border-right:0;border-bottom:1px solid var(--line);position:sticky;top:68px;background:var(--bg);z-index:4}.side-label{display:none}.nav{white-space:nowrap;width:auto;padding:10px}.main{padding:24px 16px}.top{padding:0 14px}.profile-select{width:145px}.grid2{grid-template-columns:1fr}.statrow{grid-template-columns:1fr 1fr}.brand span:last-child{display:none}}
@media(max-width:450px){.topright .btn{display:none}.profile-select{width:135px}.heading{font-size:23px}.installbox{flex-direction:column;align-items:stretch}}
</style></head><body><div class="shell">
<header class="top"><div class="brand"><div class="logo">N</div><span>Nuvio Add-on Manager</span></div><div class="topright"><select id="profileSelect" class="input profile-select" aria-label="Configuration profile"></select><button class="btn primary" id="newProfile">＋ New profile</button></div></header>
<div class="layout"><aside class="side"><div class="side-label">CONFIGURATION</div>
<button class="nav active" data-page="overview"><span class="ico">◫</span>Overview</button><button class="nav" data-page="addons"><span class="ico">▣</span>Add-ons</button><button class="nav" data-page="catalogs"><span class="ico">▤</span>Catalogs</button><button class="nav" data-page="streams"><span class="ico">▶</span>Streams</button><button class="nav" data-page="ranking"><span class="ico">↕</span>Sorting & ranking</button><div class="side-label">FINISH</div><button class="nav" data-page="install"><span class="ico">↗</span>Install in Nuvio</button><button class="nav" data-page="account"><span class="ico">⚙</span>Dashboard access</button>
</aside><main class="main">
<section class="page active" id="page-overview"><div class="eyebrow">Configuration workspace</div><h1 class="heading">Build your add-on</h1><p class="sub">Combine your favourite add-ons, customise catalogs and tune stream results. Every profile gets its own installation URL.</p>
<div class="statrow"><div class="stat"><b id="statAddons">0</b><span>Configured add-ons</span></div><div class="stat"><b id="statCatalogs">2</b><span>Unified catalogs</span></div><div class="stat"><b id="statProfile">1</b><span>Active profile</span></div></div>
<div class="card"><h3>Current configuration</h3><p class="desc">Your changes are saved to this profile and used by its personal Nuvio installation URL.</p><div class="field"><label>Configuration name</label><input id="profileName" class="input" maxlength="80" placeholder="My Nuvio setup"></div><div class="actions"><button class="btn primary" id="saveOverview">Save configuration</button><button class="btn" data-goto="install">Get installation URL</button></div></div>
<div class="notice">Tip: create separate profiles for different devices or preferences. Each profile has its own add-ons, filters and installation link.</div>
</section>
<section class="page" id="page-addons"><div class="eyebrow">Sources</div><h1 class="heading">Add-ons</h1><p class="sub">Choose the add-ons that should contribute catalogs, metadata and streams to this profile.</p>
<div class="card"><h3>Add an add-on</h3><p class="desc">Paste the add-on's manifest URL. It must be an HTTPS URL ending in manifest.json.</p><div class="grid2"><div class="field"><label>Add-on name</label><input id="addonName" class="input" placeholder="Example: Torrentio"></div><div class="field"><label>Manifest URL</label><input id="addonUrl" class="input" placeholder="https://example.com/manifest.json"></div></div><button class="btn primary" id="addAddon">＋ Add add-on</button></div>
<div class="card"><h3>Installed sources <span class="pill" id="addonCount">0</span></h3><p class="desc">Toggle a source off without removing it. Disabled sources are excluded from this installation.</p><div id="addonList" class="empty"><b>No add-ons yet</b>Add a source above to start building your unified add-on.</div></div>
<div class="card"><h3>Test provider streams</h3><p class="desc">Check which enabled providers return playable streams for a title, and whether your filters remove them.</p><div class="grid2"><div class="field"><label>Media type</label><select id="diagnosticType" class="input"><option value="movie">Movie</option><option value="series">Series / episode</option></select></div><div class="field"><label>Title ID</label><input id="diagnosticId" class="input" placeholder="IMDb, TVDB or TMDB ID"></div></div><button class="btn" id="runDiagnostics">Test enabled sources</button><div id="diagnosticResults" style="margin-top:12px"></div></div></section>
<section class="page" id="page-catalogs"><div class="eyebrow">Discovery</div><h1 class="heading">Catalog customisation</h1><p class="sub">Control which titles appear in your combined movie and series catalogs.</p>
<div class="card"><h3>Genre rules</h3><p class="desc">Use comma-separated genre names. Matching is case-insensitive.</p><div class="grid2"><div class="field"><label>Block these genres</label><input id="blockedGenres" class="input" placeholder="Horror, Romance"></div><div class="field"><label>Only include these genres</label><input id="includeGenres" class="input" placeholder="Action, Comedy"><small>Leave empty to allow every genre except blocked ones.</small></div></div></div>
<div class="card"><h3>Title and release year</h3><div class="field"><label>Hide titles containing these words</label><input id="catalogBlockedWords" class="input" placeholder="cam, sample"></div><div class="grid2"><div class="field"><label>Minimum release year</label><input id="minYear" class="input" type="number" min="1900" max="2100" placeholder="Any year"></div><div class="field"><label>Maximum release year</label><input id="maxYear" class="input" type="number" min="1900" max="2100" placeholder="Any year"></div></div></div></section>
<section class="page" id="page-streams"><div class="eyebrow">Playback</div><h1 class="heading">Stream filters</h1><p class="sub">Remove unwanted streams before Nuvio displays them.</p>
<div class="card"><h3>Quality requirements</h3><div class="field"><label>Minimum stream quality</label><select id="minimumQuality" class="input"><option value="SD">Any quality (SD+)</option><option value="480p">480p</option><option value="720p">720p HD</option><option value="1080p">1080p Full HD</option><option value="2160p">2160p 4K</option><option value="4K">4K</option></select></div><div class="field"><label>Block streams containing these words</label><input id="blockedWords" class="input" placeholder="cam, telesync, low bitrate"></div><div class="grid2"><div class="field"><label>Block release tags</label><input id="blockedReleaseTypes" class="input" placeholder="CAM, SCR, TS"></div><div class="field"><label>Minimum seeders</label><input id="minimumSeeders" class="input" type="number" min="0" max="100000" step="1"></div></div></div>
<div class="card"><h3>Language preferences</h3><div class="field"><label>Preferred languages</label><input id="preferredLanguages" class="input" placeholder="Hindi, English, Tamil"><small>Matching streams receive a ranking bonus on the next tab.</small></div><div class="field"><label>Preferred add-on sources</label><input id="preferredSources" class="input" placeholder="Torrentio, your trusted add-on"></div><div class="grid2"><div class="field"><label>Preferred audio</label><input id="preferredAudio" class="input" placeholder="Atmos, TrueHD, DTS-HD"></div><div class="field"><label>Preferred visual tags</label><input id="preferredVisualTags" class="input" placeholder="Dolby Vision, HDR10, HDR"></div><div class="field"><label>Preferred codecs</label><input id="preferredCodecs" class="input" placeholder="HEVC, AV1, x265"></div></div></div></section>
<section class="page" id="page-ranking"><div class="eyebrow">Personalisation</div><h1 class="heading">Sorting & ranking</h1><p class="sub">Tune how streams are ordered. Higher scores appear first. This runs locally in the Worker without a paid AI API.</p>
<div class="card"><h3>Quality score weights</h3><p class="desc">Set the points awarded to each quality. A stream can also receive language, source and cached bonuses.</p><div class="grid2"><div class="field"><label>4K score</label><input id="weight4k" class="input" type="number" min="-100" max="200"></div><div class="field"><label>2160p score</label><input id="weight2160" class="input" type="number" min="-100" max="200"></div><div class="field"><label>1080p score</label><input id="weight1080" class="input" type="number" min="-100" max="200"></div><div class="field"><label>720p score</label><input id="weight720" class="input" type="number" min="-100" max="200"></div><div class="field"><label>480p score</label><input id="weight480" class="input" type="number" min="-100" max="200"></div><div class="field"><label>Cached stream bonus</label><input id="cachedBonus" class="input" type="number" min="0" max="200"></div><div class="field"><label>Seeders bonus strength</label><input id="seedersBonus" class="input" type="number" min="0" max="10" step="0.5"></div></div><div class="notice">Preferred language adds 20 points and preferred source adds 15 points. Cached detection and seeders add configurable bonuses.</div></div></section>
<section class="page" id="page-install"><div class="eyebrow">Ready to use</div><h1 class="heading">Install in Nuvio</h1><p class="sub">Save your configuration, then copy this profile's installation URL into Nuvio's add-on installer.</p>
<div class="card"><h3>Your personal installation URL</h3><p class="desc">This URL loads only the add-ons and filters saved in the selected profile.</p><div class="installbox"><input id="installUrl" class="input" readonly placeholder="Save your profile to generate an installation URL"><button class="btn primary" id="copyInstall">Copy URL</button></div><div class="actions" style="margin-top:14px"><a id="openManifest" class="btn" href="#" target="_blank" rel="noreferrer">Open manifest</a><button class="btn" id="saveInstall">Save configuration</button></div></div>
<div class="notice warning">Keep your dashboard access token private. The installation URL is a shareable profile link; anyone who has it can use that profile's add-on configuration.</div>
</section>
<section class="page" id="page-account"><div class="eyebrow">Security</div><h1 class="heading">Dashboard access</h1><p class="sub">Connect with your private dashboard token. It is stored only in this browser's local storage and sent to protected management endpoints.</p><div class="card"><h3>Profile edit key</h3><p class="desc" id="connectionStatus">Your private edit key is stored in this browser. It is separate from the public installation URL.</p><button class="btn" id="copyEditKey">Copy profile edit key</button></div><div class="card"><h3>Configuration profiles</h3><p class="desc">Create separate setups for different devices, family members or preferences.</p><button class="btn danger" id="deleteProfile">Delete selected profile</button></div></section>
<div class="savebar"><span id="saveStatus" class="save-status">Ready</span><button class="btn primary" id="saveAll">Save configuration</button></div>
</main></div></div>
<script>
(function(){
const $=id=>document.getElementById(id), csv=id=>$(id).value.split(',').map(v=>v.trim()).filter(Boolean), token=()=>current?.editToken||'';
let profiles=[], current=null, config=null, activePage='overview';
const defaults=()=>({addons:[],filters:{blockedWords:[],minimumQuality:'SD',preferredLanguages:[],preferredSources:[],preferredAudio:[],preferredVisualTags:[],preferredCodecs:[],blockedReleaseTypes:[],minimumSeeders:0,qualityWeights:{'4K':40,'2160p':40,'1080p':30,'720p':20,'480p':10},cachedBonus:15,seedersBonus:3,catalogFilters:{blockedGenres:[],includeGenres:[],blockedWords:[],minYear:null,maxYear:null}}});
async function api(path,opts){const r=await fetch(path,Object.assign({},opts||{},{headers:Object.assign({'content-type':'application/json','authorization':'Bearer '+token()},(opts&&opts.headers)||{})}));let d={};try{d=await r.json()}catch(e){}if(!r.ok)throw Error(d.error||('Request failed: '+r.status));return d}
function say(s){$('saveStatus').textContent=s}
function goto(page){activePage=page;document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.page===page));window.scrollTo(0,0)}
document.querySelectorAll('.nav').forEach(n=>n.addEventListener('click',()=>goto(n.dataset.page)));document.querySelectorAll('[data-goto]').forEach(n=>n.addEventListener('click',()=>goto(n.dataset.goto)));
function fillForm(){const f=config.filters||defaults().filters, c=f.catalogFilters||defaults().filters.catalogFilters;$('profileName').value=current.name||'';$('blockedWords').value=(f.blockedWords||[]).join(', ');$('minimumQuality').value=f.minimumQuality||'SD';$('preferredLanguages').value=(f.preferredLanguages||[]).join(', ');$('preferredSources').value=(f.preferredSources||[]).join(', ');$('preferredAudio').value=(f.preferredAudio||[]).join(', ');$('preferredVisualTags').value=(f.preferredVisualTags||[]).join(', ');$('preferredCodecs').value=(f.preferredCodecs||[]).join(', ');$('blockedReleaseTypes').value=(f.blockedReleaseTypes||[]).join(', ');$('minimumSeeders').value=f.minimumSeeders??0;$('cachedBonus').value=f.cachedBonus??15;$('seedersBonus').value=f.seedersBonus??3;$('blockedGenres').value=(c.blockedGenres||[]).join(', ');$('includeGenres').value=(c.includeGenres||[]).join(', ');$('catalogBlockedWords').value=(c.blockedWords||[]).join(', ');$('minYear').value=c.minYear??'';$('maxYear').value=c.maxYear??'';const w=f.qualityWeights||{};$('weight4k').value=w['4K']??40;$('weight2160').value=w['2160p']??40;$('weight1080').value=w['1080p']??30;$('weight720').value=w['720p']??20;$('weight480').value=w['480p']??10;renderAddons();$('statAddons').textContent=config.addons.length;$('statProfile').textContent=profiles.length||1}
function collect(){const f=config.filters||defaults().filters;f.blockedWords=csv('blockedWords');f.minimumQuality=$('minimumQuality').value;f.preferredLanguages=csv('preferredLanguages');f.preferredSources=csv('preferredSources');f.preferredAudio=csv('preferredAudio');f.preferredVisualTags=csv('preferredVisualTags');f.preferredCodecs=csv('preferredCodecs');f.blockedReleaseTypes=csv('blockedReleaseTypes');f.minimumSeeders=Number($('minimumSeeders').value||0);f.cachedBonus=Number($('cachedBonus').value||0);f.seedersBonus=Number($('seedersBonus').value||0);f.qualityWeights={'4K':Number($('weight4k').value||0),'2160p':Number($('weight2160').value||0),'1080p':Number($('weight1080').value||0),'720p':Number($('weight720').value||0),'480p':Number($('weight480').value||0)};f.catalogFilters={blockedGenres:csv('blockedGenres'),includeGenres:csv('includeGenres'),blockedWords:csv('catalogBlockedWords'),minYear:$('minYear').value===''?null:Number($('minYear').value),maxYear:$('maxYear').value===''?null:Number($('maxYear').value)};config.filters=f;current.name=$('profileName').value.trim()||'My Nuvio configuration';return config}
function renderAddons(){const root=$('addonList');$('addonCount').textContent=config.addons.length;if(!config.addons.length){root.className='empty';root.innerHTML='<b>No add-ons yet</b>Add a source above to start building your unified add-on.';return}root.className='';root.innerHTML='';config.addons.forEach((a,i)=>{const row=document.createElement('div');row.className='addon';const icon=document.createElement('div');icon.className='addon-icon';icon.textContent=(a.name||'A').slice(0,1).toUpperCase();const info=document.createElement('div');info.className='addon-info';const name=document.createElement('div');name.className='addon-name';name.textContent=a.name;const url=document.createElement('div');url.className='addon-url';url.textContent=a.manifest_url;info.append(name,url);const toggle=document.createElement('button');toggle.className='switch'+(a.enabled?' on':'');toggle.title=a.enabled?'Disable source':'Enable source';toggle.setAttribute('aria-label',toggle.title);toggle.onclick=()=>{a.enabled=a.enabled?0:1;renderAddons()};const remove=document.createElement('button');remove.className='btn danger small';remove.textContent='Remove';remove.onclick=()=>{config.addons.splice(i,1);renderAddons()};row.append(icon,info,toggle,remove);root.append(row)})}
function persistProfiles(){localStorage.setItem('nuvio-profiles',JSON.stringify(profiles))}
async function loadProfiles(selectId){try{profiles=JSON.parse(localStorage.getItem('nuvio-profiles')||'[]')}catch(e){profiles=[]}if(!Array.isArray(profiles))profiles=[];if(!profiles.length){const p=await api('/api/profiles',{method:'POST',body:JSON.stringify({name:'My Nuvio setup'})});profiles=[{id:p.id,name:p.name,editToken:p.editToken,installUrl:p.installUrl}];persistProfiles()}const chosen=selectId||current?.id||profiles[0].id;current=profiles.find(p=>p.id===chosen)||profiles[0];$('profileSelect').innerHTML='';profiles.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;$('profileSelect').append(o)});$('profileSelect').value=current.id;try{await loadProfile()}catch(err){if(/Profile not found|Invalid profile edit token|Unauthorized/i.test(err.message)){const stale=current;profiles=profiles.filter(p=>p.id!==stale.id);const p=await api('/api/profiles',{method:'POST',body:JSON.stringify({name:stale.name||'My Nuvio setup'})});profiles.push({id:p.id,name:p.name,editToken:p.editToken,installUrl:p.installUrl});persistProfiles();current=profiles[profiles.length-1];$('profileSelect').innerHTML='';profiles.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;$('profileSelect').append(o)});$('profileSelect').value=current.id;await loadProfile();say('A stale profile was replaced. Your new profile is ready to save.');return}throw err}}
async function loadProfile(){const p=await api('/api/profiles/'+current.id);current=Object.assign({},p,{editToken:current.editToken});config=p.config||defaults();config.addons=config.addons||[];fillForm();updateInstall(p.installUrl)}
function updateInstall(url){$('installUrl').value=url||'';$('openManifest').href=url||'#';$('statAddons').textContent=config?.addons?.length||0}
async function save(){try{if(!current||!current.id||!current.editToken)throw Error('Your profile is not connected. Reload this page to create a fresh profile.');say('Saving configuration…');collect();const editToken=current.editToken;const p=await api('/api/profiles/'+current.id,{method:'PUT',body:JSON.stringify({name:current.name,config:config})});current=Object.assign({},p,{editToken:editToken});const old=profiles.find(x=>x.id===p.id);if(old){old.name=p.name;old.installUrl=p.installUrl;}persistProfiles();const opt=$('profileSelect').selectedOptions[0];if(opt)opt.textContent=p.name;updateInstall(p.installUrl);say('Saved successfully');return p}catch(e){say('Save failed: '+e.message);alert('Save failed: '+e.message);throw e}}
$('profileSelect').addEventListener('change',async e=>{try{await loadProfileFor(e.target.value)}catch(err){say(err.message)}});async function loadProfileFor(id){await loadProfiles(id)}
$('newProfile').onclick=async()=>{const name=prompt('Name this configuration profile','My Nuvio setup');if(name===null)return;try{const p=await api('/api/profiles',{method:'POST',body:JSON.stringify({name:name})});profiles.push({id:p.id,name:p.name,editToken:p.editToken,installUrl:p.installUrl});persistProfiles();await loadProfiles(p.id);goto('overview');say('New profile created')}catch(e){say(e.message)}};
$('runDiagnostics').onclick=async()=>{const id=$('diagnosticId').value.trim();if(!id){say('Enter a title ID');return}try{await save();say('Checking enabled providers…');const report=await api('/p/'+encodeURIComponent(current.id)+'/diagnostics/stream/'+encodeURIComponent($('diagnosticType').value)+'/'+encodeURIComponent(id)+'.json');const root=$('diagnosticResults');root.innerHTML='';if(!report.sources.length){root.textContent='No enabled sources in this profile.'}for(const source of report.sources){const row=document.createElement('div');row.className='addon';const info=document.createElement('div');info.className='addon-info';const title=document.createElement('div');title.className='addon-name';title.textContent=source.source+' — '+(source.status==='ok'?'OK':'Error');const detail=document.createElement('div');detail.className='addon-url';detail.textContent=source.status==='ok'?(source.returned+' returned · '+source.playable+' playable · '+source.afterFilters+' after filters'):(source.error||'Provider request failed');info.append(title,detail);row.append(info);root.append(row)}say('Provider test finished')}catch(e){say('Provider test failed: '+e.message)}};
$('addAddon').onclick=()=>{const name=$('addonName').value.trim(),url=$('addonUrl').value.trim();if(!name||!url){say('Enter an add-on name and manifest URL');return}if(!/^https:\/\//i.test(url)||!url.toLowerCase().includes('manifest.json')){say('Enter a valid HTTPS manifest URL');return}config.addons.push({id:crypto.randomUUID(),name:name,manifest_url:url,enabled:1});$('addonName').value='';$('addonUrl').value='';renderAddons();say('Add-on added. Save to apply it.')};
$('saveAll').onclick=()=>save().catch(()=>{});$('saveOverview').onclick=()=>save().catch(()=>{});$('saveInstall').onclick=()=>save().catch(()=>{});$('copyInstall').onclick=async()=>{try{await save();await navigator.clipboard.writeText($('installUrl').value);say('Installation URL copied')}catch(e){say(e.message)}};
$('copyEditKey').onclick=async()=>{try{await navigator.clipboard.writeText(current.editToken);say('Profile edit key copied')}catch(e){say(e.message)}};
$('deleteProfile').onclick=async()=>{if(!confirm('Delete this profile? Its installation URL will stop working.'))return;try{await api('/api/profiles/'+current.id,{method:'DELETE'});profiles=profiles.filter(p=>p.id!==current.id);persistProfiles();current=null;await loadProfiles();say('Profile deleted')}catch(e){say(e.message)}};
async function init(){try{await loadProfiles();$('connectionStatus').textContent='This browser has access to your saved configuration profiles.';goto('overview')}catch(e){goto('account');$('connectionStatus').textContent=e.message}}
init();
})();
</script></body></html>`;
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const profileMatch = url.pathname.match(/^\/p\/([a-f0-9-]+)(\/.*)$/i);
    const profileId = profileMatch?.[1];
    const path = profileMatch ? profileMatch[2] : url.pathname;
    if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": "content-type,authorization" } });
    if (path === "/" || path === "/dashboard") return new Response(DASHBOARD, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (path === "/health") return response({ ok: true, service: "nuvio-addon-manager" });
    if (path.startsWith("/api/")) {
      if (!authorized(request, env) && !path.startsWith("/api/profiles")) return error("Unauthorized", 401);
      try {
        if (path === "/api/profiles" && request.method === "GET") {
          if (!authorized(request, env)) return error("Unauthorized",401);
          const rows = await env.DB.prepare("SELECT id,name,created_at,updated_at FROM config_profiles ORDER BY created_at DESC").all<{id:string;name:string;created_at?:string;updated_at?:string}>();
          return response((rows.results ?? []).map((profile) => ({ ...profile, installUrl: url.origin + "/p/" + profile.id + "/manifest.json" })));
        }
        if (path === "/api/profiles" && request.method === "POST") {
          const body = await request.json() as JsonObject;
          const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
          const windowKey = await hashToken(ip + ":" + Math.floor(Date.now()/3600000));
          const limit = await env.DB.prepare("INSERT INTO profile_create_limits(window_key,count) VALUES(?,1) ON CONFLICT(window_key) DO UPDATE SET count=count+1 RETURNING count").bind(windowKey).first<{count:number}>();
          if ((limit?.count ?? 0) > 5) return error("Profile creation limit reached. Try again in an hour.",429);
          const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0,80) : "My Nuvio configuration";
          const id = crypto.randomUUID(), editToken = crypto.randomUUID() + crypto.randomUUID();
          const config: ProfileConfig = { addons: [], filters: DEFAULT_FILTERS };
          await env.DB.prepare("INSERT INTO config_profiles(id,name,config_json,edit_token_hash) VALUES(?,?,?,?)").bind(id,name,JSON.stringify(config),await hashToken(editToken)).run();
          return response({ id, name, config, editToken, installUrl: url.origin + "/p/" + id + "/manifest.json" }, 201);
        }
        const profileApiMatch = path.match(/^\/api\/profiles\/([a-f0-9-]+)$/i);
        if (profileApiMatch && request.method === "GET") {
          const profile = await getProfile(env, profileApiMatch[1]);
          if (profile && !(await profileAuthorized(request, profile))) return error("Invalid profile edit token",401);
          return profile ? response({ id: profile.id, name: profile.name, config: profile.config, installUrl: url.origin + "/p/" + profile.id + "/manifest.json" }) : error("Profile not found",404);
        }
        if (profileApiMatch && request.method === "PUT") {
          const body = await request.json() as JsonObject;
          const existing = await getProfile(env, profileApiMatch[1]);
          if (!existing) return error("Profile not found",404);
          if (!(await profileAuthorized(request, existing))) return error("Invalid profile edit token",401);
          const config = body.config as ProfileConfig;
          if (!config || !Array.isArray(config.addons) || !config.filters || !Array.isArray(config.filters.blockedWords) || !Object.prototype.hasOwnProperty.call(QUALITY, config.filters.minimumQuality)) return error("Invalid profile configuration.");
          if (config.addons.length > 30) return error("A profile can contain at most 30 add-ons.");
          await Promise.all(config.addons.map(async (addon) => { if (typeof addon.name !== "string" || typeof addon.manifest_url !== "string" || ![0, 1].includes(addon.enabled)) throw new Error("Invalid add-on entry."); safeManifestUrl(addon.manifest_url); }));
          const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0,80) : existing.name;
          await env.DB.prepare("UPDATE config_profiles SET name=?,config_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(name,JSON.stringify(config),profileApiMatch[1]).run();
          return response({ id: existing.id, name, config, installUrl: url.origin + "/p/" + existing.id + "/manifest.json" });
        }
        if (profileApiMatch && request.method === "DELETE") {
          const existing = await getProfile(env, profileApiMatch[1]);
          if (!existing) return error("Profile not found",404);
          if (!(await profileAuthorized(request, existing))) return error("Invalid profile edit token",401);
          await env.DB.prepare("DELETE FROM config_profiles WHERE id=?").bind(profileApiMatch[1]).run();
          return response({ ok: true });
        }
        if (path === "/api/addons" && request.method === "GET") return response((await env.DB.prepare("SELECT id,name,manifest_url,enabled FROM addon_sources ORDER BY created_at DESC").all()).results);
        if (path === "/api/addons" && request.method === "POST") {
          const body = await request.json() as JsonObject;
          if (typeof body.name !== "string" || !body.name.trim() || typeof body.manifest_url !== "string") return error("Name and manifest_url are required.");
          const manifest = safeManifestUrl(body.manifest_url); await fetchJson(manifest.toString());
          const id = crypto.randomUUID();
          await env.DB.prepare("INSERT INTO addon_sources (id,name,manifest_url,enabled) VALUES (?,?,?,1)").bind(id, body.name.trim().slice(0,100), manifest.toString()).run();
          return response({ id, name: body.name.trim(), manifest_url: manifest.toString(), enabled: 1 }, 201);
        }
        const addonMatch = path.match(/^\/api\/addons\/([a-f0-9-]+)$/i);
        if (addonMatch && request.method === "DELETE") { await env.DB.prepare("DELETE FROM addon_sources WHERE id=?").bind(addonMatch[1]).run(); return response({ ok: true }); }
        if (addonMatch && request.method === "PATCH") {
          const body = await request.json() as JsonObject; if (typeof body.enabled !== "boolean") return error("enabled must be a boolean.");
          await env.DB.prepare("UPDATE addon_sources SET enabled=? WHERE id=?").bind(body.enabled ? 1 : 0, addonMatch[1]).run(); return response({ ok: true });
        }
        if (path === "/api/filters" && request.method === "GET") return response(await getFilters(env));
        if (path === "/api/filters" && request.method === "PUT") {
          const body = await request.json() as Filters;
          if (!Array.isArray(body.blockedWords) || !Array.isArray(body.preferredLanguages) || !Array.isArray(body.preferredSources) || typeof body.minimumQuality !== "string" || !Object.prototype.hasOwnProperty.call(QUALITY, body.minimumQuality) || !body.qualityWeights || typeof body.qualityWeights !== "object" || !body.catalogFilters || !Array.isArray(body.catalogFilters.blockedGenres) || !Array.isArray(body.catalogFilters.includeGenres) || !Array.isArray(body.catalogFilters.blockedWords)) return error("Invalid filter configuration.");
          await env.DB.prepare("INSERT INTO manager_settings(key,value,updated_at) VALUES('filters',?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(JSON.stringify(body)).run(); return response(body);
        }
      } catch (e) { return error(e instanceof Error ? e.message : "Request failed", 400); }
      return error("Not found", 404);
    }
    try {
      if (profileId && !(await getProfile(env, profileId))) return error("Configuration profile not found",404);
      if (path === "/manifest.json") {
        const sources = await getSources(env, profileId);
        const manifests = await Promise.all(sources.map((s) => sourceManifest(s).catch(() => null)));
        const types = new Set(["movie", "series"]); for (const manifest of manifests) for (const t of (manifest?.types ?? [])) types.add(t);
        const catalogs = ["movie", "series"].map((type) => {
          const extras = new Map<string, JsonObject>();
          for (const manifest of manifests) for (const catalog of (manifest?.catalogs ?? []).filter((c: JsonObject) => c.type === type)) {
            for (const extra of (Array.isArray(catalog.extra) ? catalog.extra : [])) {
              const name = typeof extra === "string" ? extra : extra?.name;
              if (typeof name === "string" && !extras.has(name)) extras.set(name, typeof extra === "string" ? { name } : extra);
            }
            for (const name of (Array.isArray(catalog.extraSupported) ? catalog.extraSupported : [])) if (typeof name === "string" && !extras.has(name)) extras.set(name, { name });
          }
          return { type, id: "nuvio_all_" + type, name: "All " + (type === "movie" ? "Movies" : "Series"), extra: [...extras.values()], pageSize: 100, showInHome: true };
        });
        return response({ id: "org.nuvio.addon-manager", version: "0.3.0", name: "Nuvio Add-on Manager", description: "Unified catalogs and streams from your configured add-ons.", resources: ["catalog", "meta", "stream", "subtitles"], types: [...types], catalogs, behaviorHints: { configurable: false, configurationRequired: false } });
      }
      const catalogMatch = path.match(/^\/catalog\/([^/]+)\/([^/]+?)(?:\/([^/]+))?\.json$/);
      if (catalogMatch) return response(await aggregateCatalog(decodeURIComponent(catalogMatch[1]), request, env, catalogMatch[3] ? decodeURIComponent(catalogMatch[3]) : "", profileId));
      const diagnosticMatch = path.match(/^\/diagnostics\/stream\/([^/]+)\/([^/]+)\.json$/);
      if (diagnosticMatch) {
        const type = decodeURIComponent(diagnosticMatch[1]), id = decodeURIComponent(diagnosticMatch[2]);
        const [sources, filters] = await Promise.all([getSources(env, profileId), getFilters(env, profileId)]);
        const checks = await Promise.all(sources.map(async (source) => {
          const endpoint = sourceRequestEndpoint(source, "stream/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + ".json", request);
          try {
            const data = await fetchJson(endpoint);
            const raw = Array.isArray(data.streams) ? data.streams : [];
            const playable = raw.filter(isPlayableStream);
            const accepted = playable.filter((s) => !isBlocked(s, filters));
            return { source: source.name, status: "ok", returned: raw.length, playable: playable.length, afterFilters: accepted.length, samples: playable.slice(0, 3).map((s) => ({ name: s.name || source.name, title: s.title || "", hasUrl: typeof s.url === "string", hasInfoHash: typeof s.infoHash === "string" })) };
          } catch (e) {
            return { source: source.name, status: "error", error: e instanceof Error ? e.message : "Request failed" };
          }
        }));
        return response({ type, id, sources: checks });
      }
      const streamMatch = path.match(/^\/stream\/([^/]+)\/([^/]+)\.json$/);
      if (streamMatch) {
        const type = decodeURIComponent(streamMatch[1]), id = decodeURIComponent(streamMatch[2]);
        const [sources, filters] = await Promise.all([getSources(env, profileId), getFilters(env, profileId)]);
        const results = await Promise.all(sources.map(async (source) => {
          try { const data = await fetchJson(sourceRequestEndpoint(source, "stream/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + ".json", request)); return (Array.isArray(data.streams) ? data.streams : []).filter(isPlayableStream).map((s: JsonObject) => ({ ...s, name: s.name || source.name, description: [s.description, "Source: " + source.name].filter(Boolean).join("\n") })); } catch { return []; }
        }));
        const streams = deduplicateStreams(results.flat().filter((s) => !isBlocked(s, filters))).map((s) => ({ ...s, _score: scoreStream(s, filters) })).sort((a, b) => b._score - a._score).map(({ _score, ...s }) => s);
        return response({ streams });
      }
      const metaMatch = path.match(/^\/meta\/([^/]+)\/([^/]+)\.json$/);
      if (metaMatch) {
        const type = decodeURIComponent(metaMatch[1]), id = decodeURIComponent(metaMatch[2]), sources = await getSources(env, profileId);
        const lookupIds = metadataLookupIds(type, id);
        const firstPass = await Promise.all(sources.map(async (source) => {
          for (const lookupId of lookupIds) {
            try {
              const data = await fetchJson(sourceEndpoint(source, "meta/" + encodeURIComponent(type) + "/" + encodeURIComponent(lookupId) + ".json"));
              if (isRecord(data.meta)) return data.meta;
            } catch { /* try the next compatible ID form */ }
          }
          return null;
        }));
        const foundMetas = firstPass.filter((item): item is JsonObject => item !== null);
        const aliases = metadataAliases(foundMetas, id).filter((alias) => !lookupIds.includes(alias));
        const fallbackPass = aliases.length ? await Promise.all(sources.map(async (source, index) => {
          if (firstPass[index]) return null;
          for (const alias of aliases) {
            try {
              const data = await fetchJson(sourceEndpoint(source, "meta/" + encodeURIComponent(type) + "/" + encodeURIComponent(alias) + ".json"));
              if (isRecord(data.meta)) return data.meta;
            } catch { /* try the next provider ID alias */ }
          }
          return null;
        })) : [];
        const meta = mergeMetadataList([...foundMetas, ...fallbackPass.filter((item): item is JsonObject => item !== null)]);
        return meta ? response({ meta }) : response({ meta: null }, 404);
      }
      const subtitleMatch = path.match(/^\/subtitles\/([^/]+)\/([^/]+?)(?:\/([^/]+))?\.json$/);
      if (subtitleMatch) {
        const type = decodeURIComponent(subtitleMatch[1]), id = decodeURIComponent(subtitleMatch[2]), extra = subtitleMatch[3] ? "/" + new URLSearchParams(decodeURIComponent(subtitleMatch[3])).toString().replace(/\+/g, "%20") : "";
        const sources = await getSources(env, profileId);
        const results = await Promise.all(sources.map(async (source) => {
          try { const data = await fetchJson(sourceEndpoint(source, "subtitles/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + extra + ".json")); return Array.isArray(data.subtitles) ? data.subtitles : []; } catch { return []; }
        }));
        return response({ subtitles: deduplicateSubtitles(results.flat()) });
      }
      return error("Not found", 404);
    } catch (e) { return error(e instanceof Error ? e.message : "Unexpected error", 502); }
  },
};
