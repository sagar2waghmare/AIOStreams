CREATE TABLE IF NOT EXISTS addon_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  manifest_url TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS manager_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO manager_settings (key, value)
VALUES ('filters', '{"blockedWords":[],"minimumQuality":"SD","preferredLanguages":[],"preferredSources":[],"qualityWeights":{"4K":40,"2160p":40,"1080p":30,"720p":20,"480p":10},"cachedBonus":15,"catalogFilters":{"blockedGenres":[],"includeGenres":[],"blockedWords":[],"minYear":null,"maxYear":null}}');
 
-- Each installation profile has an isolated set of sources and filters.
CREATE TABLE IF NOT EXISTS config_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  config_json TEXT NOT NULL,
  edit_token_hash TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profile_create_limits (
  window_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0
);
