#!/usr/bin/env node
/**
 * tools/crawl/index.js
 * 大会公式サイトの更新チェッカー
 *
 * Usage:
 *   node tools/crawl/index.js           # 全レースをチェック
 *   node tools/crawl/index.js --dry-run # チェックサムを更新しない
 *
 * チェックサム: tools/crawl/checksums.json に保存
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '../..');
const RACES_DIR = path.join(ROOT, 'src/data/races');
const CHECKSUMS_FILE = path.join(__dirname, 'checksums.json');
const ANNOUNCEMENTS_FILE = path.join(ROOT, 'src/data/announcements.json');
const PREFECTURES_FILE = path.join(ROOT, 'src/data/prefectures.json');

const { extractFromPages, applyAndSave, buildDiff, createNewEditionFile, resolveModel } = require('./extractor');
const { geocodeAll } = require('../../scripts/geocode-venues');
const { screenExtraction } = require('./gate');
const { buildReport } = require('./report');
const { shouldCreatePr, createCrawlPr, runPreflight, PREFLIGHT_ERROR_CODE, formatDateJst } = require('./pr');
const { buildAnnouncement, appendAnnouncement } = require('./announcement');
const { generateXPost } = require('./x-post');
const { validateRace } = require('../../scripts/validate-races');
const { shouldRelaunchWithExtraCa, relaunchWithExtraCa } = require('./extra-ca');

const FETCH_OPTS = {
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; HASHIRUBot/1.0; +https://hashiru.run)',
    'Accept-Language': 'ja,en;q=0.9',
  },
};

// ── 純粋関数（テスト対象） ────────────────────────────────────────

// アクセス・受付・エントリー関連ページを示すキーワード
const INFO_LINK_KEYWORDS = [
  'access', 'アクセス', '交通', '最寄', '会場',
  '受付', 'reception', 'entry', 'エントリー', '申込',
  // URL 失効時の再発見用（#208）: 新年度の要項ページを拾う
  '要項', '募集', '概要', 'outline', 'guideline',
];

/**
 * HTML テキストからアクセス・受付・エントリー関連リンクを抽出する
 * @param {string} html - HTML テキスト（生）
 * @param {string} baseUrl - ベースURL（相対URLの解決に使用）
 * @returns {{ href: string, text: string }[]}
 */
function discoverInfoLinks(html, baseUrl) {
  if (!html) return [];

  const links = [];
  const seen = new Set();
  const baseDomain = (() => {
    try { return new URL(baseUrl).origin; } catch { return ''; }
  })();

  // baseUrl が不正な場合はリンクなし（fail closed）
  if (!baseDomain) return [];

  // <a href="...">...</a> を抽出
  const linkPattern = /<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = linkPattern.exec(html)) !== null) {
    const rawHref = match[1];
    const linkText = match[2].replace(/<[^>]+>/g, '').trim();

    // 絶対URLに変換
    let href;
    try {
      href = new URL(rawHref, baseUrl).href;
    } catch {
      continue;
    }

    // 同一オリジンのみ（origin 比較でプレフィックス攻撃を防ぐ）
    let hrefOrigin;
    try { hrefOrigin = new URL(href).origin; } catch { continue; }
    if (hrefOrigin !== baseDomain) continue;

    // キーワードチェック（href または テキスト に含まれるか）
    const target = `${href} ${linkText}`;
    const matched = INFO_LINK_KEYWORDS.some(kw => target.includes(kw));
    if (!matched) continue;

    // 重複除外
    if (seen.has(href)) continue;
    seen.add(href);

    links.push({ href, text: linkText });
  }

  return links;
}

/** 5xx が何回連続したら失効とみなすか（1回の失敗は一時障害の可能性があるため。#208） */
const EXPIRE_AFTER_5XX = 3;

/**
 * 取得エラーが「URL の失効」（info_urls の登録し直しが必要）かを判定する（#208）
 * - 404 / 410: 1回で失効
 * - 5xx: 連続 EXPIRE_AFTER_5XX 回で失効（サイト改修で下層ページが 500 になる例があった）
 * - タイムアウト・証明書・403 等は URL 自体の問題ではないため対象外
 * @param {string} error - fetchPage のエラーメッセージ
 * @param {number} failCount - 今回を含む連続失敗回数
 */
function isUrlExpired(error, failCount) {
  const m = String(error ?? '').match(/HTTP (\d{3})/);
  if (!m) return false;
  const status = Number(m[1]);
  if (status === 404 || status === 410) return true;
  return status >= 500 && failCount >= EXPIRE_AFTER_5XX;
}

/**
 * 取得失敗をチェックサムのエントリに記録する（元のエントリは変更しない）。
 * ハッシュは残すので、復旧時に内容が変わっていなければ「変更なし」になる。
 * @returns {{ hash: string|null, last_checked: string, race_id: string, fail_count: number, last_error: string }}
 */
function recordFetchFailure(entry, raceId, error, now = new Date()) {
  return {
    hash: entry?.hash ?? null,
    last_checked: now.toISOString(),
    race_id: raceId,
    fail_count: (entry?.fail_count ?? 0) + 1,
    last_error: error,
  };
}

/**
 * 全 URL が失効した大会について、トップページから info_urls の候補リンクを探す（#208）。
 * 登録済み（失効した）URL は候補から除く。自動置換はせず PR 本文に出すだけ
 * @param {string} html - official_url の HTML
 * @param {string} baseUrl - official_url
 * @param {string[]} registeredUrls - 現在の info_urls
 */
function findRelinkCandidates(html, baseUrl, registeredUrls) {
  const registered = new Set(registeredUrls);
  return discoverInfoLinks(html, baseUrl).filter((l) => !registered.has(l.href));
}

/**
 * 年度番号入りの URL を次年度版に置き換える（例: race_info26.html → race_info27.html）。
 * パス・クエリ中の数字の並びのうち、大会年の4桁（2026）か下2桁（26）と完全に一致するものだけを1つ進める。
 * ホスト名は対象外。該当する数字が無ければ null。
 * @param {string} url
 * @param {string} year - 大会年（4桁）
 * @returns {string|null}
 */
function toNextEditionUrl(url, year) {
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  const y4 = String(year);
  const y2 = y4.slice(2);
  const next4 = String(Number(y4) + 1);
  const next2 = next4.slice(2);

  let replaced = false;
  const bump = (s) => s.replace(/\d+/g, (digits) => {
    if (digits === y4) { replaced = true; return next4; }
    if (digits === y2) { replaced = true; return next2; }
    return digits;
  });
  const rest = bump(parsed.pathname + parsed.search + parsed.hash);
  return replaced ? parsed.origin + rest : null;
}

/**
 * 開催済みの大会について、info_urls の年度番号入り URL から次年度ページの URL を推測する。
 * 次年度の案内は年度番号違いの別 URL で公開されることが多く、登録済み URL だけを見ていると検知できないため。
 * @param {object} race
 * @param {Date} [now]
 * @returns {{ from: string, to: string }[]}
 */
function buildNextEditionUrls(race, now = new Date()) {
  if (!isPastRace(race, now)) return [];
  const year = race.date.slice(0, 4);
  const pairs = [];
  const seen = new Set();
  for (const { url } of race.info_urls ?? []) {
    const to = toNextEditionUrl(url, year);
    if (!to || seen.has(to)) continue;
    seen.add(to);
    pairs.push({ from: url, to });
  }
  return pairs;
}

/**
 * info_urls の URL を対応表に従って置き換える（新しい配列を返す）
 * @param {{ url: string, label: string }[]} infoUrls
 * @param {{ from: string, to: string }[]} pairs
 */
function replaceInfoUrls(infoUrls, pairs) {
  const map = new Map(pairs.map((p) => [p.from, p.to]));
  return (infoUrls ?? []).map((u) => (map.has(u.url) ? { ...u, url: map.get(u.url) } : { ...u }));
}

/** テキストの SHA-256 ハッシュを返す */
function computeHash(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/**
 * URLのコンテンツが変更されたか判定する
 * @param {string} url
 * @param {string} newHash
 * @param {Record<string, {hash: string}>} checksums
 * @returns {boolean}
 */
function hasChanged(url, newHash, checksums) {
  return checksums[url]?.hash !== newHash;
}

/**
 * レースデータからチェック対象URLリストを構築する
 * info_urls が登録済みならそれを優先、なければ official_url を使用
 * @param {object} race
 * @returns {string[]}
 */
function buildUrlsToCheck(race) {
  if (race.info_urls && race.info_urls.length > 0) {
    return race.info_urls.map(u => u.url);
  }
  return race.official_url ? [race.official_url] : [];
}

/**
 * 会場の重要フィールド（venue_name_ja / venue_address）が両方とも未設定かを判定する。
 * 未設定の場合、ページが（チェックサム上）無変更でもLLM抽出を強制する対象になる。
 * @param {object} race
 * @returns {boolean}
 */
function isMissingCriticalFields(race) {
  const name = (race.venue_name_ja || '').trim();
  const addr = (race.venue_address || '').trim();
  return !name && !addr;
}

/**
 * 「ページは無変更だが、データが欠けているので抽出をやり直したい」理由を列挙する。
 *
 * チェックサムが一致するページは抽出をスキップするため、一度取りこぼした項目は
 * 公式サイトが更新されるまで永久に埋まらない。欠落している大会に限り、
 * 無変更でも抽出にかけて埋めにいく。開催済みの大会は補完しても意味がないので対象外。
 *
 * @param {object} race
 * @param {Date} [now]
 * @returns {string[]} 欠落項目のラベル（空配列なら強制抽出不要）
 */
function getForcedExtractionReasons(race, now = new Date()) {
  if (isPastRace(race, now)) return [];

  const reasons = [];

  if (isMissingCriticalFields(race)) reasons.push('会場情報');

  const hasFee = race.entry_fee != null
    || (race.categories ?? []).some(c => c.entry_fee != null)
    || (race.entry_periods ?? []).some(p => p.entry_fee != null);
  if (!hasFee) reasons.push('参加費');

  if (!(race.description_ja || '').trim() || !(race.description_en || '').trim()) {
    reasons.push('説明文');
  }

  const hasEntryStart = race.entry_start_date != null
    || (race.entry_periods ?? []).some(p => p.start_date);
  if (!hasEntryStart) reasons.push('エントリー開始日');

  return reasons;
}

/**
 * レースの開催日が既に過去かを判定する。
 * date未設定の場合は判定不能として false（更新をブロックしない）を返す。
 * @param {object} race
 * @param {Date} [now]
 * @returns {boolean}
 */
function isPastRace(race, now = new Date()) {
  if (!race.date) return false;
  return new Date(race.date) < now;
}

/**
 * 抽出結果が次年度への切り替わりを示しているかを判定する。
 * extractor.js の年度不一致チェック（applyAndSave）と同じ基準（年の文字列比較）。
 * @param {object} race
 * @param {object} extracted
 * @returns {boolean}
 */
function isEditionTransition(race, extracted) {
  if (!extracted.date || !race.date) return false;
  return extracted.date.slice(0, 4) !== race.date.slice(0, 4);
}

/**
 * ファイルリストからシリーズごとに最新年のファイルのみ返す
 * 例: ['tokyo-marathon-2026.json', 'tokyo-marathon-2027.json'] → ['tokyo-marathon-2027.json']
 * @param {string[]} files - JSONファイル名の配列（index.json は除外済み前提）
 * @returns {string[]} ソート済みの最新ファイル一覧
 */
function getLatestFilesPerSeries(files) {
  const map = new Map(); // series → { file, year }
  for (const file of files) {
    const match = file.match(/^(.+)-(\d{4})\.json$/);
    if (!match) continue;
    const [, series, year] = match;
    const existing = map.get(series);
    if (!existing || year > existing.year) {
      map.set(series, { file, year });
    }
  }
  return [...map.values()].map(v => v.file).sort();
}

/**
 * run() のオプションから LLM 抽出のオプションを組み立てる。
 * options.model（評価スクリプトから指定）> CRAWL_MODEL > 既定モデル の順で決まる。
 * @param {{ useCli?: boolean, model?: string }} options
 * @param {Record<string, string|undefined>} [env]
 * @returns {{ useCli: boolean, model: string }}
 */
function buildExtractOptions(options, env = process.env) {
  return {
    useCli: options.useCli ?? true,
    model: options.model ?? resolveModel(env),
  };
}

function emptyLlmUsage() {
  return { models: [], calls: 0, inputTokens: 0, outputTokens: 0, cacheCreationTokens: 0, cacheReadTokens: 0, costUsd: 0 };
}

/**
 * LLM 呼び出し1回分の meta を使用量の合計に加える（元のオブジェクトは変更しない）
 * costUsd は claude -p が返す API 換算額。サブスク利用時は実費ではない
 */
function accumulateLlmUsage(usage, meta) {
  const models = meta.model && !usage.models.includes(meta.model) ? [...usage.models, meta.model] : usage.models;
  return {
    models,
    calls: usage.calls + 1,
    inputTokens: usage.inputTokens + (meta.inputTokens ?? 0),
    outputTokens: usage.outputTokens + (meta.outputTokens ?? 0),
    cacheCreationTokens: usage.cacheCreationTokens + (meta.cacheCreationTokens ?? 0),
    cacheReadTokens: usage.cacheReadTokens + (meta.cacheReadTokens ?? 0),
    costUsd: usage.costUsd + (meta.costUsd ?? 0),
  };
}

/**
 * お知らせに載せる大会を集める（#201）
 * - 新規掲載: 次年度ファイル（new_editions）と探索で追加した大会（discovered。#204）
 * - 更新: LLM 抽出で JSON を更新した大会。開催済みの大会は extracted に入らない（skipped_past）
 * 大会名・開催日は更新後の JSON から読む
 * @param {object} summary
 * @param {(raceId: string) => object|null} loadRace
 */
function collectAnnouncementInputs(summary, loadRace) {
  const added = [
    ...(summary.new_editions ?? []).map((e) => loadRace(e.new_race_id)),
    ...(summary.discovered ?? []).map((e) => loadRace(e.race_id)),
  ].filter(Boolean);
  const updated = (summary.extracted ?? [])
    .map((e) => ({ race: loadRace(e.race_id), diff: e.diff }))
    .filter((e) => e.race);
  return { added, updated };
}

function loadRaceFile(raceId) {
  try {
    return JSON.parse(fs.readFileSync(path.join(RACES_DIR, `${raceId}.json`), 'utf-8'));
  } catch {
    return null;
  }
}

// ── I/O ──────────────────────────────────────────────────────────

function loadChecksums() {
  try {
    return JSON.parse(fs.readFileSync(CHECKSUMS_FILE, 'utf-8'));
  } catch {
    return {};
  }
}

function saveChecksums(checksums) {
  fs.mkdirSync(path.dirname(CHECKSUMS_FILE), { recursive: true });
  fs.writeFileSync(CHECKSUMS_FILE, JSON.stringify(checksums, null, 2) + '\n', 'utf-8');
}

/**
 * LLM 抽出に失敗したレースのハッシュを前回値に戻す。
 * 戻さないと次回の crawl で「変更なし」と判定され、そのページの更新を取りこぼす。
 * last_checked は今回の値を残す（取得自体は成功しているため）。前回エントリが無い URL は削除し、次回も新規として扱わせる。
 * @param {object} checksums - 更新後のチェックサム（破壊的に変更する）
 * @param {object} previous - crawl 前のエントリ（URL → エントリ。無い URL は未登録だったもの）
 * @param {string[]} urls - 巻き戻す URL
 */
function revertChecksums(checksums, previous, urls) {
  for (const url of urls) {
    const prev = previous[url];
    if (!prev) {
      delete checksums[url];
    } else if (checksums[url]) {
      checksums[url] = { ...checksums[url], hash: prev.hash };
    }
  }
}

// ── HTML処理 ─────────────────────────────────────────────────────

function cleanHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/>/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/** これより短い PDF テキストは画像中心の PDF とみなしてレポートに出す（#211） */
const SPARSE_PDF_CHARS = 300;
const MIN_HTML_CHARS = 100;

/** 先頭が `%PDF-` か（Content-Type は当てにならないため中身で判定する） */
function isPdfBytes(bytes) {
  const head = '%PDF-';
  if (!bytes || bytes.length < head.length) return false;
  for (let i = 0; i < head.length; i++) {
    if (bytes[i] !== head.charCodeAt(i)) return false;
  }
  return true;
}

/**
 * PDF のテキストを抽出する（unpdf = pdf.js。Node のみで動作）
 * @param {Uint8Array} bytes
 * @returns {Promise<string>} 空白を詰めたテキスト
 */
async function extractPdfText(bytes) {
  const { getDocumentProxy, extractText } = await import('unpdf');
  // verbosity 0: フォント読み込み等の警告で標準出力を埋めない
  const pdf = await getDocumentProxy(new Uint8Array(bytes), { verbosity: 0 });
  try {
    const { text } = await extractText(pdf, { mergePages: true });
    return text.replace(/\s+/g, ' ').trim();
  } finally {
    await pdf.cleanup?.();
  }
}

/**
 * ページを取得してテキストにする。PDF はテキストを抽出する（#211）
 * @param {string} url
 * @param {{ fetchFn?: typeof fetch }} [opts] - テスト用に fetch を差し替えられる
 * @returns {Promise<{ text: string, kind: 'html'|'pdf', sparse: boolean }>}
 *   sparse: テキストの少ない PDF（画像中心のパンフレット等）
 */
async function fetchPage(url, { fetchFn = fetch } = {}) {
  let res;
  try {
    res = await fetchFn(url, { ...FETCH_OPTS, signal: AbortSignal.timeout(15000) });
  } catch (err) {
    // fetch は接続エラーを "fetch failed" に丸めるため、原因コード（証明書エラー等）を残す
    const code = err.cause?.code;
    throw new Error(code ? `${err.message} (${code})` : err.message);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const bytes = new Uint8Array(await res.arrayBuffer());

  // .pdf の URL でもリンク切れで HTML が返ることがあるため、拡張子ではなく中身で判定する
  if (isPdfBytes(bytes)) {
    const text = await extractPdfText(bytes);
    if (text.length === 0) throw new Error('PDF からテキストを抽出できない（画像のみの PDF）');
    return { text, kind: 'pdf', sparse: text.length < SPARSE_PDF_CHARS };
  }

  const text = cleanHtml(new TextDecoder('utf-8').decode(bytes));
  if (text.length < MIN_HTML_CHARS) throw new Error('ページコンテンツが空または短すぎます（スキップ）');
  return { text, kind: 'html', sparse: false };
}

/** ページを取得してテキストだけを返す（評価スクリプト等の互換用） */
async function fetchPageText(url, opts) {
  return (await fetchPage(url, opts)).text;
}

// ── クロール ─────────────────────────────────────────────────────

/**
 * 1レース分のURLを巡回してチェックサムを更新する
 * @returns {{ url: string, status: 'changed'|'new'|'unchanged'|'error', error?: string }[]}
 */
async function crawlRace(race, checksums, dryRun = false) {
  const urls = buildUrlsToCheck(race);
  const results = [];

  for (const url of urls) {
    let status;
    let error = null;
    let text = null;
    let page = null;

    try {
      page = await fetchPage(url);
      const fetchedText = page.text;
      const newHash = computeHash(fetchedText);
      const isNew = !checksums[url];
      const changed = hasChanged(url, newHash, checksums);

      // text は変更の有無に関わらず保持する（不足フィールドの強制抽出で無変更ページも使うため）
      text = fetchedText;
      if (changed) {
        status = isNew ? 'new' : 'changed';
      } else {
        status = 'unchanged';
      }

      if (!dryRun) {
        checksums[url] = {
          hash: newHash,
          last_checked: new Date().toISOString(),
          race_id: race.id,
        };
      }
    } catch (err) {
      status = 'error';
      error = err.message;
    }

    // 連続失敗回数を記録して失効を判定する（#208）。成功時は上の代入で fail_count が消える
    let failCount = 0;
    if (status === 'error') {
      const failed = recordFetchFailure(checksums[url], race.id, error);
      failCount = failed.fail_count;
      if (!dryRun) checksums[url] = failed;
    }

    results.push({
      url, status, error, text, kind: page?.kind ?? null, sparse: page?.sparse ?? false,
      failCount, expired: status === 'error' && isUrlExpired(error, failCount),
    });
  }

  return results;
}

/**
 * 次年度ページの候補 URL を取得し、前回から変わったもの（新規・変更）だけを返す。
 * 候補は推測なので、取得できない（404 等）のは正常扱いで、エラーにも失効にも数えない。
 * 取得できたページはチェックサムに記録し、内容が変わらない限り毎回の抽出対象にはしない。
 * @returns {Promise<{ from: string, to: string, text: string, status: 'new'|'changed' }[]>}
 */
async function probeNextEditionPages(race, pairs, checksums, dryRun = false) {
  const found = [];
  for (const { from, to } of pairs) {
    let page;
    try {
      page = await fetchPage(to);
    } catch {
      continue;
    }
    const hash = computeHash(page.text);
    if (!hasChanged(to, hash, checksums)) continue;
    const status = checksums[to] ? 'changed' : 'new';
    if (!dryRun) {
      checksums[to] = { hash, last_checked: new Date().toISOString(), race_id: race.id };
    }
    found.push({ from, to, text: page.text, status });
  }
  return found;
}

/**
 * URL 失効の記録を作る。全 URL が失効していればトップページから候補リンクを探す（#208）
 */
async function buildExpiredEntry(race, results, expired) {
  const allExpired = expired.length === results.length;
  let suggestions = [];
  let suggestionError = null;
  const registered = results.map((r) => r.url);

  if (allExpired && race.official_url && !registered.includes(race.official_url)) {
    try {
      const res = await fetch(race.official_url, { ...FETCH_OPTS, signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      suggestions = findRelinkCandidates(await res.text(), race.official_url, registered);
    } catch (err) {
      suggestionError = err.message;
    }
  }

  for (const r of expired) console.log(`  URL失効: ${r.url}（${r.error}）`);
  return {
    race_id: race.id,
    race_name: race.name_ja,
    all_expired: allExpired,
    urls: expired.map((r) => ({ url: r.url, error: r.error, fail_count: r.failCount })),
    suggestions,
    suggestion_error: suggestionError,
  };
}

// ── メイン ───────────────────────────────────────────────────────

async function run(options = {}) {
  const dryRun = options.dryRun ?? false;
  const raceId = options.raceId ?? null;

  // PR に意図しない変更が混入しないよう、ファイル更新を伴う実行は Git 状態を検査してから始める。
  // dry-run はファイル更新も PR 作成もしないため対象外。
  if (!dryRun) {
    runPreflight();
  }

  const checksums = loadChecksums();
  const allFiles = fs.readdirSync(RACES_DIR)
    .filter(f => f.endsWith('.json') && f !== 'index.json')
    .sort();
  const files = raceId
    ? allFiles.filter(f => f === `${raceId}.json`)
    : getLatestFilesPerSeries(allFiles);
  const skippedBySeries = raceId ? 0 : allFiles.length - files.length;

  if (raceId && files.length === 0) {
    throw new Error(`レースが見つかりません: ${raceId}`);
  }

  const summary = {
    changed: [],       // { race_id, url }
    new: [],           // { race_id, url }
    unchanged: 0,
    skipped: 0,        // info_urls も official_url もない
    errors: [],        // { race_id, url, error }
    extracted: [],     // { race_id, diff } LLM抽出で変更が見つかったもの
    new_editions: [],  // { race_id, new_race_id } 次年度ファイルを自動作成したもの
    forced: [],        // { race_id } 会場情報未設定のため無変更でも強制的にLLM抽出対象にしたもの
    skipped_past: [],  // { race_id, diff } 開催済みのため更新をスキップしたもの（次年度切り替わりを除く）
    geocoded: { processed: 0, skipped: 0, failed: 0 }, // venue_address からの座標補完
    held: [],          // { race_id, race_name, key, rule, message } 検査で適用を見送った更新
    checks: { errors: 0, warnings: 0, byRule: {} }, // 実行後のデータ品質チェック結果
    llm: emptyLlmUsage(), // LLM 抽出の使用モデル・呼び出し回数・トークン数（#199）
    expired: [],       // { race_id, race_name, all_expired, urls: [{ url, error, fail_count }], suggestions } URL失効（#208）
    truncated: [],     // { race_id, pages: [{ url, kept, total }] } 総量予算に収めるため切り詰めたページ（#210）
    sparse_pdfs: [],   // { race_id, url, chars } テキストの少ない PDF（画像中心。#211）
    next_edition_pages: [], // { race_id, url } 年度番号から推測して取得できた次年度ページ
  };

  // 変更が検出されたレースを収集（LLM抽出用）
  const changedRaces = [];

  const extractOptions = buildExtractOptions(options);
  console.log(`[crawl] 抽出: ${extractOptions.useCli ? 'claude -p' : 'Messages API'} / モデル ${extractOptions.model}`);
  console.log(`[crawl] ${files.length}件のレースをチェックします（${skippedBySeries}件は旧年度のためスキップ）${dryRun ? ' (dry-run)' : ''}\n`);

  for (const file of files) {
    const race = JSON.parse(fs.readFileSync(path.join(RACES_DIR, file), 'utf-8'));
    const urls = buildUrlsToCheck(race);

    if (urls.length === 0) {
      summary.skipped++;
      continue;
    }

    process.stdout.write(`[${race.id}] `);
    // 抽出に失敗したときにハッシュを戻せるよう、crawl 前のエントリを控えておく
    const nextEditionPairs = buildNextEditionUrls(race);
    const probeUrls = nextEditionPairs.map((p) => p.to);
    const previous = Object.fromEntries(
      [...urls, ...probeUrls].filter((u) => checksums[u]).map((u) => [u, { ...checksums[u] }]),
    );
    const results = await crawlRace(race, checksums, dryRun);
    const forcedReasons = getForcedExtractionReasons(race);
    const forceExtract = forcedReasons.length > 0;

    const changedTexts = [];
    let hasRealChange = false;
    for (const r of results) {
      if (r.sparse) {
        summary.sparse_pdfs.push({ race_id: race.id, url: r.url, chars: r.text.length });
      }
      if (r.status === 'changed') {
        hasRealChange = true;
        summary.changed.push({ race_id: race.id, url: r.url });
        changedTexts.push({ url: r.url, text: r.text });
        console.log(`変更あり: ${r.url}`);
      } else if (r.status === 'new') {
        hasRealChange = true;
        summary.new.push({ race_id: race.id, url: r.url });
        changedTexts.push({ url: r.url, text: r.text });
        console.log(`新規登録: ${r.url}`);
      } else if (r.status === 'error') {
        summary.errors.push({ race_id: race.id, url: r.url, error: r.error });
        console.log(`エラー: ${r.url} (${r.error})`);
      } else {
        summary.unchanged++;
        if (forceExtract && r.text) {
          changedTexts.push({ url: r.url, text: r.text });
          console.log(`変更なし（${forcedReasons.join('・')}が未設定のため強制抽出対象): ${r.url}`);
        } else {
          console.log(`変更なし: ${r.url}`);
        }
      }
    }

    const expired = results.filter((r) => r.expired);
    if (expired.length > 0) {
      summary.expired.push(await buildExpiredEntry(race, results, expired));
    }

    // 開催済みの大会は、年度番号違いの次年度ページも見に行く。
    // 見つかれば抽出にかけ、次年度と判定されれば新しい年度のファイルを作る（info_urls も次年度版に差し替える）
    const nextEditionPages = nextEditionPairs.length > 0
      ? await probeNextEditionPages(race, nextEditionPairs, checksums, dryRun)
      : [];
    for (const p of nextEditionPages) {
      hasRealChange = true;
      changedTexts.push({ url: p.to, text: p.text });
      summary.next_edition_pages.push({ race_id: race.id, url: p.to });
      console.log(`  次年度ページ候補: ${p.to}`);
    }

    if (changedTexts.length > 0) {
      if (forceExtract && !hasRealChange) {
        summary.forced.push({ race_id: race.id, race_name: race.name_ja, reasons: forcedReasons });
      }
      // 巻き戻し対象はハッシュが変わった URL のみ（強制抽出の無変更ページは戻す必要がない）
      const changedUrls = [
        ...results.filter((r) => r.status === 'changed' || r.status === 'new').map((r) => r.url),
        ...nextEditionPages.map((p) => p.to),
      ];
      changedRaces.push({ race, changedTexts, previous, changedUrls, nextEditionPages });
    }
  }

  // ── LLM抽出フェーズ ──────────────────────────────────────────
  if (changedRaces.length > 0) {
    console.log(`\n[extract] 変更が検出された ${changedRaces.length}件のレースを抽出中...\n`);

    for (const { race, changedTexts, previous, changedUrls, nextEditionPages } of changedRaces) {
      process.stdout.write(`[extract] ${race.id} ... `);
      try {
        const { extracted: rawExtracted, meta, truncated } = await extractFromPages(race, changedTexts, extractOptions);
        summary.llm = accumulateLlmUsage(summary.llm, meta);
        if (truncated.length > 0) summary.truncated.push({ race_id: race.id, pages: truncated });

        // データ品質ルールに反する更新は適用しない（同じ指摘の再発を適用前に止める）
        const { applied: extracted, held } = screenExtraction(race, rawExtracted);
        for (const h of held) {
          console.log(`  保留: ${h.key}（${h.rule}: ${h.message}）`);
          summary.held.push({ race_id: race.id, race_name: race.name_ja, ...h });
        }

        const diff = buildDiff(race, extracted);
        const updatedFields = diff.filter(d => d.changed);

        if (updatedFields.length === 0) {
          console.log('抽出結果: 変更なし');
          continue;
        }

        // 開催済みレースは、次年度への切り替わり検出以外の更新（会場情報の修正等）を適用しない。
        // ページ自体は引き続きチェックし続ける必要があるため、crawl・LLM抽出自体はスキップしない。
        if (isPastRace(race) && !isEditionTransition(race, extracted)) {
          console.log('開催済みのため更新をスキップ（次年度情報ではない）');
          summary.skipped_past.push({ race_id: race.id, race_name: race.name_ja, diff: updatedFields });
          continue;
        }

        console.log(`更新フィールド: ${updatedFields.map(d => d.label).join(', ')}`);
        for (const d of updatedFields) {
          const isComplex = Array.isArray(d.extracted) || (d.extracted && typeof d.extracted === 'object');
          if (isComplex) {
            const count = Array.isArray(d.extracted) ? `${d.extracted.length}件` : 'object';
            console.log(`  ${d.label}: (複合) → ${count}`);
          } else {
            console.log(`  ${d.label}: ${d.current} → ${d.extracted}`);
          }
        }

        if (!dryRun) {
          const saveResult = applyAndSave(race, extracted);
          if (saveResult.yearMismatch) {
            console.log(`  次年度大会を検出: ${race.id} (${saveResult.currentYear} → ${saveResult.extractedYear})`);
            // 次年度ページから読み取れた場合は、新しい年度のファイルの info_urls をその URL に差し替える
            const base = nextEditionPages.length > 0
              ? { ...race, info_urls: replaceInfoUrls(race.info_urls, nextEditionPages) }
              : race;
            const createResult = createNewEditionFile(base, extracted);
            if (createResult.created) {
              console.log(`  → 新規ファイル作成: src/data/races/${createResult.newId}.json`);
              summary.new_editions.push({ race_id: race.id, new_race_id: createResult.newId });
            } else {
              console.log(`  → ${createResult.newId}.json は既に存在するためスキップ`);
            }
            continue;
          }
          console.log(`  → ${race.id}.json を更新しました`);
        }

        summary.extracted.push({ race_id: race.id, race_name: race.name_ja, diff: updatedFields });
      } catch (err) {
        console.error(`エラー: ${err.message}`);
        summary.errors.push({ race_id: race.id, url: '(extract)', error: err.message });
        // 抽出できなかった変更を次回の crawl で再検出させる
        if (!dryRun) revertChecksums(checksums, previous, changedUrls);
      }
    }
  }

  // チェックサムは抽出の後に保存する。抽出前に保存すると、抽出中に失敗・中断したとき
  // 未抽出の変更が「確認済み」として残り、次回の crawl で検出されなくなる
  if (!dryRun) {
    saveChecksums(checksums);
  }

  // ── ジオコーディングフェーズ ──────────────────────────────────
  // クロールで venue_address が新規に埋まったレース等、座標が未設定のものを一括補完する
  console.log('\n[geocode] venue_address から座標を補完中...\n');
  summary.geocoded = await geocodeAll({ dryRun });

  // ── 実行後のデータ品質チェック ──
  // 適用前のゲート（gate.js）を通った後でも、全体として破綻していないかを最後に検査する。
  // 結果は PR 本文に載せ、エラーが残っていればレビューで気づけるようにする。
  console.log('\n[check] データ品質チェックを実行中...\n');
  for (const file of fs.readdirSync(RACES_DIR).filter(f => f.endsWith('.json') && f !== 'index.json')) {
    const checked = JSON.parse(fs.readFileSync(path.join(RACES_DIR, file), 'utf-8'));
    for (const issue of validateRace(checked)) {
      if (issue.level === 'error') summary.checks.errors++;
      else summary.checks.warnings++;
      summary.checks.byRule[issue.rule] = (summary.checks.byRule[issue.rule] ?? 0) + 1;
    }
  }
  console.log(`エラー ${summary.checks.errors}件 / 警告 ${summary.checks.warnings}件`);

  console.log('\n=== チェック完了 ===');
  console.log(`変更あり : ${summary.changed.length}件`);
  console.log(`新規     : ${summary.new.length}件`);
  console.log(`変更なし : ${summary.unchanged}件`);
  console.log(`LLM更新  : ${summary.extracted.length}件`);
  console.log(`  うち強制抽出（データ欠落・ページ無変更）: ${summary.forced.length}件`);
  console.log(`開催済みのため更新スキップ: ${summary.skipped_past.length}件`);
  console.log(`新年度作成: ${summary.new_editions.length}件`);
  console.log(`エラー   : ${summary.errors.length}件`);
  console.log(`スキップ : ${summary.skipped}件（URL未設定）`);
  console.log(`座標補完 : ${summary.geocoded.processed}件（スキップ${summary.geocoded.skipped}件・失敗${summary.geocoded.failed}件）`);
  console.log(`LLM呼出 : ${summary.llm.calls}回（${summary.llm.models.join(', ') || '-'}・入力${summary.llm.inputTokens}/出力${summary.llm.outputTokens}トークン）`);

  if (summary.extracted.length > 0) {
    console.log('\n--- 更新されたレース ---');
    for (const item of summary.extracted) {
      console.log(`  ${item.race_id}: ${item.diff.map(d => d.label).join(', ')}`);
    }
  }

  if (summary.new_editions.length > 0) {
    console.log('\n--- 次年度ファイル作成 ---');
    for (const item of summary.new_editions) {
      console.log(`  ${item.race_id} → src/data/races/${item.new_race_id}.json`);
    }
  }

  console.log(`検査で保留: ${summary.held.length}件`);

  // ── お知らせ（#201） ──
  // データ反映と同時に公開されるよう、PR を作る場合はお知らせも同梱する。dry-run は案の表示のみ
  if (shouldCreatePr(summary, { dryRun }) || dryRun) {
    const announcement = buildAnnouncement({
      ...collectAnnouncementInputs(summary, loadRaceFile),
      date: formatDateJst(new Date()),
      existingSlugs: JSON.parse(fs.readFileSync(ANNOUNCEMENTS_FILE, 'utf-8')).map((a) => a.slug),
      prefectures: JSON.parse(fs.readFileSync(PREFECTURES_FILE, 'utf-8')),
    });
    if (announcement) {
      summary.announcement = announcement;
      if (!dryRun) {
        appendAnnouncement(ANNOUNCEMENTS_FILE, announcement);
        console.log(`\n[announce] お知らせを追加しました: ${announcement.slug}`);
      }

      // X 投稿文（#202）。投稿は手動。生成に失敗してもテンプレート文になり PR 作成は止めない
      console.log('[x-post] X 投稿文を生成中...');
      const xPost = await generateXPost(announcement, extractOptions);
      for (const meta of xPost.metas) summary.llm = accumulateLlmUsage(summary.llm, meta);
      summary.x_post = xPost;
      console.log(`[x-post] ${xPost.source === 'llm' ? 'LLM で生成' : 'テンプレート文'}（${xPost.length} / 280）`);
    }
  }

  // ── PR 作成 ──
  // クロールは race JSON を書き換えるため、実行の締めくくりとして
  // レポートを本文にした PR まで作り、レビューできる状態で止める。
  const report = buildReport(summary);
  summary.report = report;

  if (shouldCreatePr(summary, { dryRun })) {
    console.log('\n[pr] 変更をブランチにまとめて PR を作成します...');
    try {
      const result = createCrawlPr(summary, report);
      if (result.created) {
        console.log(`[pr] 作成しました: ${result.url}`);
        summary.pr = result;
      } else {
        console.log(`[pr] 作成しませんでした（${result.reason}）`);
      }
    } catch (err) {
      console.error(`[pr] 作成に失敗しました: ${err.message}`);
      console.error('[pr] レポートを出力します。手動で PR を作成してください。\n');
      console.log(report);
      summary.errors.push({ race_id: '(pr)', url: '(pr)', error: err.message });
    }
  } else if (dryRun) {
    console.log('\n--- レポート（dry-run のため PR は作成しません） ---\n');
    console.log(report);
  }

  return summary;
}

// ── エントリーポイント ───────────────────────────────────────────

if (require.main === module && shouldRelaunchWithExtraCa(process.env)) {
  // 中間証明書を補うため NODE_EXTRA_CA_CERTS を付けて起動し直す（#209）
  process.exit(relaunchWithExtraCa());
} else if (require.main === module) {
  const dryRun = process.argv.includes('--dry-run');
  const raceArgIndex = process.argv.indexOf('--race');
  const raceId = raceArgIndex !== -1 ? process.argv[raceArgIndex + 1] : null;
  run({ dryRun, raceId, useCli: !process.argv.includes('--no-cli') }).catch(err => {
    if (err.code === PREFLIGHT_ERROR_CODE) {
      console.error(`[preflight] ${err.message}`);
      process.exit(1);
    }
    console.error('予期しないエラー:', err);
    process.exit(1);
  });
} else {
  module.exports = { computeHash, hasChanged, buildUrlsToCheck, getLatestFilesPerSeries, discoverInfoLinks, isMissingCriticalFields, getForcedExtractionReasons, isPastRace, isEditionTransition, buildExtractOptions, accumulateLlmUsage, emptyLlmUsage, fetchPageText, fetchPage, isPdfBytes, extractPdfText, SPARSE_PDF_CHARS, isUrlExpired, recordFetchFailure, findRelinkCandidates, EXPIRE_AFTER_5XX, collectAnnouncementInputs, revertChecksums, toNextEditionUrl, buildNextEditionUrls, replaceInfoUrls };
}
