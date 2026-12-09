type Source = { id: string; name: string; manifest_url: string; enabled: number };
type Filters = { blockedWords: string[]; minimumQuality: string; preferredLanguages: string[]; preferredSources: string[]; qualityWeights: Record<string, number>; cachedBonus: number; catalogFilters: { blockedGenres: string[]; includeGenres: string[]; blockedWords: string[]; minYear: number | null; maxYear: number | null } };
interface Statement { bind(...values: unknown[]): Statement; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
interface Database { prepare(sql: string): Statement }
interface Env { DB: Database; ADMIN_TOKEN: string }
type JsonObject = Record<string, any>;
type ProfileConfig = { addons: Source[]; filters: Filters };
type ConfigProfile = { id: string; name: string; config: ProfileConfig; created_at?: string; updated_at?: string };
const DEFAULT_FILTERS: Filters = { blockedWords: [], minimumQuality: "SD", preferredLanguages: [], preferredSources: [], qualityWeights: { "4K": 40, "2160p": 40, "1080p": 30, "720p": 20, "480p": 10 }, cachedBonus: 15, catalogFilters: { blockedGenres: [], includeGenres: [], blockedWords: [], minYear: null, maxYear: null } };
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
    const res = await fetch(current, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000), redirect: "manual" });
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
async function getProfile(env: Env, id: string): Promise<ConfigProfile | null> {
  const row = await env.DB.prepare("SELECT id,name,config_json,created_at,updated_at FROM config_profiles WHERE id=?").bind(id).first<{ id: string; name: string; config_json: string; created_at?: string; updated_at?: string }>();
  if (!row) return null;
  try { return { id: row.id, name: row.name, config: JSON.parse(row.config_json), created_at: row.created_at, updated_at: row.updated_at }; } catch { return null; }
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
function sourceEndpoint(source: Source, path: string): string { const target = new URL(path.replace(/^\/+/, ""), addonBase(source.manifest_url)); const original = new URL(source.manifest_url); original.searchParams.forEach((value, key) => target.searchParams.set(key, value)); return target.toString(); }
function queryString(req: Request): string { return new URL(req.url).searchParams.toString(); }
function scoreStream(stream: JsonObject, filters: Filters): number {
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  const matchedQuality = text.match(/\b(2160p|4k|1080p|720p|480p)\b/i)?.[1] ?? "SD";
  const quality = matchedQuality.toLowerCase() === "4k" ? "4K" : matchedQuality.toLowerCase();
  let score = filters.qualityWeights?.[quality] ?? 0;
  if (/cached|⚡|real.?debrid|torbox/i.test(text)) score += filters.cachedBonus ?? 0;
  if (filters.preferredLanguages?.some((v) => text.includes(v.toLowerCase()))) score += 20;
  if (filters.preferredSources?.some((v) => text.includes(v.toLowerCase()))) score += 15;
  return score;
}
function isBlocked(stream: JsonObject, filters: Filters): boolean {
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  if ((filters.blockedWords ?? []).some((word) => word && text.includes(word.toLowerCase()))) return true;
  const matchedQuality = text.match(/\b(2160p|4k|1080p|720p|480p)\b/i)?.[1] ?? "SD";
  const quality = matchedQuality.toLowerCase() === "4k" ? "4K" : matchedQuality.toLowerCase();
  return (QUALITY[quality] ?? 0) < (QUALITY[filters.minimumQuality] ?? 0);
}
function uniqueMetas(items: JsonObject[]): JsonObject[] {
  const seen = new Set<string>();
  return items.filter((item) => { const key = String(item.imdb_id || item.imdbId || item.id || (String(item.name || item.title || "").toLowerCase() + "|" + (item.releaseInfo || ""))); if (seen.has(key)) return false; seen.add(key); return true; });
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
const DASHBOARD = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nuvio Add-on Manager</title><style>
:root{color-scheme:dark;font:15px system-ui;background:#10131a;color:#eef2ff}body{max-width:850px;margin:36px auto;padding:0 18px}h1{font-size:26px}section{background:#1a2030;padding:18px;border-radius:14px;margin:16px 0}input,textarea,select,button{font:inherit;padding:10px;border-radius:8px;border:1px solid #414b62;background:#111827;color:#fff;box-sizing:border-box;width:100%;margin:6px 0}button{background:#4968d8;border:0;cursor:pointer}small,.muted{color:#aab4ca}.item{display:flex;gap:12px;align-items:center}.item span{flex:1;overflow-wrap:anywhere}.item button{width:auto;background:#823c4b}</style></head><body>
<h1>Nuvio Add-on Manager</h1><p class="muted">Manage source add-ons and stream preferences. Your admin token stays in this browser.</p>
<section><h2>Admin token</h2><input id="token" type="password" placeholder="Paste ADMIN_TOKEN"><button onclick="saveToken()">Connect dashboard</button><p id="status" class="muted"></p></section>
<section><h2>Add an add-on</h2><input id="name" placeholder="Add-on name"><input id="url" placeholder="https://example.com/manifest.json"><button onclick="addAddon()">Add source</button><div id="addons"></div></section>
<section><h2>Stream filters</h2><label>Blocked words (comma-separated)</label><input id="blockedWords" placeholder="cam, low bitrate"><label>Minimum quality</label><select id="minimumQuality"><option>SD</option><option>480p</option><option>720p</option><option>1080p</option><option>2160p</option><option>4K</option></select><label>Preferred languages (comma-separated)</label><input id="preferredLanguages" placeholder="Hindi, English"><label>Preferred sources (comma-separated)</label><input id="preferredSources" placeholder="Trusted source names"><label>Cached stream bonus</label><input id="cachedBonus" type="number" min="0" max="100" value="15"><h2>Catalog filters</h2><label>Blocked genres</label><input id="blockedGenres" placeholder="Horror, Romance"><label>Only include these genres (optional)</label><input id="includeGenres" placeholder="Action, Comedy"><label>Blocked title words</label><input id="catalogBlockedWords" placeholder="example word"><label>Minimum release year</label><input id="minYear" type="number" min="1900" max="2100"><label>Maximum release year</label><input id="maxYear" type="number" min="1900" max="2100"><h2>Advanced quality weights (JSON)</h2><textarea id="qualityWeights" rows="5" spellcheck="false"></textarea><button onclick="saveFilters()">Save filters</button></section>
<script>
const $=id=>document.getElementById(id);const token=()=>localStorage.getItem('nuvio-admin-token')||'';
function saveToken(){localStorage.setItem('nuvio-admin-token',$('token').value);load()}
async function api(path,opts={}){const r=await fetch(path,{...opts,headers:{'content-type':'application/json','authorization':'Bearer '+token(),...(opts.headers||{})}});const d=await r.json();if(!r.ok)throw Error(d.error||r.statusText);return d}
async function load(){try{$('token').value=token();const [a,f]=await Promise.all([api('/api/addons'),api('/api/filters')]);$('addons').innerHTML=a.map(x=>'<div class="item"><span>'+escapeHtml(x.name)+'<br><small>'+escapeHtml(x.manifest_url)+'</small></span><button data-toggle="'+escapeHtml(x.id)+'" data-enabled="'+(x.enabled?'true':'false')+'">'+(x.enabled?'Disable':'Enable')+'</button><button data-remove="'+escapeHtml(x.id)+'">Remove</button></div>').join('')||'<p class="muted">No add-ons configured.</p>';document.querySelectorAll('[data-toggle]').forEach(b=>b.addEventListener('click',()=>toggleAddon(b.dataset.toggle,b.dataset.enabled!=='true')));document.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',()=>removeAddon(b.dataset.remove)));$('blockedWords').value=(f.blockedWords||[]).join(', ');$('minimumQuality').value=f.minimumQuality||'SD';$('preferredLanguages').value=(f.preferredLanguages||[]).join(', ');$('preferredSources').value=(f.preferredSources||[]).join(', ');$('cachedBonus').value=String(f.cachedBonus??15);$('blockedGenres').value=(f.catalogFilters?.blockedGenres||[]).join(', ');$('includeGenres').value=(f.catalogFilters?.includeGenres||[]).join(', ');$('catalogBlockedWords').value=(f.catalogFilters?.blockedWords||[]).join(', ');$('minYear').value=f.catalogFilters?.minYear??'';$('maxYear').value=f.catalogFilters?.maxYear??'';$('qualityWeights').value=JSON.stringify(f.qualityWeights||{},null,2);$('status').textContent='Connected.'}catch(e){$('status').textContent=e.message}}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function addAddon(){try{await api('/api/addons',{method:'POST',body:JSON.stringify({name:$('name').value,manifest_url:$('url').value})});$('name').value='';$('url').value='';load()}catch(e){alert(e.message)}}
async function toggleAddon(id,enabled){try{await api('/api/addons/'+id,{method:'PATCH',body:JSON.stringify({enabled})});load()}catch(e){alert(e.message)}}
async function removeAddon(id){try{await api('/api/addons/'+id,{method:'DELETE'});load()}catch(e){alert(e.message)}}
async function saveFilters(){try{const csv=id=>$(id).value.split(',').map(v=>v.trim()).filter(Boolean);const year=id=>$(id).value.trim()===''?null:Number($(id).value);const body={blockedWords:csv('blockedWords'),minimumQuality:$('minimumQuality').value,preferredLanguages:csv('preferredLanguages'),preferredSources:csv('preferredSources'),cachedBonus:Number($('cachedBonus').value||0),qualityWeights:JSON.parse($('qualityWeights').value),catalogFilters:{blockedGenres:csv('blockedGenres'),includeGenres:csv('includeGenres'),blockedWords:csv('catalogBlockedWords'),minYear:year('minYear'),maxYear:year('maxYear')}};await api('/api/filters',{method:'PUT',body:JSON.stringify(body)});alert('Filters saved')}catch(e){alert(e.message)}}
</script></body></html>`;
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const profileMatch = url.pathname.match(/^\/p\/([a-f0-9-]+)(\/.*)$/i);
    const profileId = profileMatch?.[1];
    const path = profileMatch ? profileMatch[2] : url.pathname;
    if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": "content-type,authorization" } });
    if (path === "/" || path === "/dashboard") return new Response(DASHBOARD, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (path === "/health") {
      const sources = await getSources(env);
      const checks = await Promise.all(sources.map(async (source) => {
        try { const manifest = await sourceManifest(source); return { ok: true, catalogs: Array.isArray(manifest.catalogs) ? manifest.catalogs.length : 0 }; }
        catch (error) { return { ok: false, catalogs: 0, error: error instanceof Error ? error.message : "Upstream request failed" }; }
      }));
      return response({ ok: true, service: "nuvio-addon-manager", configuredSources: sources.length, reachableSources: checks.filter((check) => check.ok).length, failures: checks.filter((check) => !check.ok).map((check) => check.error) });
    }
    if (path.startsWith("/api/")) {
      if (!authorized(request, env)) return error("Unauthorized", 401);
      try {
        if (path === "/api/profiles" && request.method === "GET") {
          const rows = await env.DB.prepare("SELECT id,name,created_at,updated_at FROM config_profiles ORDER BY created_at DESC").all<{id:string;name:string;created_at?:string;updated_at?:string}>();
          return response((rows.results ?? []).map((profile) => ({ ...profile, installUrl: url.origin + "/p/" + profile.id + "/manifest.json" })));
        }
        if (path === "/api/profiles" && request.method === "POST") {
          const body = await request.json() as JsonObject;
          const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0,80) : "My Nuvio configuration";
          const [addons, filters] = await Promise.all([
            env.DB.prepare("SELECT id,name,manifest_url,enabled FROM addon_sources ORDER BY name").all<Source>(),
            getFilters(env)
          ]);
          const id = crypto.randomUUID();
          const config: ProfileConfig = { addons: addons.results ?? [], filters };
          await env.DB.prepare("INSERT INTO config_profiles(id,name,config_json) VALUES(?,?,?)").bind(id,name,JSON.stringify(config)).run();
          return response({ id, name, config, installUrl: url.origin + "/p/" + id + "/manifest.json" }, 201);
        }
        const profileApiMatch = path.match(/^\/api\/profiles\/([a-f0-9-]+)$/i);
        if (profileApiMatch && request.method === "GET") {
          const profile = await getProfile(env, profileApiMatch[1]);
          return profile ? response({ ...profile, installUrl: url.origin + "/p/" + profile.id + "/manifest.json" }) : error("Profile not found",404);
        }
        if (profileApiMatch && request.method === "PUT") {
          const body = await request.json() as JsonObject;
          const existing = await getProfile(env, profileApiMatch[1]);
          if (!existing) return error("Profile not found",404);
          const config = body.config as ProfileConfig;
          if (!config || !Array.isArray(config.addons) || !config.filters || !Array.isArray(config.filters.blockedWords) || !Object.prototype.hasOwnProperty.call(QUALITY, config.filters.minimumQuality)) return error("Invalid profile configuration.");
          for (const addon of config.addons) { if (typeof addon.name !== "string" || typeof addon.manifest_url !== "string" || typeof addon.enabled !== "number") return error("Invalid add-on entry."); safeManifestUrl(addon.manifest_url); }
          const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0,80) : existing.name;
          await env.DB.prepare("UPDATE config_profiles SET name=?,config_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(name,JSON.stringify(config),profileApiMatch[1]).run();
          return response({ id: existing.id, name, config, installUrl: url.origin + "/p/" + existing.id + "/manifest.json" });
        }
        if (profileApiMatch && request.method === "DELETE") {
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
        return response({ id: "org.nuvio.addon-manager", version: "0.2.0", name: "Nuvio Add-on Manager", description: "Unified catalogs and streams from your configured add-ons.", resources: ["catalog", "meta", "stream", "subtitles"], types: [...types], catalogs, behaviorHints: { configurable: false, configurationRequired: false } });
      }
      const catalogMatch = path.match(/^\/catalog\/([^/]+)\/([^/]+?)(?:\/([^/]+))?\.json$/);
      if (catalogMatch) return response(await aggregateCatalog(decodeURIComponent(catalogMatch[1]), request, env, catalogMatch[3] ? decodeURIComponent(catalogMatch[3]) : "", profileId));
      const streamMatch = path.match(/^\/stream\/([^/]+)\/([^/]+)\.json$/);
      if (streamMatch) {
        const type = decodeURIComponent(streamMatch[1]), id = decodeURIComponent(streamMatch[2]);
        const [sources, filters] = await Promise.all([getSources(env, profileId), getFilters(env, profileId)]);
        const results = await Promise.all(sources.map(async (source) => {
          try { const data = await fetchJson(sourceEndpoint(source, "stream/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + ".json")); return (Array.isArray(data.streams) ? data.streams : []).map((s: JsonObject) => ({ ...s, name: s.name || source.name, description: [s.description, "Source: " + source.name].filter(Boolean).join("\n") })); } catch { return []; }
        }));
        const streams = results.flat().filter((s) => !isBlocked(s, filters)).map((s) => ({ ...s, _score: scoreStream(s, filters) })).sort((a, b) => b._score - a._score).map(({ _score, ...s }) => s);
        return response({ streams });
      }
      const metaMatch = path.match(/^\/meta\/([^/]+)\/([^/]+)\.json$/);
      if (metaMatch) {
        const type = decodeURIComponent(metaMatch[1]), id = decodeURIComponent(metaMatch[2]), sources = await getSources(env, profileId);
        for (const source of sources) { try { const data = await fetchJson(sourceEndpoint(source, "meta/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + ".json")); if (data.meta) return response(data); } catch { /* try next source */ } }
        return response({ meta: null }, 404);
      }
      const subtitleMatch = path.match(/^\/subtitles\/([^/]+)\/([^/]+?)(?:\/([^/]+))?\.json$/);
      if (subtitleMatch) {
        const type = decodeURIComponent(subtitleMatch[1]), id = decodeURIComponent(subtitleMatch[2]), extra = subtitleMatch[3] ? "/" + new URLSearchParams(decodeURIComponent(subtitleMatch[3])).toString().replace(/\+/g, "%20") : "";
        const sources = await getSources(env, profileId);
        const results = await Promise.all(sources.map(async (source) => {
          try { const data = await fetchJson(sourceEndpoint(source, "subtitles/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + extra + ".json")); return Array.isArray(data.subtitles) ? data.subtitles : []; } catch { return []; }
        }));
        return response({ subtitles: results.flat() });
      }
      return error("Not found", 404);
    } catch (e) { return error(e instanceof Error ? e.message : "Unexpected error", 502); }
  },
};
