#!/usr/bin/env node
/**
 * src/data/races/*.json から migrations/seed-races-all.sql を生成するスクリプト
 *
 *   node scripts/generate-seed-races.js           … 再生成して書き出す
 *   node scripts/generate-seed-races.js --check   … 書き出さず、JSON と一致しなければ終了コード1（CI用）
 */

const fs = require('fs');
const path = require('path');

const RACES_DIR = process.env.SEED_RACES_DIR || path.join(__dirname, '../src/data/races');
const OUTPUT_FILE = process.env.SEED_OUTPUT_FILE || path.join(__dirname, '../migrations/seed-races-all.sql');

// 既にseed-races.sqlに含まれている大会はスキップ
const ALREADY_SEEDED = new Set(['nagano-marathon-2026', 'challenge-fuji5lakes-2026']);

function esc(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (typeof val === 'number') return String(val);
  // 文字列: シングルクォートをエスケープ
  return `'${String(val).replace(/'/g, "''")}'`;
}

function escJson(arr) {
  if (!arr) return "'{}'";
  return esc(JSON.stringify(arr));
}

// 利用者の登録（user_races / user_race_results）が ID で参照する表と、同じ行とみなす列。
// 全削除して入れ直すと ID が変わり、利用者が選んだ種目が ON DELETE SET NULL で消える
const CATEGORY_KEY = ['distance_type', 'distance_km', 'name_ja'];
const ENTRY_PERIOD_KEY = ['label_ja'];

/** key の列が row と一致する条件（NULL 同士も一致とみなす） */
function matchKey(key, row) {
  return key.map((column) => `${column} IS ${esc(row[column])}`).join(' AND ');
}

/**
 * ID を保ったまま、table の raceId の行を rows に揃える SQL。
 * rows に無い行を消し、ある行は更新し、足りない行だけを追加する。
 */
function syncRowsSQL(table, raceId, key, rows) {
  const matches = rows.map((row) => matchKey(key, row));
  const duplicated = matches.find((m, i) => matches.indexOf(m) !== i);
  if (duplicated) throw new Error(`${raceId}: ${table} に区別できない行がある（${duplicated}）`);

  const keep = rows.length > 0 ? ` AND NOT (${matches.map((m) => `(${m})`).join(' OR ')})` : '';
  const lines = [`DELETE FROM ${table} WHERE race_id = ${esc(raceId)}${keep};`];
  rows.forEach((row, i) => {
    const where = `race_id = ${esc(raceId)} AND ${matches[i]}`;
    const columns = Object.keys(row);
    const updates = columns.filter((c) => !key.includes(c)).map((c) => `${c} = ${esc(row[c])}`);
    lines.push(`UPDATE ${table} SET ${updates.join(', ')} WHERE ${where};`);
    lines.push(`INSERT INTO ${table} (race_id, ${columns.join(', ')})
  SELECT ${[raceId, ...columns.map((c) => row[c])].map(esc).join(', ')} WHERE NOT EXISTS (SELECT 1 FROM ${table} WHERE ${where});`);
  });
  return lines;
}

function categoryRow(cat, idx) {
  return {
    distance_type: cat.distance_type,
    distance_km: cat.distance_km,
    time_limit_minutes: cat.time_limit_minutes || 0,
    start_time: cat.start_time || '',
    capacity: cat.capacity || 0,
    entry_fee: cat.entry_fee ?? null,
    entry_fee_u25: cat.entry_fee_u25 ?? null,
    name_ja: cat.name_ja ?? null,
    name_en: cat.name_en ?? null,
    description_ja: cat.description_ja ?? null,
    description_en: cat.description_en ?? null,
    eligibility_ja: cat.eligibility_ja ?? null,
    eligibility_en: cat.eligibility_en ?? null,
    course_gpx_file: cat.course_gpx_file ?? null,
    waves: JSON.stringify(cat.waves || []),
    sort_order: idx,
  };
}

function entryPeriodRow(ep, idx) {
  return {
    category_id: ep.category_id ?? null,
    label_ja: ep.label_ja || '一般エントリー',
    label_en: ep.label_en || 'General Entry',
    start_date: ep.start_date,
    end_date: ep.end_date,
    entry_fee: ep.entry_fee ?? null,
    sort_order: idx,
    closed_early: !!ep.closed_early,
  };
}

function generateRaceSQL(r) {
  const ci = r.course_info || {};
  const lines = [];

  // 子テーブルの既存データを先に削除する
  // race_categories と race_entry_periods は利用者の登録から参照されるため、ここでは消さず syncRowsSQL で揃える
  // race_course_highlights.category_id → race_categories.id は NO ACTION FK のため、
  // INSERT OR REPLACE INTO races のカスケード削除より前に手動削除が必要
  lines.push(`DELETE FROM race_course_highlights WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM aid_stations WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM checkpoints WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM access_points WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM nearby_spots WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM weather_history WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM participation_gifts WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM completion_gifts WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM race_entry_links WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM reception_sessions WHERE race_id = ${esc(r.id)};`);
  // race_travel_times は calc-travel-times.js が生成する migrations/seed-travel-times.sql で投入する。
  // JSON に travel_times がある場合だけ JSON を正として置き換え、空なら DB の値を保持する
  if (r.travel_times && r.travel_times.length > 0) {
    lines.push(`DELETE FROM race_travel_times WHERE race_id = ${esc(r.id)};`);
  }
  lines.push(`DELETE FROM race_results WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM race_gallery WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM race_voices WHERE race_id = ${esc(r.id)};`);
  lines.push(`DELETE FROM race_time_buckets WHERE race_id = ${esc(r.id)};`);

  // races テーブル: INSERT OR REPLACE ではなく ON CONFLICT DO UPDATE を使う。
  // INSERT OR REPLACE は内部的に DELETE+INSERT のため user_races の ON DELETE CASCADE が発火してユーザーデータが消える。
  lines.push(`INSERT INTO races (
  id, name_ja, name_en, date, prefecture, city_ja, city_en,
  description_ja, description_en, official_url,
  entry_fee, entry_fee_by_category, entry_capacity,
  entry_start_date, entry_end_date, entry_closed,
  reception_type, reception_note_ja, reception_note_en,
  tags, course_gpx_file,
  course_max_elevation_m, course_min_elevation_m, course_elevation_diff_m,
  course_surface, course_certification,
  course_highlights_ja, course_highlights_en,
  course_notes_ja, course_notes_en,
  motif, motif_color, motif_romaji,
  tagline_ja, tagline_en,
  hero_image_url, hero_caption_ja, hero_caption_en,
  venue_name_ja, venue_name_en, venue_address, start_lat, start_lng,
  created_at, updated_at
) VALUES (
  ${esc(r.id)},
  ${esc(r.name_ja)},
  ${esc(r.name_en)},
  ${esc(r.date)},
  ${esc(r.prefecture)},
  ${esc(r.city_ja)},
  ${esc(r.city_en)},
  ${esc(r.description_ja || '')},
  ${esc(r.description_en || '')},
  ${esc(r.official_url || '')},
  ${esc(r.entry_fee)},
  ${r.entry_fee_by_category ? '1' : '0'},
  ${esc(r.entry_capacity || 0)},
  ${esc(r.entry_start_date)},
  ${esc(r.entry_end_date)},
  ${r.entry_closed ? '1' : '0'},
  ${esc(r.reception_type || 'race_day')},
  ${esc(r.reception_note_ja || '')},
  ${esc(r.reception_note_en || '')},
  ${escJson(r.tags)},
  ${esc(r.course_gpx_file)},
  ${esc(ci.max_elevation_m || 0)},
  ${esc(ci.min_elevation_m || 0)},
  ${esc(ci.elevation_diff_m || 0)},
  ${esc(ci.surface || 'road')},
  ${escJson(ci.certification)},
  ${esc(ci.highlights_ja || '')},
  ${esc(ci.highlights_en || '')},
  ${esc(ci.notes_ja)},
  ${esc(ci.notes_en)},
  ${esc(r.motif)},
  ${esc(r.motif_color)},
  ${esc(r.motif_romaji)},
  ${esc(r.tagline_ja)},
  ${esc(r.tagline_en)},
  ${esc(r.hero_image_url)},
  ${esc(r.hero_caption_ja)},
  ${esc(r.hero_caption_en)},
  ${esc(r.venue_name_ja ?? null)},
  ${esc(r.venue_name_en ?? null)},
  ${esc(r.venue_address ?? null)},
  ${esc(r.start_lat ?? null)},
  ${esc(r.start_lng ?? null)},
  ${esc(r.created_at)},
  ${esc(r.updated_at)}
) ON CONFLICT(id) DO UPDATE SET
  name_ja = excluded.name_ja,
  name_en = excluded.name_en,
  date = excluded.date,
  prefecture = excluded.prefecture,
  city_ja = excluded.city_ja,
  city_en = excluded.city_en,
  description_ja = excluded.description_ja,
  description_en = excluded.description_en,
  official_url = excluded.official_url,
  entry_fee = excluded.entry_fee,
  entry_fee_by_category = excluded.entry_fee_by_category,
  entry_capacity = excluded.entry_capacity,
  entry_start_date = excluded.entry_start_date,
  entry_end_date = excluded.entry_end_date,
  entry_closed = excluded.entry_closed,
  reception_type = excluded.reception_type,
  reception_note_ja = excluded.reception_note_ja,
  reception_note_en = excluded.reception_note_en,
  tags = excluded.tags,
  course_gpx_file = excluded.course_gpx_file,
  course_max_elevation_m = excluded.course_max_elevation_m,
  course_min_elevation_m = excluded.course_min_elevation_m,
  course_elevation_diff_m = excluded.course_elevation_diff_m,
  course_surface = excluded.course_surface,
  course_certification = excluded.course_certification,
  course_highlights_ja = excluded.course_highlights_ja,
  course_highlights_en = excluded.course_highlights_en,
  course_notes_ja = excluded.course_notes_ja,
  course_notes_en = excluded.course_notes_en,
  motif = excluded.motif,
  motif_color = excluded.motif_color,
  motif_romaji = excluded.motif_romaji,
  tagline_ja = excluded.tagline_ja,
  tagline_en = excluded.tagline_en,
  hero_image_url = excluded.hero_image_url,
  hero_caption_ja = excluded.hero_caption_ja,
  hero_caption_en = excluded.hero_caption_en,
  venue_name_ja = excluded.venue_name_ja,
  venue_name_en = excluded.venue_name_en,
  venue_address = excluded.venue_address,
  start_lat = excluded.start_lat,
  start_lng = excluded.start_lng,
  updated_at = excluded.updated_at;`);

  // race_categories（+ カテゴリに付随する course_highlights）
  const categoryRows = (r.categories || []).map(categoryRow);
  lines.push(...syncRowsSQL('race_categories', r.id, CATEGORY_KEY, categoryRows));
  (r.categories || []).forEach((cat, idx) => {
    const categoryId = `(SELECT id FROM race_categories WHERE race_id = ${esc(r.id)} AND ${matchKey(CATEGORY_KEY, categoryRows[idx])})`;
    (cat.course_highlights || []).forEach((ch, cidx) => {
      lines.push(`INSERT OR REPLACE INTO race_course_highlights (race_id, category_id, km, name_ja, name_en, note_ja, note_en, sort_order) VALUES
  (${esc(r.id)}, ${categoryId}, ${esc(ch.km)}, ${esc(ch.name_ja)}, ${esc(ch.name_en ?? null)}, ${esc(ch.note_ja ?? null)}, ${esc(ch.note_en ?? null)}, ${cidx});`);
    });
  });

  // aid_stations
  if (r.aid_stations && r.aid_stations.length > 0) {
    r.aid_stations.forEach((a) => {
      lines.push(`INSERT OR REPLACE INTO aid_stations (race_id, distance_km, offerings_ja, offerings_en, is_featured) VALUES
  (${esc(r.id)}, ${esc(a.distance_km)}, ${esc(a.offerings_ja || '')}, ${esc(a.offerings_en || '')}, ${a.is_featured ? '1' : '0'});`);
    });
  }

  // checkpoints
  if (r.checkpoints && r.checkpoints.length > 0) {
    r.checkpoints.forEach((cp) => {
      lines.push(`INSERT OR REPLACE INTO checkpoints (race_id, distance_km, closing_time) VALUES
  (${esc(r.id)}, ${esc(cp.distance_km)}, ${esc(cp.closing_time)});`);
    });
  }

  // access_points
  if (r.access_points && r.access_points.length > 0) {
    r.access_points.forEach((ap, idx) => {
      lines.push(`INSERT OR REPLACE INTO access_points (race_id, station_name_ja, station_name_en, station_code, transport_to_venue_ja, transport_to_venue_en, latitude, longitude, walk_minutes, is_primary, sort_order) VALUES
  (${esc(r.id)}, ${esc(ap.station_name_ja)}, ${esc(ap.station_name_en || '')}, ${esc(ap.station_code || '')}, ${esc(ap.transport_to_venue_ja || '')}, ${esc(ap.transport_to_venue_en || '')}, ${esc(ap.latitude ?? 0)}, ${esc(ap.longitude ?? 0)}, ${esc(ap.walk_minutes ?? null)}, ${ap.is_primary ? '1' : '0'}, ${idx});`);
    });
  }

  // nearby_spots
  if (r.nearby_spots && r.nearby_spots.length > 0) {
    r.nearby_spots.forEach((ns) => {
      lines.push(`INSERT OR REPLACE INTO nearby_spots (race_id, type, name_ja, name_en, description_ja, description_en, distance_from_venue, url, latitude, longitude) VALUES
  (${esc(r.id)}, ${esc(ns.type)}, ${esc(ns.name_ja)}, ${esc(ns.name_en || '')}, ${esc(ns.description_ja || '')}, ${esc(ns.description_en || '')}, ${esc(ns.distance_from_venue || '')}, ${esc(ns.url)}, ${esc(ns.latitude || 0)}, ${esc(ns.longitude || 0)});`);
    });
  }

  // weather_history
  if (r.weather_history && r.weather_history.length > 0) {
    r.weather_history.forEach((wh) => {
      lines.push(`INSERT OR REPLACE INTO weather_history (race_id, year, avg_temp, max_temp, min_temp, humidity_pct, precipitation_mm, wind_speed_ms) VALUES
  (${esc(r.id)}, ${esc(wh.year)}, ${esc(wh.avg_temp || 0)}, ${esc(wh.max_temp || 0)}, ${esc(wh.min_temp || 0)}, ${esc(wh.humidity_pct || 0)}, ${esc(wh.precipitation_mm || 0)}, ${esc(wh.wind_speed_ms || 0)});`);
    });
  }

  // participation_gifts
  if (r.participation_gifts && r.participation_gifts.length > 0) {
    r.participation_gifts.forEach((pg, idx) => {
      lines.push(`INSERT OR REPLACE INTO participation_gifts (race_id, gift_categories, description_ja, description_en, image, sort_order) VALUES
  (${esc(r.id)}, ${escJson(pg.gift_categories)}, ${esc(pg.description_ja || '')}, ${esc(pg.description_en || '')}, ${esc(pg.image)}, ${idx});`);
    });
  }

  // completion_gifts
  if (r.completion_gifts && r.completion_gifts.length > 0) {
    r.completion_gifts.forEach((cg, idx) => {
      lines.push(`INSERT OR REPLACE INTO completion_gifts (race_id, gift_categories, description_ja, description_en, image, sort_order) VALUES
  (${esc(r.id)}, ${escJson(cg.gift_categories)}, ${esc(cg.description_ja || '')}, ${esc(cg.description_en || '')}, ${esc(cg.image ?? null)}, ${idx});`);
    });
  }

  // race_entry_links
  if (r.entry_links && r.entry_links.length > 0) {
    r.entry_links.forEach((el, idx) => {
      lines.push(`INSERT OR REPLACE INTO race_entry_links (race_id, site_name, url, sort_order) VALUES
  (${esc(r.id)}, ${esc(el.site_name)}, ${esc(el.url)}, ${idx});`);
    });
  }

  // race_entry_periods
  lines.push(...syncRowsSQL('race_entry_periods', r.id, ENTRY_PERIOD_KEY, (r.entry_periods || []).map(entryPeriodRow)));

  // race_gallery
  if (r.gallery && r.gallery.length > 0) {
    r.gallery.forEach((g, idx) => {
      lines.push(`INSERT OR REPLACE INTO race_gallery (race_id, src, caption_ja, caption_en, sort_order) VALUES
  (${esc(r.id)}, ${esc(g.src)}, ${esc(g.caption_ja ?? null)}, ${esc(g.caption_en ?? null)}, ${idx});`);
    });
  }

  // race_voices
  if (r.voices && r.voices.length > 0) {
    r.voices.forEach((v, idx) => {
      lines.push(`INSERT OR REPLACE INTO race_voices (race_id, quote_ja, author, sort_order) VALUES
  (${esc(r.id)}, ${esc(v.quote_ja)}, ${esc(v.author ?? null)}, ${idx});`);
    });
  }

  // race_time_buckets
  if (r.time_buckets && r.time_buckets.length > 0) {
    r.time_buckets.forEach((tb, idx) => {
      lines.push(`INSERT OR REPLACE INTO race_time_buckets (race_id, bucket, pct, sort_order) VALUES
  (${esc(r.id)}, ${esc(tb.bucket)}, ${esc(tb.pct)}, ${idx});`);
    });
  }

  // race_course_highlights（レースレベル: category_id = NULL → メインカテゴリに振り分け）
  if (r.course_highlights && r.course_highlights.length > 0) {
    r.course_highlights.forEach((ch, idx) => {
      lines.push(`INSERT OR REPLACE INTO race_course_highlights (race_id, category_id, km, name_ja, name_en, note_ja, note_en, sort_order) VALUES
  (${esc(r.id)}, NULL, ${esc(ch.km)}, ${esc(ch.name_ja)}, ${esc(ch.name_en ?? null)}, ${esc(ch.note_ja ?? null)}, ${esc(ch.note_en ?? null)}, ${idx});`);
    });
  }

  // travel_times
  if (r.travel_times && r.travel_times.length > 0) {
    r.travel_times.forEach((tt) => {
      lines.push(`INSERT OR REPLACE INTO race_travel_times (race_id, hub_id, duration_minutes, departure_time, calculated_at) VALUES
  (${esc(r.id)}, ${esc(tt.hub_id)}, ${esc(tt.duration_minutes)}, ${esc(tt.departure_time ?? null)}, ${esc(tt.calculated_at)});`);
    });
  }

  // reception_sessions
  if (r.reception_sessions && r.reception_sessions.length > 0) {
    r.reception_sessions.forEach((s, idx) => {
      lines.push(`INSERT OR REPLACE INTO reception_sessions (race_id, date, open_time, close_time, location_ja, location_en, note_ja, note_en, sort_order) VALUES
  (${esc(r.id)}, ${esc(s.date)}, ${esc(s.open_time ?? null)}, ${esc(s.close_time ?? null)}, ${esc(s.location_ja || '')}, ${esc(s.location_en || '')}, ${esc(s.note_ja || '')}, ${esc(s.note_en || '')}, ${idx});`);
    });
  }

  // race_results
  if (r.result) {
    const res = r.result;
    lines.push(`INSERT OR REPLACE INTO race_results (race_id, participants_count, finishers_count, finisher_rate_pct, weather_condition_ja, weather_condition_en, temperature_c, max_temp_c, min_temp_c, wind_speed_ms, humidity_pct, notes_ja, notes_en, avg_time) VALUES
  (${esc(r.id)}, ${esc(res.participants_count ?? null)}, ${esc(res.finishers_count ?? null)}, ${esc(res.finisher_rate_pct ?? null)}, ${esc(res.weather_condition_ja || '')}, ${esc(res.weather_condition_en || '')}, ${esc(res.temperature_c ?? null)}, ${esc(res.max_temp_c ?? null)}, ${esc(res.min_temp_c ?? null)}, ${esc(res.wind_speed_ms ?? null)}, ${esc(res.humidity_pct ?? null)}, ${esc(res.notes_ja ?? null)}, ${esc(res.notes_en ?? null)}, ${esc(res.avg_time ?? null)});`);
  }

  return lines.join('\n');
}

/** 全大会のシードSQLを組み立てる */
function buildSeedSql(races, now = new Date()) {
  const targets = races.filter((r) => !ALREADY_SEEDED.has(r.id));
  const skipped = races.filter((r) => ALREADY_SEEDED.has(r.id)).map((r) => r.id);

  let sql = `-- 自動生成: generate-seed-races.js
-- 生成日時: ${now.toISOString()}
-- 対象ファイル数: ${targets.length} 件（既存 ${ALREADY_SEEDED.size} 件はskip）

`;
  for (const race of targets) {
    sql += `-- ==================\n-- ${race.name_ja} (${race.id})\n-- ==================\n`;
    sql += generateRaceSQL(race);
    sql += '\n\n';
  }
  return { sql, processed: targets.map((r) => r.id), skipped };
}

/** 大会IDごとの SQL に分ける */
function splitByRace(sql) {
  const parts = sql.split(/^-- =+\n-- .*\(([^()\n]+)\)\n-- =+\n/m);
  const sections = new Map();
  for (let i = 1; i < parts.length; i += 2) sections.set(parts[i], parts[i + 1]);
  return sections;
}

/**
 * JSON から組み立てた SQL と、コミットされている SQL を比べる。
 * 生成日時は毎回変わるため無視する。raceIds は内容が食い違う大会。
 */
function compareSeed(expected, actual) {
  const normalize = (sql) => sql.replace(/\r\n/g, '\n').replace(/^-- 生成日時: .*$/m, '');
  const [a, b] = [normalize(expected), normalize(actual)];
  if (a === b) return { ok: true, raceIds: [] };

  const [sa, sb] = [splitByRace(a), splitByRace(b)];
  const ids = new Set([...sa.keys(), ...sb.keys()]);
  return { ok: false, raceIds: [...ids].filter((id) => sa.get(id) !== sb.get(id)) };
}

function loadRaces() {
  return fs.readdirSync(RACES_DIR)
    .filter((f) => f.endsWith('.json') && f !== 'index.json')
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(RACES_DIR, f), 'utf-8')));
}

function check() {
  const { ok, raceIds } = compareSeed(buildSeedSql(loadRaces()).sql, fs.readFileSync(OUTPUT_FILE, 'utf-8'));
  if (ok) {
    console.log('✅ シードSQLは race JSON と一致');
    return;
  }
  console.error('❌ migrations/seed-races-all.sql が race JSON と一致しない');
  for (const id of raceIds) console.error(`  - ${id}`);
  console.error('\n次を実行し、生成された SQL もコミットすること:\n  node scripts/generate-seed-races.js');
  process.exitCode = 1;
}

function generate() {
  const { sql, processed, skipped } = buildSeedSql(loadRaces());
  fs.writeFileSync(OUTPUT_FILE, sql, 'utf-8');

  console.log(`✅ 生成完了: ${OUTPUT_FILE}`);
  console.log(`  処理: ${processed.length} 件`);
  console.log(`  スキップ: ${skipped.join(', ')}`);
  console.log(`\n処理した大会:`);
  processed.forEach((id) => console.log(`  - ${id}`));
}

if (require.main === module) {
  if (process.argv.includes('--check')) check();
  else generate();
}

module.exports = { generateRaceSQL, buildSeedSql, compareSeed };
