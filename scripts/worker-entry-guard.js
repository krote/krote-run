/**
 * Worker 入口の前処理。cf-prepare.js が `_worker.js` へ埋め込む。
 *
 * SSR 1回で無料プランの CPU 上限（10ms）を超えるため、描画が不要なリクエストは
 * Next.js のハンドラを読み込む前に返す（2026-12 調査）。
 */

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

const INSERTION_POINT = '        return runWithCloudflareRequestContext(request, env, ctx, async () => {';

/** OpenNext が生成した worker.js に、入口の前処理と静的アセット配信を注入する */
function patchWorkerCode(workerCode) {
  if (!workerCode.includes(INSERTION_POINT)) {
    throw new Error('Could not find injection point in worker.js');
  }
  const guardCall = `
        const _guarded = guardRequest(request);
        if (_guarded) {
            return _guarded;
        }
`;
  // 置換文字列中の `$` が特殊扱いされないよう、関数で渡す
  const patched = workerCode.replace(
    INSERTION_POINT,
    () => `${guardCall}${ASSETS_CHECK}\n${INSERTION_POINT}`,
  );
  return `${patched}\n${guardRequest.toString()}\n`;
}

module.exports = { guardRequest, patchWorkerCode, INSERTION_POINT };
