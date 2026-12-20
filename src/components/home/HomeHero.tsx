import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { linkPrefetch } from '@/lib/nav-prefetch';

// ─── キャプションバー ────────────────────────────────
function CaptionBar({ raceCount }: { raceCount: number }) {
  const t = useTranslations('home.hero');
  return (
    <div
      className="flex justify-between items-center gap-4 px-5 sm:px-10 py-3 whitespace-nowrap"
      style={{
        borderBottom: '1px solid var(--color-border-soft)',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.68rem',
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        color: 'var(--color-mid)',
      }}
    >
      <span className="hidden sm:inline">HASHIRU &nbsp;/&nbsp; 走</span>
      <span>2026 Season &nbsp;·&nbsp; {t('captionRaces', { count: raceCount.toLocaleString() })}</span>
    </div>
  );
}

// ─── Hero ────────────────────────────────────────────
export default function HomeHero({ raceCount, openEntryCount }: { raceCount: number; openEntryCount: number }) {
  const t = useTranslations('home.hero');
  const tMeta = useTranslations('home.meta');

  const stats = [
    { num: raceCount.toLocaleString(), label: tMeta('racesLabel'), sub: 'races' },
    { num: openEntryCount.toLocaleString(), label: tMeta('entryOpenLabel'), sub: 'open entry' },
    { num: '47',  label: tMeta('prefLabel'), sub: 'pref.' },
  ];

  return (
    <section
      style={{
        background: 'var(--color-cream)',
        borderBottom: '1px solid var(--color-border-soft)',
      }}
    >
      <CaptionBar raceCount={raceCount} />

      <div
        data-testid="hero-grid"
        className="max-w-[1120px] mx-auto px-5 sm:px-10 py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-8 lg:gap-10"
      >
        {/* 左: 英文見出し + CTA */}
        <div>
          <p
            className="flex items-center gap-3 mb-5"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              letterSpacing: '0.28em',
              textTransform: 'uppercase',
              color: 'var(--color-primary)',
            }}
          >
            <span style={{ display: 'inline-block', width: 18, height: 1, background: 'var(--color-primary)' }} />
            Marathons of Japan
          </p>
          <h1
            className="font-serif font-semibold leading-[1.08] mb-6"
            style={{ fontSize: 'clamp(2.4rem, 4vw, 3.5rem)', color: 'var(--color-ink)', letterSpacing: '-0.01em' }}
          >
            {t('titleLine1')}<br />
            <em style={{ fontStyle: 'italic', fontWeight: 500, color: 'var(--color-primary)' }}>
              {t('titleEm')}
            </em>
          </h1>
          <p
            className="mb-8 leading-[1.85]"
            style={{ fontSize: '0.88rem', color: 'var(--color-mid)', maxWidth: 380 }}
          >
            {t('subtitle')}
          </p>
          <div className="flex gap-3 flex-wrap">
            <Link
              href="/races"
              prefetch={linkPrefetch('/races')}
              className="no-underline inline-block px-5 py-3 text-sm font-semibold rounded-[2px] transition-colors"
              style={{ background: 'var(--color-ink)', color: '#fff', letterSpacing: '0.06em' }}
            >
              {t('findRaces')}
            </Link>
            <Link
              href="/guide"
              className="no-underline inline-block px-5 py-3 text-sm font-semibold rounded-[2px] transition-colors"
              style={{ border: '1px solid var(--color-border)', color: 'var(--color-ink)', letterSpacing: '0.06em' }}
            >
              {t('guideLink')}
            </Link>
          </div>
        </div>

        {/* 中央: 「走」（狭い幅ではヘッダーのロゴと重複するため出さない） */}
        <div className="hidden lg:flex flex-col items-center gap-3 px-2">
          <span
            className="font-serif font-bold leading-none select-none"
            style={{ fontSize: 'clamp(5rem, 9vw, 8rem)', color: 'var(--color-primary)' }}
          >
            走
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.6rem',
              letterSpacing: '0.4em',
              textTransform: 'uppercase',
              color: 'var(--color-light)',
            }}
          >
            HA · SHI · RU
          </span>
        </div>

        {/* 右: 和文 + 統計数値 */}
        <div className="flex flex-col lg:items-end gap-5">
          <div
            className="hidden lg:flex flex-col items-end gap-1 pr-5"
            style={{ borderRight: '2px solid var(--color-primary)' }}
          >
            <span
              className="font-serif"
              style={{ fontSize: '0.82rem', letterSpacing: '0.25em', color: 'var(--color-primary)' }}
            >
              {t('tagline')}
            </span>
          </div>

          <div
            className="grid grid-cols-3 gap-3 pt-5 border-t lg:flex lg:flex-col lg:items-end lg:gap-2 lg:pt-0 lg:border-t-0"
            style={{ borderColor: 'var(--color-border)' }}
          >
            {stats.map((s) => (
              <div key={s.sub} className="flex flex-col-reverse gap-1.5 lg:flex-row lg:items-baseline lg:gap-3">
                <span
                  className="hidden lg:inline text-right min-w-14"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.62rem',
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                    color: 'var(--color-light)',
                  }}
                >
                  {s.sub}
                </span>
                <span
                  className="font-serif lg:text-right lg:min-w-14"
                  style={{ fontSize: '0.72rem', color: 'var(--color-mid)' }}
                >
                  {s.label}
                </span>
                <span
                  className="font-serif font-semibold tabular-nums lg:text-right lg:min-w-20"
                  style={{ fontSize: 'clamp(1.6rem, 2.5vw, 2.2rem)', color: 'var(--color-ink)', lineHeight: 1 }}
                >
                  {s.num}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
