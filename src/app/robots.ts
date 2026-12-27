import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '@/lib/seo';

/**
 * robots.txt
 *
 * - カレンダーの `?year=&month=` は前月・翌月リンクで無限に辿れるため、クローラーに禁止させる。
 *   SSR 1回ごとに Workers の CPU を消費し、無料プランの CPU 制限超過の原因になっていた（2026-11 調査）。
 * - 大会詳細を短時間に大量に巡回し、CPU 制限超過の主因になったボットは全体を禁止する（2026-12 調査）。
 *   SERankingBacklinksBot は SEO ツールの被リンク調査、ShapBot は AI 向け検索 API（Parallel）の収集用で、
 *   Google・Bing の検索には影響しない。どちらも robots.txt での制御を公式に案内している。
 * - 動的データに依存しないので静的生成され、リクエストごとの SSR は発生しない。
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/*/calendar?'],
      },
      {
        userAgent: ['SERankingBacklinksBot', 'ShapBot'],
        disallow: '/',
      },
    ],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
