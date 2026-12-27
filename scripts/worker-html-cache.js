/**
 * 描画済みHTMLのキャッシュ。worker-entry-guard.js が `_worker.js` へ埋め込む。
 *
 * 最も軽いページでも SSR 1回で無料プランの CPU 上限（10ms）を超えるため、
 * 一度描画したHTMLを Cache API に保存し、2回目以降は Next.js を動かさず返す（2026-12 調査）。
 *
 * 前提: ページのサーバー描画はログイン状態に依存しない（個人のデータはブラウザが /api/user/* から取得する）。
 * サーバー側で cookies() や session を読むページを追加する場合は、ここで対象から外すこと。
 *
 * ⚠️ 関数は `toString()` で埋め込むため、外にある変数を参照しないこと（このファイルの関数同士は可）。
 */
const { HTML_LIMITED_BOT_UA_RE } = require('next/dist/shared/lib/router/utils/html-bots');

/**
 * キャッシュ対象ならキー（URL文字列）を、対象外なら null を返す。
 * options: { buildId, botPattern, now? }
 */
function htmlCacheKey(request, options) {
  if (request.method !== 'GET') return null;
  const { headers } = request;
  // 画面遷移用の通信は同じURLでもHTMLを返さない
  const bypassHeaders = [
    'rsc', 'next-router-prefetch', 'next-router-state-tree', 'next-router-segment-prefetch',
    'next-action', 'authorization',
  ];
  if (bypassHeaders.some((name) => headers.has(name))) return null;

  const url = new URL(request.url);
  const [, locale, page, id] = url.pathname.split('/');
  if ((locale !== 'ja' && locale !== 'en') || page === 'mypage') return null;

  // 描画結果はクエリも含む。既知の値だけを許し、キーが無制限に増えないようにする
  let allowed = {};
  if (page === 'calendar') allowed = { year: /^\d{4}$/, month: /^(?:\d|1[01])$/ };
  else if (page === 'races' && id) allowed = { from: /^(?:races|calendar)$/ };
  const names = [...url.searchParams.keys()];
  if (new Set(names).size !== names.length) return null;
  for (const [name, value] of url.searchParams) {
    if (!Object.hasOwn(allowed, name) || !allowed[name].test(value)) return null;
  }

  // 受付状況などは日本時間の日付で決まるため、日付が変わったら描画し直す
  const now = options.now ? options.now() : Date.now();
  const today = new Date(now + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  // Next.js は一部のボットにだけ metadata を必ず <head> に入れて返す
  const variant = options.botPattern.test(headers.get('user-agent') ?? '') ? 'bot' : 'web';
  const version = encodeURIComponent(`${options.buildId}.${today}.${variant}`);
  return `${url.origin}/__html/${version}${url.pathname}${url.search}`;
}

/** 描画結果を保存する。途中で切れたHTMLを1時間返し続けないよう、末尾まで届いたものだけを対象にする */
async function storeHtml(key, response) {
  const body = await response.arrayBuffer();
  const tail = new TextDecoder().decode(body.slice(-64)).trimEnd();
  if (!tail.endsWith('</html>')) return;

  const headers = new Headers(response.headers);
  // Cache API は Set-Cookie 付き・no-store の応答を保存しない。元の値は控えておき、返すときに戻す
  headers.set('x-origin-cache-control', headers.get('cache-control') ?? '');
  headers.set('x-origin-vary', headers.get('vary') ?? '');
  headers.delete('set-cookie');
  headers.delete('vary');
  headers.set('cache-control', 'public, s-maxage=3600');
  await caches.default.put(key, new Response(body, { status: 200, headers }));
}

/** 保存したHTMLを、描画したときと同じヘッダーに戻して返す */
function restoreHtml(request, cached) {
  const headers = new Headers(cached.headers);
  for (const name of ['cache-control', 'vary']) {
    const value = headers.get(`x-origin-${name}`);
    headers.delete(`x-origin-${name}`);
    if (value) headers.set(name, value);
    else headers.delete(name);
  }
  for (const name of ['age', 'cf-cache-status', 'expires']) headers.delete(name);

  // next-intl が付ける言語Cookieは訪問者ごとに異なるため、保存せずここで付ける
  const locale = new URL(request.url).pathname.split('/')[1];
  const current = /(?:^|;\s*)NEXT_LOCALE=([^;]*)/.exec(request.headers.get('cookie') ?? '')?.[1];
  if (current !== locale) headers.append('set-cookie', `NEXT_LOCALE=${locale}; Path=/; SameSite=lax`);

  headers.set('x-html-cache', 'HIT');
  return new Response(cached.body, { status: 200, headers });
}

/** キャッシュにあればそれを返し、無ければ render() の結果を返しつつ保存する */
async function withHtmlCache(request, ctx, options, render) {
  const key = htmlCacheKey(request, options);
  if (!key) return render();

  try {
    const cached = await caches.default.match(key);
    if (cached) return restoreHtml(request, cached);
  } catch (error) {
    console.error('html cache: match failed', error);
  }

  const response = await render();
  const cacheable =
    response.status === 200 &&
    (response.headers.get('content-type') ?? '').startsWith('text/html') &&
    response.headers.getSetCookie().every((cookie) => cookie.startsWith('NEXT_LOCALE='));
  if (!cacheable) return response;

  ctx.waitUntil(
    storeHtml(key, response.clone()).catch((error) => console.error('html cache: put failed', error)),
  );
  const headers = new Headers(response.headers);
  headers.set('x-html-cache', 'MISS');
  return new Response(response.body, { status: 200, headers });
}

const HTML_CACHE_FUNCTIONS = [htmlCacheKey, storeHtml, restoreHtml, withHtmlCache];

module.exports = { htmlCacheKey, withHtmlCache, HTML_CACHE_FUNCTIONS, HTML_LIMITED_BOT_UA_RE };
