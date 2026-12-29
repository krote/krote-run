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
const { DatabaseSync } = require('node:sqlite');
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

describe('generateRaceSQL: reception_type', () => {
  for (const [label, overrides] of [['null', { reception_type: null }], ['空文字', { reception_type: '' }], ['キーなし', {}]]) {
    test(`${label}なら当日受付とみなさず unknown にする`, () => {
      const sql = generateRaceSQL(makeRace(overrides));
      assert.match(sql, /'unknown'/);
      assert.doesNotMatch(sql, /'race_day'/);
    });
  }

  test('値があればそのまま使う', () => {
    const sql = generateRaceSQL(makeRace({ reception_type: 'pre_mail' }));
    assert.match(sql, /'pre_mail'/);
    assert.doesNotMatch(sql, /'unknown'/);
  });
});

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
    assert.match(sql, /DELETE FROM checkpoints WHERE race_id = 'test-marathon-2027';/);
    assert.match(sql, /DELETE FROM race_course_highlights WHERE race_id = 'test-marathon-2027';/);
  });
});

/**
 * 利用者の登録から参照される表だけを持つDB。生成したSQLのうち、これらの表に関わる文だけを流す。
 */
function createSeedDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE races (id TEXT PRIMARY KEY);
    CREATE TABLE race_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT, race_id TEXT NOT NULL REFERENCES races(id) ON DELETE CASCADE,
      distance_type TEXT NOT NULL, distance_km REAL NOT NULL, time_limit_minutes INTEGER, start_time TEXT, capacity INTEGER,
      entry_fee INTEGER, entry_fee_u25 INTEGER, name_ja TEXT, name_en TEXT, description_ja TEXT, description_en TEXT,
      eligibility_ja TEXT, eligibility_en TEXT, course_gpx_file TEXT, waves TEXT, sort_order INTEGER);
    CREATE TABLE race_entry_periods (
      id INTEGER PRIMARY KEY AUTOINCREMENT, race_id TEXT NOT NULL REFERENCES races(id) ON DELETE CASCADE,
      category_id INTEGER REFERENCES race_categories(id) ON DELETE CASCADE,
      label_ja TEXT NOT NULL, label_en TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT, entry_fee INTEGER,
      sort_order INTEGER, closed_early INTEGER);
    CREATE TABLE race_course_highlights (
      id INTEGER PRIMARY KEY AUTOINCREMENT, race_id TEXT NOT NULL, category_id INTEGER REFERENCES race_categories(id) ON DELETE CASCADE,
      km REAL, name_ja TEXT NOT NULL, name_en TEXT, note_ja TEXT, note_en TEXT, sort_order INTEGER);
    CREATE TABLE user_races (id TEXT PRIMARY KEY, planning_category_id INTEGER REFERENCES race_categories(id) ON DELETE SET NULL);
    INSERT INTO races VALUES ('test-marathon-2027'), ('other-2027');
  `);
  const tables = /^(DELETE FROM|INSERT OR REPLACE INTO|INSERT INTO|UPDATE) (race_categories|race_entry_periods|race_course_highlights)\b/;
  return {
    seed(race) {
      const statements = generateRaceSQL(makeRace(race)).split(/\n(?=DELETE |INSERT |UPDATE )/).filter((s) => tables.test(s));
      db.exec(statements.join('\n'));
    },
    exec: (sql) => db.exec(sql),
    all: (sql) => db.prepare(sql).all().map((row) => ({ ...row })),
    ids: (table, column) => Object.fromEntries(
      db.prepare(`SELECT id, ${column} AS k FROM ${table} WHERE race_id = 'test-marathon-2027' ORDER BY sort_order`).all().map((r) => [r.k, r.id])
    ),
  };
}

describe('generateRaceSQL: race_categories は再投入してもIDを保つ', () => {
  const full = { distance_type: 'full', distance_km: 42.195, name_ja: 'フル', entry_fee: 10000 };
  const half = { distance_type: 'half', distance_km: 21.0975, name_ja: 'ハーフ', entry_fee: 6000 };
  const run = { distance_type: 'other', distance_km: 3, name_ja: "Runner's 3km", entry_fee: 1000 };

  test('同じ内容を再投入しても、IDと利用者が選んだ種目が残る', () => {
    const db = createSeedDb();
    db.seed({ categories: [full, half] });
    const before = db.ids('race_categories', 'name_ja');
    db.exec(`INSERT INTO user_races VALUES ('u1', ${before['ハーフ']})`);
    db.seed({ categories: [full, half] });
    assert.deepEqual(db.ids('race_categories', 'name_ja'), before);
    assert.deepEqual(db.all('SELECT planning_category_id AS c FROM user_races'), [{ c: before['ハーフ'] }]);
  });

  test('参加費の変更・並べ替え・追加・削除を反映し、残る種目のIDは変わらない', () => {
    const db = createSeedDb();
    db.seed({ categories: [full, half] });
    const before = db.ids('race_categories', 'name_ja');
    db.exec(`INSERT INTO user_races VALUES ('keep', ${before['ハーフ']}), ('gone', ${before['フル']})`);
    db.seed({ categories: [run, { ...half, entry_fee: 7000, description_ja: "It's new" }] });
    assert.deepEqual(
      db.all('SELECT name_ja, entry_fee, description_ja, sort_order FROM race_categories ORDER BY sort_order'),
      [
        { name_ja: "Runner's 3km", entry_fee: 1000, description_ja: null, sort_order: 0 },
        { name_ja: 'ハーフ', entry_fee: 7000, description_ja: "It's new", sort_order: 1 },
      ]
    );
    assert.equal(db.ids('race_categories', 'name_ja')['ハーフ'], before['ハーフ']);
    assert.deepEqual(db.all('SELECT id, planning_category_id AS c FROM user_races ORDER BY id'), [
      { id: 'gone', c: null }, { id: 'keep', c: before['ハーフ'] },
    ]);
  });

  test('種目名が無くてもIDを保ち、行が増えない', () => {
    const db = createSeedDb();
    const noName = { distance_type: 'full', distance_km: 42.195, name_ja: null };
    db.seed({ categories: [noName] });
    const before = db.all('SELECT id FROM race_categories');
    db.seed({ categories: [noName] });
    assert.deepEqual(db.all('SELECT id FROM race_categories'), before);
  });

  test('種目がすべて無くなれば全行を消し、ほかの大会には触れない', () => {
    const db = createSeedDb();
    db.seed({ categories: [full] });
    db.seed({ id: 'other-2027', categories: [full] });
    db.seed({ categories: [] });
    assert.deepEqual(db.all('SELECT race_id FROM race_categories'), [{ race_id: 'other-2027' }]);
  });

  test('同じ距離区分の種目が複数あっても、見どころを正しい種目に付ける', () => {
    const db = createSeedDb();
    const a = { distance_type: 'other', distance_km: 9, name_ja: 'A', course_highlights: [{ km: 1, name_ja: 'Aの見どころ' }] };
    const b = { distance_type: 'other', distance_km: 5, name_ja: 'B', course_highlights: [{ km: 2, name_ja: 'Bの見どころ' }] };
    db.seed({ categories: [a, b] });
    db.seed({ categories: [b, a] });
    assert.deepEqual(
      db.all('SELECT h.name_ja AS h, c.name_ja AS c FROM race_course_highlights h JOIN race_categories c ON c.id = h.category_id ORDER BY h.name_ja'),
      [{ h: 'Aの見どころ', c: 'A' }, { h: 'Bの見どころ', c: 'B' }]
    );
  });

  test('区別できない種目があれば、片方を失う前にエラーで止める', () => {
    assert.throws(() => generateRaceSQL(makeRace({ categories: [full, { ...full, entry_fee: 1 }] })), /test-marathon-2027.*race_categories/);
  });
});

describe('generateRaceSQL: race_entry_periods は再投入してもIDを保つ', () => {
  const general = { label_ja: '一般エントリー', label_en: 'General Entry', start_date: '2026-06-01', end_date: '2026-08-31', entry_fee: null };
  const late = { label_ja: '追加エントリー', label_en: 'Late Entry', start_date: '2026-09-10', end_date: null, entry_fee: 9000 };

  test('日程と途中終了の変更・追加・削除を反映し、残る期間のIDは変わらない', () => {
    const db = createSeedDb();
    db.seed({ entry_periods: [general] });
    const before = db.ids('race_entry_periods', 'label_ja');
    assert.deepEqual(db.all('SELECT closed_early FROM race_entry_periods'), [{ closed_early: 0 }]);

    db.seed({ entry_periods: [late, { ...general, end_date: '2026-09-05', closed_early: true }] });
    assert.deepEqual(
      db.all('SELECT label_ja, end_date, entry_fee, sort_order, closed_early FROM race_entry_periods ORDER BY sort_order'),
      [
        { label_ja: '追加エントリー', end_date: null, entry_fee: 9000, sort_order: 0, closed_early: 0 },
        { label_ja: '一般エントリー', end_date: '2026-09-05', entry_fee: null, sort_order: 1, closed_early: 1 },
      ]
    );
    assert.equal(db.ids('race_entry_periods', 'label_ja')['一般エントリー'], before['一般エントリー']);

    db.seed({ entry_periods: [general] });
    assert.deepEqual(db.ids('race_entry_periods', 'label_ja'), before);
  });

  test('同じ名前の期間があればエラーで止める', () => {
    assert.throws(() => generateRaceSQL(makeRace({ entry_periods: [general, { ...late, label_ja: general.label_ja }] })), /test-marathon-2027.*race_entry_periods/);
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
