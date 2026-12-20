import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import NewsList from '@/components/news/NewsList';
import { getAnnouncements } from '@/lib/announcements';
import { OG_IMAGE } from '@/lib/seo';
import type { Locale } from '@/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'news' });
  const isJa = locale !== 'en';
  const description = isJa
    ? 'HASHIRUの新機能・アップデートのお知らせ一覧です。'
    : 'Announcements about new features and updates on HASHIRU.';
  const url = `https://hashiru.run/${locale}/news`;

  return {
    title: t('title'),
    description,
    alternates: {
      canonical: url,
      languages: {
        ja: 'https://hashiru.run/ja/news',
        en: 'https://hashiru.run/en/news',
      },
    },
    openGraph: {
      type: 'website',
      title: t('title'),
      description,
      url,
      siteName: 'HASHIRU',
      images: [OG_IMAGE],
    },
  };
}

export default async function NewsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  const t = await getTranslations({ locale, namespace: 'news' });
  const announcements = getAnnouncements();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      <div className="mb-7">
        <p
          className="text-xs font-semibold tracking-[0.2em] uppercase mb-3"
          style={{ color: 'var(--color-primary)' }}
        >
          {t('eyebrow')}
        </p>
        <h1 className="font-serif text-4xl font-bold" style={{ color: 'var(--color-ink)' }}>
          {t('title')}
        </h1>
      </div>

      {announcements.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--color-mid)' }}>
          {t('empty')}
        </p>
      ) : (
        <NewsList announcements={announcements} locale={locale} />
      )}
    </div>
  );
}
