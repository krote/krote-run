const { test, describe, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { htmlCacheKey, withHtmlCache, HTML_LIMITED_BOT_UA_RE } = require('./worker-html-cache');

const NOW = Date.parse('2026-12-23T03:00:00Z');
const OPTIONS = { buildId: 'build1', botPattern: HTML_LIMITED_BOT_UA_RE, now: () => NOW };
const ORIGIN = 'https://hashiru.run';
const keyOf = (path, init, options = {}) =>
  htmlCacheKey(new Request(new URL(path, ORIGIN), init), { ...OPTIONS, ...options });

describe('htmlCacheKey: キャッシュ対象の判定', () => {
  test('公開ページのGETは対象', () => {
    for (const p of [
      '/ja', '/en', '/ja/races', '/ja/about', '/ja/races/nagano-marathon-2027',
      '/ja/races/nagano-marathon-2027?from=races', '/en/races/x?from=calendar',
      '/ja/calendar', '/ja/calendar?year=2027&month=3',
    ]) {
      assert.ok(keyOf(p), p);
    }
  });

  test('個人用ページ・API・ロケール無しのパスは対象外', () => {
    for (const p of [
      '/', '/races', '/ja/mypage', '/en/mypage/gear', '/api/races/index', '/api/user/gear',
      '/sitemap.xml', '/robots.txt', '/jam', '/_next/image?url=x',
    ]) {
      assert.equal(keyOf(p), null, p);
    }
  });

  test('想定外のクエリが付いたURLは対象外（描画結果に影響しうるうえ、キーが無制限に増える）', () => {
    for (const p of [
      '/ja/races?q=tokyo', '/ja/about?utm_source=x', '/ja?x=1', '/ja/races/x?from=evil',
      '/ja/races/x?from=races&from=calendar', '/ja/calendar?year=abc', '/ja/calendar?month=99&year=2026',
      '/ja/calendar?from=races',
    ]) {
      assert.equal(keyOf(p), null, p);
    }
  });

  test('GET以外・画面遷移用のRSC通信・認証付きリクエストは対象外', () => {
    assert.equal(keyOf('/ja', { method: 'POST' }), null);
    assert.equal(keyOf('/ja', { method: 'HEAD' }), null);
    for (const h of ['rsc', 'next-router-prefetch', 'next-router-state-tree', 'next-router-segment-prefetch', 'next-action', 'authorization']) {
      assert.equal(keyOf('/ja', { headers: { [h]: '1' } }), null, h);
    }
  });
});

describe('htmlCacheKey: キーの分離', () => {
  test('同じ条件なら同じキー、パス・クエリ・ホスト・ビルドが違えば別キー', () => {
    const base = keyOf('/ja/calendar?year=2027&month=3');
    assert.equal(keyOf('/ja/calendar?year=2027&month=3'), base);
    assert.notEqual(keyOf('/en/calendar?year=2027&month=3'), base);
    assert.notEqual(keyOf('/ja/calendar?year=2027&month=4'), base);
    assert.notEqual(keyOf('/ja/calendar?year=2027&month=3', undefined, { buildId: 'build2' }), base);
    assert.notEqual(keyOf('https://staging.krote-run.pages.dev/ja/calendar?year=2027&month=3'), base);
  });

  test('日本時間の0時で切り替わる', () => {
    const at = (iso) => keyOf('/ja', undefined, { now: () => Date.parse(iso) });
    assert.equal(at('2026-12-22T15:00:00Z'), at('2026-12-23T14:59:59Z'));
    assert.notEqual(at('2026-12-23T14:59:59Z'), at('2026-12-23T15:00:00Z'));
  });

  test('metadataの出力位置が変わるボットは別キー', () => {
    const ua = (v) => keyOf('/ja', { headers: { 'user-agent': v } });
    assert.equal(ua('Mozilla/5.0 Chrome/130'), keyOf('/ja'));
    assert.notEqual(ua('Twitterbot/1.0'), keyOf('/ja'));
    assert.equal(ua('Twitterbot/1.0'), ua('Slackbot 1.0'));
  });
});

describe('withHtmlCache', () => {
  const store = new Map();
  let renders;
  let pending;
  let original;
  const ctx = { waitUntil: (p) => pending.push(p) };
  const HTML = '<html><body>ok</body></html>';
  const NO_STORE = 'private, no-cache, no-store, max-age=0, must-revalidate';

  const page = (body = HTML, init = {}) => () => {
    renders += 1;
    return new Response(body, {
      status: init.status ?? 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': NO_STORE,
        vary: 'rsc, next-router-state-tree',
        link: '<https://hashiru.run/en>; rel="alternate"; hreflang="en"',
        'set-cookie': 'NEXT_LOCALE=ja; Path=/; SameSite=lax',
        ...init.headers,
      },
    });
  };
  const get = async (render = page(), path = '/ja', init) => {
    const res = await withHtmlCache(new Request(new URL(path, ORIGIN), init), ctx, OPTIONS, render);
    const text = await res.text();
    await Promise.all(pending);
    return { res, text };
  };

  beforeEach(() => {
    store.clear();
    renders = 0;
    pending = [];
    original = globalThis.caches;
    globalThis.caches = {
      default: {
        match: async (key) => store.get(key)?.clone(),
        // 本物の Cache API と同じく Set-Cookie 付き・no-store は保存されない
        put: async (key, res) => {
          if (res.headers.has('set-cookie') || /no-store|private/.test(res.headers.get('cache-control') ?? '')) return;
          store.set(key, new Response(await res.arrayBuffer(), res));
        },
      },
    };
  });
  afterEach(() => { globalThis.caches = original; });

  test('2回目は描画せず同じ内容を返す', async () => {
    const first = await get();
    const second = await get();
    assert.equal(renders, 1);
    assert.equal(second.text, HTML);
    assert.equal(first.res.headers.get('x-html-cache'), 'MISS');
    assert.equal(second.res.headers.get('x-html-cache'), 'HIT');
  });

  test('保存期間は1時間', async () => {
    await get();
    assert.equal([...store.values()][0].headers.get('cache-control'), 'public, s-maxage=3600');
  });

  test('キャッシュから返すときもヘッダーは描画時と同じ', async () => {
    const { res: miss } = await get();
    const { res: hit } = await get();
    for (const h of ['cache-control', 'vary', 'link', 'content-type', 'set-cookie']) {
      assert.equal(hit.headers.get(h), miss.headers.get(h), h);
    }
    assert.deepEqual([...hit.headers.keys()].sort(), [...miss.headers.keys()].sort());
  });

  test('言語Cookieは要求ごとに付け直し、一致していれば付けない', async () => {
    await get();
    const cookie = async (value) => (await get(page(), '/ja', { headers: { cookie: value } })).res.headers.get('set-cookie');
    assert.equal(await cookie('a=1; NEXT_LOCALE=en'), 'NEXT_LOCALE=ja; Path=/; SameSite=lax');
    assert.equal(await cookie('a=1; NEXT_LOCALE=ja'), null);
    assert.equal(renders, 1);
  });

  test('言語以外のCookieを発行する応答は保存しない', async () => {
    const render = page(HTML, { headers: { 'set-cookie': 'session=secret' } });
    await get(render);
    await get(render);
    assert.equal(renders, 2);
  });

  test('200以外・HTML以外は保存しない', async () => {
    for (const init of [{ status: 404 }, { status: 500 }, { headers: { 'content-type': 'text/x-component' } }]) {
      await get(page(HTML, init));
    }
    assert.equal(store.size, 0);
  });

  test('途中で切れたHTMLは保存しない', async () => {
    await get(page('<html><body>途中'));
    assert.equal(store.size, 0);
  });

  test('対象外のリクエストは素通しする', async () => {
    const { res } = await get(page(), '/ja/mypage');
    assert.equal(res.headers.get('x-html-cache'), null);
    assert.equal(store.size, 0);
  });

  test('キャッシュの読み書きに失敗しても描画結果を返す', async () => {
    globalThis.caches = { default: {
      match: async () => { throw new Error('match'); },
      put: async () => { throw new Error('put'); },
    } };
    assert.equal((await get()).text, HTML);
  });
});
