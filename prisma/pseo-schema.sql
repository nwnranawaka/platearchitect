-- pSEO master entities & drip queue (directive §6) — D1/SQLite dialect.
CREATE TABLE IF NOT EXISTS pseo_pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hook_number INTEGER,
    category_id INTEGER,
    category_name TEXT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    meta_title TEXT,
    meta_description TEXT,
    primary_keyword TEXT,
    secondary_keywords_json TEXT DEFAULT '[]',
    sinhala_hook TEXT,
    english_hook TEXT,
    pain_trigger TEXT,
    target_persona TEXT,
    clinical_verdict TEXT,
    recommended_dish TEXT,
    base_calories INTEGER DEFAULT 0,
    base_protein REAL DEFAULT 0,
    base_carbs REAL DEFAULT 0,
    base_fat REAL DEFAULT 0,
    base_glycemic_index INTEGER DEFAULT 0,
    portion_slider_data_json TEXT DEFAULT '{}',
    faqs_json TEXT DEFAULT '[]',
    internal_links_json TEXT DEFAULT '[]',
    status TEXT DEFAULT 'published',
    is_active INTEGER DEFAULT 1,
    canonical_url TEXT,
    views_count INTEGER DEFAULT 0,
    created_at TEXT,
    updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_pseo_pages_status ON pseo_pages(status, is_active);

CREATE TABLE IF NOT EXISTS pseo_master_foods (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    fiber REAL DEFAULT 3.0,
    glycemic_index INTEGER NOT NULL,
    clinical_tags_json TEXT NOT NULL DEFAULT '[]',
    thermal_nature TEXT DEFAULT 'neutral',
    heritage_region TEXT DEFAULT 'southern',
    key_ingredients_json TEXT NOT NULL DEFAULT '[]',
    clinical_summary TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pseo_master_conditions (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    primary_concern TEXT NOT NULL,
    recommended_nutrients_json TEXT NOT NULL DEFAULT '[]',
    forbidden_nutrients_json TEXT NOT NULL DEFAULT '[]',
    clinical_mechanism TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pseo_master_professions (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    activity_level TEXT NOT NULL,
    primary_health_risk TEXT NOT NULL,
    meal_timing_strategy TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pseo_master_cities (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country_code TEXT NOT NULL,
    country_name TEXT NOT NULL,
    local_supermarkets_json TEXT NOT NULL DEFAULT '[]',
    currency_code TEXT NOT NULL DEFAULT 'USD',
    currency_symbol TEXT NOT NULL DEFAULT '$'
);

CREATE TABLE IF NOT EXISTS pseo_master_attributes (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pseo_drip_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT UNIQUE NOT NULL,
    silo TEXT NOT NULL,
    priority REAL DEFAULT 0.8,
    status TEXT DEFAULT 'queued',
    pushed_to_google INTEGER DEFAULT 0,
    pushed_to_bing INTEGER DEFAULT 0,
    pushed_at TEXT,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_drip_status ON pseo_drip_queue(status);

CREATE TABLE IF NOT EXISTS pseo_gsc_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    endpoint TEXT NOT NULL,
    url_count INTEGER NOT NULL,
    http_status INTEGER,
    response_body TEXT,
    ran_at TEXT NOT NULL
);
