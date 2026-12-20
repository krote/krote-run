import { Link } from '@/i18n/navigation';
import { formatDate } from '@/app/[locale]/news/format-date';
import type { Announcement, Locale } from '@/lib/types';

/**
 * お知らせの一覧。本文が長いものが多いため、最新の1件だけ開き、残りは見出しだけを並べる。
 * details を使うので、閉じた本文も HTML には含まれる。
 */
export default function NewsList({ announcements, locale }: { announcements: Announcement[]; locale: Locale }) {
  const isJa = locale === 'ja';

  return (
    <ol className="bg-white rounded-[4px]" style={{ border: '1px solid var(--color-border)' }}>
      {announcements.map((a, i) => (
        <li key={a.slug} style={{ borderTop: i > 0 ? '1px solid var(--color-border-soft)' : undefined }}>
          <details open={i === 0} className="group">
            <summary className="flex items-start gap-4 px-4 sm:px-6 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
                <time
                  dateTime={a.date}
                  className="shrink-0 sm:w-36 text-xs font-mono tracking-wider"
                  style={{ color: 'var(--color-mid)' }}
                >
                  {formatDate(a.date, locale)}
                </time>
                <h2 className="font-serif text-base font-bold leading-relaxed" style={{ color: 'var(--color-ink)' }}>
                  {isJa ? a.title_ja : a.title_en}
                </h2>
              </div>
              <span
                aria-hidden="true"
                className="shrink-0 text-lg leading-none mt-0.5 transition-transform group-open:rotate-45"
                style={{ color: 'var(--color-primary)' }}
              >
                +
              </span>
            </summary>
            <div className="px-4 sm:px-6 pb-6 sm:pl-[12rem]">
              <p className="text-sm leading-7 whitespace-pre-line" style={{ color: 'var(--color-ink2)' }}>
                {isJa ? a.body_ja : a.body_en}
              </p>
              {a.link_href && (
                <Link
                  href={a.link_href}
                  className="inline-flex items-center gap-1 mt-4 text-sm font-semibold hover:underline"
                  style={{ color: 'var(--color-primary)' }}
                >
                  {(isJa ? a.link_label_ja : a.link_label_en) ?? a.link_href} →
                </Link>
              )}
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}
