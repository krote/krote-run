'use strict';

/**
 * scripts/geocode-venues.js
 * venue_address から国土地理院ジオコーディングAPIで座標を取得し
 * start_lat / start_lng を更新する（冪等設計）
 *
 * Usage:
 *   node scripts/geocode-venues.js              # 座標が null のレースを全件処理
 *   node scripts/geocode-venues.js --dry-run    # ファイルを更新しない
 */

const fs = require('fs');
const path = require('path');

const RACES_DIR = path.join(__dirname, '../src/data/races');

// 国土地理院 ジオコーディングAPI（無料・APIキー不要）
const GSI_ENDPOINT = 'https://msearch.gsi.go.jp/address-search/AddressSearch';

// 日本の bounding box
const JAPAN_LAT_MIN = 20;
const JAPAN_LAT_MAX = 46;
const JAPAN_LNG_MIN = 122;
const JAPAN_LNG_MAX = 154;

// ── 純粋関数（テスト対象） ────────────────────────────────────────────

/**
 * 座標が日本国内の bounding box 内かどうかチェック
 * @param {number} lat
 * @param {number} lng
 * @returns {boolean}
 */
function isInJapan(lat, lng) {
  return lat >= JAPAN_LAT_MIN && lat <= JAPAN_LAT_MAX &&
         lng >= JAPAN_LNG_MIN && lng <= JAPAN_LNG_MAX;
}

/**
 * 国土地理院 API のレスポンス配列から座標を取り出す
 * APIは GeoJSON 形式の配列を返す: coordinates は [lng, lat] 順
 * @param {Array|null} apiResponse
 * @returns {{ lat: number, lng: number } | null}
 */
function extractCoords(apiResponse) {
  if (!apiResponse || apiResponse.length === 0) return null;
  const [lng, lat] = apiResponse[0].geometry.coordinates;
  return { lat, lng };
}

/**
 * ジオコーディング用に住所を正規化する。
 * 国土地理院APIは先頭に郵便番号があると結果を返さないため除去する（2026-11-28 確認）。
 * 「（受付場所）」のような末尾の括弧書きも除去する。
 * @param {string} address
 * @returns {string}
 */
function normalizeAddress(address) {
  return address
    // 全角数字・全角ハイフン類・全角スペースを半角に
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[－−‐ー―]/g, (c, i, s) => (/\d/.test(s[i - 1] ?? '') && /[\d０-９]/.test(s[i + 1] ?? '') ? '-' : c))
    .replace(/　/g, ' ')
    .trim()
    // 先頭の郵便番号（〒あり・なし、ハイフンあり・なし）
    .replace(/^〒?\s*\d{3}-?\d{4}\s*/, '')
    // 末尾の括弧書き
    .replace(/\s*[（(][^（）()]*[）)]\s*$/, '')
    .trim();
}

/**
 * 住所から国土地理院ジオコーディング URL を構築する
 * @param {string} address
 * @returns {string}
 */
function buildGeocodingUrl(address) {
  return `${GSI_ENDPOINT}?q=${encodeURIComponent(normalizeAddress(address))}`;
}

// ── 副作用関数 ────────────────────────────────────────────────────────

/**
 * 国土地理院 API を叩いて座標を取得する
 * @param {string} address
 * @returns {Promise<{ lat: number, lng: number } | null>}
 */
async function geocodeAddress(address) {
  const url = buildGeocodingUrl(address);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch(url, {
      headers: { 'User-Agent': 'HASHIRUBot/1.0 (+https://hashiru.run)' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    throw new Error(`ジオコーディング API エラー: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  return extractCoords(data);
}

/**
 * 全レース JSON を走査し、venue_address がありかつ座標が未設定のものを geocode する
 * 進捗は log に1件1行で出力する。process.stdout.write で改行なしの部分出力をすると
 * node --test の子プロセス通信を壊すため使わない。
 * @param {{ dryRun?: boolean, fetchFn?: Function, _delayMs?: number, log?: (line: string) => void, racesDir?: string }} opts
 */
async function geocodeAll({ dryRun = false, fetchFn = geocodeAddress, _delayMs = 1000, log = console.log, racesDir = RACES_DIR } = {}) {
  const files = fs.readdirSync(racesDir)
    .filter(f => f.endsWith('.json') && f !== 'index.json')
    .sort();

  let processed = 0;
  let skipped = 0;
  let failed = 0;

  for (const file of files) {
    const fp = path.join(racesDir, file);
    const race = JSON.parse(fs.readFileSync(fp, 'utf-8'));

    if (!race.venue_address) { skipped++; continue; }
    if (race.start_lat != null && race.start_lng != null) { skipped++; continue; }

    const prefix = `  ${file}: "${race.venue_address}" → `;

    try {
      const coords = await fetchFn(race.venue_address);
      if (!coords) {
        log(`${prefix}結果なし（スキップ）`);
        failed++;
      } else if (!isInJapan(coords.lat, coords.lng)) {
        log(`${prefix}範囲外 (${coords.lat}, ${coords.lng})（スキップ）`);
        failed++;
      } else {
        log(`${prefix}(${coords.lat}, ${coords.lng})`);
        processed++;

        if (!dryRun) {
          race.start_lat = coords.lat;
          race.start_lng = coords.lng;
          race.updated_at = new Date().toISOString();
          fs.writeFileSync(fp, JSON.stringify(race, null, 2) + '\n', 'utf-8');
        }
      }
    } catch (err) {
      log(`${prefix}エラー: ${err.message}`);
      failed++;
    } finally {
      // 礼儀正しく待つ（APIへの連続リクエストを避ける）
      await new Promise(resolve => setTimeout(resolve, _delayMs));
    }
  }

  log(`\n処理: ${processed}件  スキップ: ${skipped}件  エラー/範囲外: ${failed}件`);
  if (dryRun) log('（--dry-run のため実際の書き込みは行っていません）');

  return { processed, skipped, failed };
}

// ── CLI 実行 ─────────────────────────────────────────────────────────

if (require.main === module) {
  const dryRun = process.argv.includes('--dry-run');
  console.log(`ジオコーディング開始${dryRun ? '（dry-run）' : ''}`);
  geocodeAll({ dryRun }).catch(err => {
    console.error('Fatal:', err.message);
    process.exit(1);
  });
}

module.exports = { isInJapan, extractCoords, buildGeocodingUrl, normalizeAddress, geocodeAll };
