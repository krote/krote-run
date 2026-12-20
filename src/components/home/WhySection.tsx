import { useTranslations } from 'next-intl';

// ─── Why Japan ──────────────────────────────────────
export default function WhySection() {
  const t = useTranslations('home.why');

  const items = [
    { kanji: '桜', en: 'SAKURA · SPRING',   titleKey: 'item1Title' as const, descKey: 'item1Desc' as const },
    { kanji: '声', en: 'CHEER · OMOTENASHI', titleKey: 'item2Title' as const, descKey: 'item2Desc' as const },
    { kanji: '路', en: 'COURSE · DIVERSITY', titleKey: 'item3Title' as const, descKey: 'item3Desc' as const },
    { kanji: '印', en: 'FINISH · TROPHY',    titleKey: 'item4Title' as const, descKey: 'item4Desc' as const },
  ];

  return (
    <section className="px-5 sm:px-10 py-12 lg:py-[72px]" style={{ background: 'var(--color-ink)', color: '#fff' }}>
      <div
        data-testid="why-grid"
        className="max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-10 lg:gap-14 items-start"
      >
        {/* 左: 見出し */}
        <div className="max-w-xl lg:max-w-[340px]">
          <p
            className="flex items-center gap-3 mb-5"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              letterSpacing: '0.28em',
              textTransform: 'uppercase',
              color: 'var(--color-asagi)',
            }}
          >
            <span style={{ display: 'inline-block', width: 18, height: 1, background: 'var(--color-asagi)' }} />
            {t('eyebrow')}
          </p>
          <h2
            className="font-serif font-semibold leading-[1.15] mb-5"
            style={{ fontSize: '2.25rem', color: '#fff' }}
          >
            {t('title')}<br />
            <em style={{ fontStyle: 'italic', fontWeight: 500, color: '#f0c4bb' }}>{t('titleEm')}</em>
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.85 }}>
            {t('body')}
          </p>
        </div>

        {/* 右: 2×2グリッド */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2"
          style={{ borderTop: '1px solid rgba(255,255,255,0.10)' }}
        >
          {items.map((it, i) => (
            <div
              key={i}
              className="flex items-start gap-5 py-6 sm:p-7 border-white/10 border-b sm:odd:border-r"
            >
              <div
                className="flex items-center justify-center shrink-0 font-serif font-bold"
                style={{
                  width: 56, height: 56,
                  border: '1px solid rgba(255,255,255,0.20)',
                  fontSize: '1.75rem',
                  color: '#f0c4bb',
                }}
              >
                {it.kanji}
              </div>
              <div>
                <p
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.62rem',
                    letterSpacing: '0.2em',
                    color: 'rgba(255,255,255,0.4)',
                    marginBottom: 4,
                  }}
                >
                  {`0${i + 1} · ${it.en}`}
                </p>
                <h3
                  className="font-serif font-semibold mb-2"
                  style={{ fontSize: '1.05rem', color: '#fff', lineHeight: 1.3 }}
                >
                  {t(it.titleKey)}
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.60)', lineHeight: 1.85 }}>
                  {t(it.descKey)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
