/**
 * Worker 入口の前処理。cf-prepare.js が `_worker.js` へ埋め込む。
 *
 * SSR 1回で無料プランの CPU 上限（10ms）を超えるため、描画が不要なリクエストは
 * Next.js のハンドラを読み込む前に返す（2026-12 調査）。
 */
const { HTML_CACHE_FUNCTIONS } = require('./worker-html-cache');

/**
 * 描画せずに返せるリクエストなら Response を、通常処理に回すなら null を返す。
 *
 * ⚠️ `toString()` で `_worker.js` に埋め込むため、この関数の外にある変数を参照しないこと。
 */
function guardRequest(request) {
  const url = new URL(request.url);
  const { pathname } = url;

  // 脆弱性スキャンで使われるパス。サイトには存在しないため、404ページも描画しない。
  const isScan =
    /\/\.(?!well-known(?:\/|$))/.test(pathname) ||
    /\/wp-(?:admin|content|includes|login)/i.test(pathname) ||
    /\.(?:php\d?|aspx?|jsp|cgi)(?:\/|$)/i.test(pathname) ||
    /\.(?:sql|bak|zip|rar|7z|tgz|gz)$/i.test(pathname);
  if (isScan) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }

  // 本番の pages.dev は hashiru.run のボット対策を通らないため、正規ドメインへ寄せる。
  // stg（staging.krote-run.pages.dev）とデプロイ別URLは動作確認に使うので対象外。
  if (url.hostname === 'krote-run.pages.dev') {
    const isRead = request.method === 'GET' || request.method === 'HEAD';
    return new Response(null, {
      status: isRead ? 301 : 308,
      headers: { location: `https://hashiru.run${pathname}${url.search}` },
    });
  }

  return null;
}

/** 静的アセットを env.ASSETS 経由で配信する（advanced mode では全リクエストが Worker を通るため） */
const ASSETS_CHECK = `
        // Cloudflare Pages advanced mode: 静的アセットを env.ASSETS 経由で配信
        if (env.ASSETS) {
            const _url = new URL(request.url);
            const _p = _url.pathname;
            const isStaticAsset =
                _p.startsWith("/_next/static/") ||
                _p.startsWith("/_next/image/") ||
                _p.startsWith("/course-profiles/") ||
                _p.startsWith("/gpx/") ||
                /\\.(?:ico|png|jpg|jpeg|gif|svg|webp|woff|woff2|ttf|eot|otf|js\\.map|css\\.map)$/.test(_p);
            if (isStaticAsset) {
                const _assetResp = await env.ASSETS.fetch(request.clone());
                if (_assetResp.status !== 404) {
                    return _assetResp;
                }
            }
        }
`;

const INSERTION_POINT = 'export default {';

/**
 * OpenNext が生成した worker.js を、入口の前処理・静的アセット配信・HTMLキャッシュで包む。
 * options: { buildId, botPattern }
 */
function patchWorkerCode(workerCode, { buildId, botPattern }) {
  if (!workerCode.includes(INSERTION_POINT)) {
    throw new Error('Could not find injection point in worker.js');
  }
  // デプロイごとに変わる値が無いと、デプロイ後も古いHTMLを返し続ける
  if (!buildId) {
    throw new Error('build ID is required for the HTML cache key');
  }
  // 置換文字列中の `$` が特殊扱いされないよう、関数で渡す
  const inner = workerCode.replace(INSERTION_POINT, () => 'const _openNextWorker = {');
  return `${inner}
const _htmlCacheOptions = { buildId: ${JSON.stringify(buildId)}, botPattern: ${botPattern} };
export default {
    async fetch(request, env, ctx) {
        const _guarded = guardRequest(request);
        if (_guarded) {
            return _guarded;
        }
${ASSETS_CHECK}
        return withHtmlCache(request, ctx, _htmlCacheOptions, () => _openNextWorker.fetch(request, env, ctx));
    },
};
${[guardRequest, ...HTML_CACHE_FUNCTIONS].join('\n')}
`;
}

module.exports = { guardRequest, patchWorkerCode };
