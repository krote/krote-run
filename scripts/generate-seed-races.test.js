'use strict';

/**
 * scripts/generate-seed-races.js のユニットテスト
 * 実行: node --test scripts/generate-seed-races.test.js
 */

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { generateRaceSQL, buildSeedSql, compareSeed } = require('./generate-seed-races');

function makeRace(overrides = {}) {
  return {
    id: 'test-marathon-2027',
    name_ja: 'テストマラソン',
    name_en: 'Test Marathon',
    date: '2027-03-01',
    prefecture: 'tokyo',
    course_info: {},
    categories: [],
    ...overrides,
  };
}

describe('generateRaceSQL: race_travel_times', () => {
  test('travel_times が空なら race_travel_times を削除しない（seed-travel-times.sql で投入したデータを保持）', () => {
    const sql = generateRaceSQL(makeRace({ travel_times: [] }));
    assert.doesNotMatch(sql, /race_travel_times/);
  });

  test('travel_times が無いなら race_travel_times を削除しない', () => {
    const sql = generateRaceSQL(makeRace());
    assert.doesNotMatch(sql, /race_travel_times/);
  });

  test('travel_times があれば JSON の内容で置き換える（DELETE → INSERT）', () => {
    const sql = generateRaceSQL(makeRace({
      travel_times: [{ hub_id: 'tokyo', duration_minutes: 120, departure_time: '06:00', calculated_at: '2026-09-06' }],
    }));
    const del = sql.indexOf("DELETE FROM race_travel_times WHERE race_id = 'test-marathon-2027';");
    const ins = sql.indexOf('INSERT OR REPLACE INTO race_travel_times');
    assert.ok(del >= 0, 'DELETE が無い');
    assert.ok(ins > del, 'INSERT が DELETE の後に無い');
  });

  test('ほかの子テーブルは従来どおり削除する', () => {
    const sql = generateRaceSQL(makeRace());
    assert.match(sql, /DELETE FROM race_categories WHERE race_id = 'test-marathon-2027';/);
    assert.match(sql, /DELETE FROM race_entry_periods WHERE race_id = 'test-marathon-2027';/);
  });
});

describe('generateRaceSQL: race_entry_periods.closed_early', () => {
  const period = { label_ja: '一般エントリー', label_en: 'General Entry', start_date: '2026-06-01', end_date: '2026-08-31', entry_fee: null };

  test('closed_early: true の期間は 1 を出力する', () => {
    const sql = generateRaceSQL(makeRace({ entry_periods: [{ ...period, closed_early: true }] }));
    assert.match(sql, /INSERT OR REPLACE INTO race_entry_periods \([^)]*closed_early\)/);
    assert.match(sql, /'2026-08-31', NULL, 0, 1\);/);
  });

  test('closed_early が無い期間は 0 を出力する', () => {
    const sql = generateRaceSQL(makeRace({ entry_periods: [period] }));
    assert.match(sql, /'2026-08-31', NULL, 0, 0\);/);
  });
});

describe('compareSeed: シードSQLとJSONの一致検査', () => {
  const build = (races, at = '2027-01-01T00:00:00.000Z') => buildSeedSql(races, new Date(at)).sql;
  const a = makeRace({ id: 'a-2027', name_ja: 'A大会（春）' });
  const b = makeRace({ id: 'b-2027', name_ja: 'B大会' });

  test('生成日時と改行コードだけの違いは一致とみなす', () => {
    const old = build([a, b], '2026-12-01T00:00:00.000Z').replace(/\n/g, '\r\n');
    assert.deepEqual(compareSeed(build([a, b]), old), { ok: true, raceIds: [] });
  });

  test('内容が変わった大会だけを挙げる', () => {
    const changed = { ...b, entry_fee: 5000 };
    assert.deepEqual(compareSeed(build([a, changed]), build([a, b])), { ok: false, raceIds: ['b-2027'] });
  });

  test('追加・削除された大会も挙げる', () => {
    assert.deepEqual(compareSeed(build([a, b]), build([a])), { ok: false, raceIds: ['b-2027'] });
    assert.deepEqual(compareSeed(build([a]), build([a, b])), { ok: false, raceIds: ['b-2027'] });
  });

  test('大会ごとの差が無くても、ほかの部分が違えば不一致とする', () => {
    const edited = build([a]).replace('-- 自動生成', '-- 手で編集');
    assert.deepEqual(compareSeed(build([a]), edited), { ok: false, raceIds: [] });
  });

  test('シードSQLが空なら不一致とする', () => {
    assert.equal(compareSeed(build([a]), '').ok, false);
  });
});

describe('generate-seed-races.js --check', () => {
  const run = (sql) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-check-'));
    try {
      const races = path.join(dir, 'races');
      const seed = path.join(dir, 'seed.sql');
      fs.mkdirSync(races);
      fs.writeFileSync(path.join(races, 'a-2027.json'), JSON.stringify(makeRace({ id: 'a-2027' })));
      fs.writeFileSync(seed, sql);
      const res = spawnSync(process.execPath, [path.join(__dirname, 'generate-seed-races.js'), '--check'], {
        encoding: 'utf-8',
        env: { ...process.env, SEED_RACES_DIR: races, SEED_OUTPUT_FILE: seed },
      });
      return { ...res, after: fs.readFileSync(seed, 'utf-8') };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };

  test('一致していれば終了コード0', () => {
    const res = run(buildSeedSql([makeRace({ id: 'a-2027' })]).sql);
    assert.equal(res.status, 0, res.stderr);
  });

  test('不一致なら終了コード1で大会IDと再生成コマンドを示し、ファイルは書き換えない', () => {
    const res = run('-- 古い内容\n');
    assert.equal(res.status, 1);
    assert.match(res.stderr, /a-2027/);
    assert.match(res.stderr, /node scripts\/generate-seed-races\.js/);
    assert.equal(res.after, '-- 古い内容\n');
  });
});
