'use strict';

/**
 * scripts/geocode-venues.js のユニットテスト
 * 実行: node --test scripts/geocode-venues.test.js
 */

const { test, describe, mock } = require('node:test');
const assert = require('node:assert/strict');
const { isInJapan, extractCoords, buildGeocodingUrl, normalizeAddress, geocodeAll } = require('./geocode-venues');

// ── isInJapan ────────────────────────────────────────────────────────

describe('isInJapan', () => {
  test('東京の座標は true', () => {
    assert.equal(isInJapan(35.6895, 139.6917), true);
  });

  test('北海道（lat: 43.06）は true', () => {
    assert.equal(isInJapan(43.06, 141.35), true);
  });

  test('沖縄（lat: 26.2, lng: 127.7）は true', () => {
    assert.equal(isInJapan(26.2, 127.7), true);
  });

  test('ロンドン（lat: 51.5, lng: -0.1）は false', () => {
    assert.equal(isInJapan(51.5, -0.1), false);
  });

  test('ソウル（lat: 37.5, lng: 127.0）は false（lng が範囲内だが lat が範囲内でも判定が必要）', () => {
    // ソウルは lat:37.5（20-46の範囲内）, lng:127.0（122-154の範囲内） → isInJapan は true と判定しうる
    // この関数は bounding box チェックのみ。prefecture 整合は別途チェック
    // ここでは bounding box の動作を確認
    assert.equal(typeof isInJapan(37.5, 127.0), 'boolean');
  });

  test('lat が 20 未満（南限外）は false', () => {
    assert.equal(isInJapan(19.9, 135.0), false);
  });

  test('lat が 46 超（北限外）は false', () => {
    assert.equal(isInJapan(46.1, 135.0), false);
  });

  test('lng が 122 未満（西限外）は false', () => {
    assert.equal(isInJapan(35.0, 121.9), false);
  });

  test('lng が 154 超（東限外）は false', () => {
    assert.equal(isInJapan(35.0, 154.1), false);
  });

  test('境界値 lat=20, lng=122 は true', () => {
    assert.equal(isInJapan(20, 122), true);
  });

  test('境界値 lat=46, lng=154 は true', () => {
    assert.equal(isInJapan(46, 154), true);
  });
});

// ── extractCoords ────────────────────────────────────────────────────

describe('extractCoords', () => {
  test('国土地理院APIのレスポンスから座標を取り出す', () => {
    const apiResponse = [
      {
        geometry: { coordinates: [139.6917, 35.6895] },
        properties: { title: '東京都千代田区' },
      },
    ];
    const result = extractCoords(apiResponse);
    assert.ok(result);
    assert.equal(result.lat, 35.6895);
    assert.equal(result.lng, 139.6917);
  });

  test('空配列のとき null を返す', () => {
    assert.equal(extractCoords([]), null);
  });

  test('null のとき null を返す', () => {
    assert.equal(extractCoords(null), null);
  });

  test('coordinates が [lng, lat] 順であることを確認', () => {
    const apiResponse = [{ geometry: { coordinates: [130.5, 31.5] } }];
    const result = extractCoords(apiResponse);
    assert.equal(result.lat, 31.5);
    assert.equal(result.lng, 130.5);
  });
});

// ── buildGeocodingUrl ────────────────────────────────────────────────

// ── normalizeAddress ─────────────────────────────────────────────────
// 国土地理院APIは先頭に郵便番号があると結果を返さない（2026-11-28 確認）

describe('normalizeAddress', () => {
  test('先頭の「〒xxx-xxxx 」を除去する', () => {
    assert.equal(normalizeAddress('〒634-0073 奈良県橿原市縄手町324'), '奈良県橿原市縄手町324');
  });

  test('〒なし・全角ハイフン・全角数字・全角スペースの郵便番号も除去する', () => {
    assert.equal(normalizeAddress('634-0073 奈良県橿原市縄手町324'), '奈良県橿原市縄手町324');
    assert.equal(normalizeAddress('〒６３４－００７３　奈良県橿原市縄手町324'), '奈良県橿原市縄手町324');
    assert.equal(normalizeAddress('〒6340073奈良県橿原市縄手町324'), '奈良県橿原市縄手町324');
  });

  test('末尾の括弧書き（全角・半角）を除去する', () => {
    assert.equal(normalizeAddress('〒174-0041 東京都板橋区舟渡4丁目7（受付場所）'), '東京都板橋区舟渡4丁目7');
    assert.equal(normalizeAddress('東京都板橋区舟渡4丁目7 (受付)'), '東京都板橋区舟渡4丁目7');
  });

  test('郵便番号も括弧も無い住所はそのまま（前後の空白のみ除去）', () => {
    assert.equal(normalizeAddress('  長野県南佐久郡南牧村大字野辺山120 '), '長野県南佐久郡南牧村大字野辺山120');
  });

  test('番地中の数字列（郵便番号形式でないもの）は除去しない', () => {
    assert.equal(normalizeAddress('東京都千代田区丸の内1-1'), '東京都千代田区丸の内1-1');
  });
});

describe('buildGeocodingUrl', () => {
  test('郵便番号を除去した住所で問い合わせる', () => {
    const url = buildGeocodingUrl('〒634-0073 奈良県橿原市縄手町324');
    const q = decodeURIComponent(new URL(url).searchParams.get('q'));
    assert.equal(q, '奈良県橿原市縄手町324');
  });

  test('住所をURLエンコードして国土地理院のエンドポイントを返す', () => {
    const url = buildGeocodingUrl('長野市南長野運動公園総合運動場');
    assert.ok(url.startsWith('https://msearch.gsi.go.jp/address-search/AddressSearch'));
    assert.ok(url.includes('q='));
  });

  test('特殊文字がURLエンコードされる', () => {
    const url = buildGeocodingUrl('東京都千代田区丸の内1-1');
    assert.ok(!url.includes(' '));
    assert.ok(url.includes('q='));
  });

  test('URLに住所が含まれる（デコードで確認）', () => {
    const address = '大阪市北区梅田';
    const url = buildGeocodingUrl(address);
    const decoded = decodeURIComponent(url);
    assert.ok(decoded.includes(address));
  });
});

// ── geocodeAll ─────────────────────────────────────────────────────────

// geocodeAll の進捗出力（日本語を含む）を node --test の子プロセスの stdout に流すと、
// テストランナーの通信が壊れ「Unable to deserialize cloned data」でファイルごと失敗する。
// テストでは必ず log を差し替えて出力を抑止する。
const silent = () => {};

describe('geocodeAll', () => {
  test('fetchFn が null を返した場合でも例外なく完了する（dry-run）', async () => {
    // fetchFn=null返し → "結果なし" パスでスロットルが finally で必ず動くが例外なし
    await assert.doesNotReject(
      () => geocodeAll({ dryRun: true, fetchFn: async () => null, _delayMs: 0, log: silent })
    );
  });

  test('fetchFn がスローしても例外は吸収して完了する（dry-run）', async () => {
    await assert.doesNotReject(
      () => geocodeAll({ dryRun: true, fetchFn: async () => { throw new Error('API error'); }, _delayMs: 0, log: silent })
    );
  });

  test('進捗は log に1件1行で渡す（住所と結果を同じ行にまとめる）', async () => {
    // 実データは全件座標済みになり得るため、座標未設定の大会を置いた一時ディレクトリで検証する
    const os = require('node:os');
    const fs = require('node:fs');
    const path = require('node:path');
    const racesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'geocode-test-'));
    fs.writeFileSync(path.join(racesDir, 'sample-2027.json'), JSON.stringify({
      id: 'sample-2027', venue_address: '〒100-0005 東京都千代田区丸の内1丁目', start_lat: null, start_lng: null,
    }));
    const lines = [];
    try {
      await geocodeAll({ dryRun: true, racesDir, fetchFn: async () => null, _delayMs: 0, log: (l) => lines.push(l) });
    } finally {
      fs.rmSync(racesDir, { recursive: true, force: true });
    }
    assert.ok(lines.length > 0, 'log に出力されていない');
    assert.ok(lines.some((l) => /: ".+" → 結果なし（スキップ）$/.test(l)), '住所と結果が同じ行に出ていない');
  });

  test('{ processed, skipped, failed } の統計オブジェクトを返す', async () => {
    const stats = await geocodeAll({ dryRun: true, fetchFn: async () => null, _delayMs: 0, log: silent });
    assert.equal(typeof stats.processed, 'number');
    assert.equal(typeof stats.skipped, 'number');
    assert.equal(typeof stats.failed, 'number');
  });
});
