#!/usr/bin/env node
/**
 * Cloudflare Pages デプロイ前準備スクリプト (Windows 対応)
 *
 * OpenNext は Windows でworker.jsをassets/_worker.jsに配置しないため手動で行う。
 * また Cloudflare Pages の advanced mode (_worker.js) では全リクエストが Worker 経由になるため、
 * /_next/static/ などの静的アセットを env.ASSETS 経由で配信するよう worker.js を修正する。
 * 描画が不要なリクエスト（pages.dev の転送・脆弱性スキャン）の処理も合わせて注入する。
 */

const fs = require('fs');
const path = require('path');
const { patchWorkerCode } = require('./worker-entry-guard');

const openNextDir = path.join(__dirname, '..', '.open-next');
const assetsDir = path.join(openNextDir, 'assets');
const workerSrc = path.join(openNextDir, 'worker.js');
const workerDst = path.join(openNextDir, '_worker.js');

// assets/ → .open-next/ にコピー（/_next/... 等が正しいURLで配信されるように）
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

console.log('Copying assets to .open-next root...');
copyDir(assetsDir, openNextDir);

// worker.js に入口の前処理と静的アセット配信を注入して _worker.js に保存
console.log('Patching worker.js...');
fs.writeFileSync(workerDst, patchWorkerCode(fs.readFileSync(workerSrc, 'utf-8')), 'utf-8');
console.log('Done.');
