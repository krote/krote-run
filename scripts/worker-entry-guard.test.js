const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { guardRequest, patchWorkerCode } = require('./worker-entry-guard');

const run = (url, init) => guardRequest(new Request(url, init));

describe('guardRequest: 本番 pages.dev の転送', () => {
  test('パスとクエリを保って hashiru.run へ301転送する', () => {
    const res = run('https://krote-run.pages.dev/ja/races?q=a%20b&month=3');
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://hashiru.run/ja/races?q=a%20b&month=3');
  });

  test('GET/HEAD 以外はメソッドを保つ308で転送する', () => {
    assert.equal(run('https://krote-run.pages.dev/api/user/gear', { method: 'POST' }).status, 308);
    assert.equal(run('https://krote-run.pages.dev/ja', { method: 'HEAD' }).status, 301);
  });

  test('// で始まるパスでも転送先のホストは変わらない', () => {
    const res = run('https://krote-run.pages.dev//evil.example/x');
    assert.equal(new URL(res.headers.get('location')).host, 'hashiru.run');
  });

  test('hashiru.run・stg・ローカルは転送しない', () => {
    for (const origin of [
      'https://hashiru.run',
      'https://staging.krote-run.pages.dev',
      'https://db47291.krote-run.pages.dev',
      'http://localhost:8788',
    ]) {
      assert.equal(run(`${origin}/ja`), null, origin);
    }
  });
});

describe('guardRequest: 脆弱性スキャン用パスの即404', () => {
  test('スキャンで使われるパスは404を返す', () => {
    for (const p of [
      '/.env', '/.env.staging', '/api/.env', '/.git/config', '/.pypirc',
      '/wp-login.php', '/WP-LOGIN.PHP', '/xmlrpc.php', '/index.php/foo',
      '/wp-admin/install.php?step=1', '/wp-admin/', '/ja/wp-content/x',
      '/backups.tar.gz', '/backup.zip', '/db/dump.sql',
    ]) {
      assert.equal(run(`https://hashiru.run${p}`)?.status, 404, p);
    }
  });

  test('pages.dev へのスキャンも転送せず404を返す', () => {
    assert.equal(run('https://krote-run.pages.dev/.env').status, 404);
  });

  test('サイトで使うパスは通す', () => {
    for (const p of [
      '/', '/ja', '/en/races', '/ja/races/nagano-marathon-2027', '/ja/races?q=.env',
      '/robots.txt', '/sitemap.xml', '/favicon.ico', '/og-default.png',
      '/api/auth/get-session', '/api/auth/callback/google?code=a.php',
      '/_next/static/chunks/app/%5Blocale%5D/layout-4677634b23756294.js',
      '/course-profiles/nagano-marathon-2026.json', '/gpx/nagano-marathon-2026.gpx',
      '/.well-known/security.txt', '/ja/wp-running-2027',
    ]) {
      assert.equal(run(`https://hashiru.run${p}`), null, p);
    }
  });
});

describe('patchWorkerCode', () => {
  const worker = `export default {
    async fetch(request, env, ctx) {
        return runWithCloudflareRequestContext(request, env, ctx, async () => {
            env.renders += 1;
            return new Response("<html>ssr</html>", { headers: { "content-type": "text/html" } });
        });
    },
};
function runWithCloudflareRequestContext(request, env, ctx, fn) { return fn(); }
`;
  const OPTIONS = { buildId: 'build1', botPattern: /Twitterbot/i };
  const load = async (code) =>
    (await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)).default;

  test('生成したWorkerで転送・404・アセット配信・SSRがこの順に働く', async () => {
    const mod = await load(patchWorkerCode(worker, OPTIONS));
    const calls = [];
    const env = {
      renders: 0,
      ASSETS: { fetch: async (r) => { calls.push(new URL(r.url).pathname); return new Response('asset'); } },
    };
    const get = (url) => mod.fetch(new Request(url), env, { waitUntil() {} });

    assert.equal((await get('https://krote-run.pages.dev/og-default.png')).status, 301);
    assert.equal((await get('https://hashiru.run/.env')).status, 404);
    assert.deepEqual(calls, []);
    assert.equal(await (await get('https://hashiru.run/og-default.png')).text(), 'asset');
    assert.equal(await (await get('https://hashiru.run/ja/mypage')).text(), '<html>ssr</html>');
  });

  test('生成したWorkerで2回目のHTMLはキャッシュから返る', async (t) => {
    const store = new Map();
    const original = globalThis.caches;
    t.after(() => { globalThis.caches = original; });
    globalThis.caches = { default: {
      match: async (k) => store.get(k)?.clone(),
      put: async (k, r) => { store.set(k, new Response(await r.arrayBuffer(), r)); },
    } };
    const mod = await load(patchWorkerCode(worker, OPTIONS));
    const env = { renders: 0 };
    const pending = [];
    for (let i = 0; i < 2; i += 1) {
      const res = await mod.fetch(new Request('https://hashiru.run/ja'), env, { waitUntil: (p) => pending.push(p) });
      assert.equal(await res.text(), '<html>ssr</html>');
      await Promise.all(pending);
    }
    assert.equal(env.renders, 1);
    assert.ok([...store.keys()][0].includes('build1'));
  });

  test('注入箇所が見つからなければ例外を投げる', () => {
    assert.throws(() => patchWorkerCode('const x = {}', OPTIONS), /injection point/);
  });

  test('ビルドIDが無ければ例外を投げる（デプロイ後も古いHTMLを返し続けるため）', () => {
    assert.throws(() => patchWorkerCode(worker, { ...OPTIONS, buildId: '' }), /build ID/);
  });
});
