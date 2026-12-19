import { Fragment } from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { getRaceById, getGiftCategories, getRaceGearStats } from '@/lib/data';
import { formatDate, formatCurrency, formatDistanceShort, getEntryState, getMainCategory, getRaceName, getCategoryLabel, getTodayJST } from '@/lib/utils';
import { buildRaceJsonLd } from '@/lib/structured-data';
import { buildRaceMetadata } from '@/lib/seo';
import { getDetailSections, type DetailSectionId } from '@/lib/race-detail-sections';
import { toSeriesId, getSeriesById, getSeriesRaces } from '@/lib/data';
import { Link } from '@/i18n/navigation';
import type { Locale, NearbySpotType } from '@/lib/types';
import CourseProfileSection from '@/components/course/CourseProfileSection';
import RaceBreadcrumb from '@/components/races/RaceBreadcrumb';
import RaceRegistrationButtons from '@/components/races/RaceRegistrationButtons';
import DetailHeader from '@/components/races/detail/DetailHeader';
import AnchorBar from '@/components/races/detail/AnchorBar';
import OverviewSection from '@/components/races/detail/OverviewSection';
import EntrySection from '@/components/races/detail/EntrySection';
import LastEditionSection from '@/components/races/detail/LastEditionSection';
import GallerySection from '@/components/races/detail/GallerySection';
import GearStatsSection from '@/components/races/detail/GearStatsSection';
import TravelStatusSection from '@/components/races/detail/TravelStatusSection';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const race = await getRaceById(id);
  if (!race) return {};
  return buildRaceMetadata(race, locale as Locale);
}

const NEARBY_TYPE: Record<NearbySpotType, { en: string; mark: string }> = {
  '観光地': { en: 'Sightseeing', mark: '観' },
  '温泉': { en: 'Hot Spring', mark: '湯' },
  'グルメ': { en: 'Gourmet', mark: '食' },
  '宿泊': { en: 'Stay', mark: '宿' },
};

/** 漢字一文字の印。絵文字の代わりにサイトのモチーフ（漢字）で種別を示す */
function KanjiMark({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex items-center justify-center shrink-0 w-8 h-8 font-serif text-sm font-bold rounded-[2px]"
      style={{ border: '1px solid var(--color-border)', background: 'var(--color-paper-warm)', color: 'var(--color-primary)' }}
    >
      {children}
    </span>
  );
}

function SectionHeading({ num, title, subtitle }: { num: string; title: string; subtitle?: string }) {
  return (
    <div className="flex items-baseline gap-3 mb-6">
      <span
        className="text-[0.65rem] font-mono tracking-wider shrink-0"
        style={{ color: 'var(--color-primary)' }}
      >
        {num}
      </span>
      <h2 className="text-xl font-bold" style={{ color: 'var(--color-ink)' }}>
        {title}
      </h2>
      {subtitle && (
        <span className="text-sm italic hidden sm:inline" style={{ color: 'var(--color-mid)' }}>
          — {subtitle}
        </span>
      )}
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[4px] p-5 ${className}`}
      style={{ background: 'white', border: '1px solid var(--color-border)' }}
    >
      {children}
    </div>
  );
}

export default async function RaceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { locale: rawLocale, id } = await params;
  const sp = await searchParams;
  const from = sp.from ?? null;
  const locale = rawLocale as Locale;
  const seriesId = toSeriesId(id);
  const [race, giftCategories, t, tGear, tPerf, series, seriesRaces, gearStats] = await Promise.all([
    getRaceById(id),
    getGiftCategories(),
    getTranslations({ locale, namespace: 'races.detail' }),
    getTranslations({ locale, namespace: 'gear' }),
    getTranslations({ locale }),
    getSeriesById(seriesId),
    getSeriesRaces(seriesId, id),
    getRaceGearStats(id),
  ]);

  if (!race) notFound();

  const mainCategory = getMainCategory(race.categories);
  const giftCategoryMap = new Map(giftCategories.map((c) => [c.id, c]));
  const raceSeriesName = getRaceName(race, locale);
  const raceName = (locale === 'ja' ? race.full_name_ja : race.full_name_en) ?? raceSeriesName;
  const today = getTodayJST();
  const entryState = getEntryState(race, today);
  const isPast = entryState.status === 'past';

  // 表示するセクションと番号。見出し・表示条件・AnchorBar をこれに揃える
  const sections = getDetailSections(race, {
    locale,
    hasOtherEditions: seriesRaces.length > 0,
    hasGearStats: gearStats.length > 0,
  });
  const sectionNums = new Map(sections.map((s) => [s.id, s.num]));
  const has = (sectionId: DetailSectionId) => sectionNums.has(sectionId);
  const numOf = (sectionId: DetailSectionId) => sectionNums.get(sectionId) ?? '';

  const anchorLabels: Partial<Record<DetailSectionId, string>> = locale === 'ja'
    ? {
        overview: '概要', course: 'コース', entry: 'エントリー', access: 'アクセス', gifts: '参加賞', nearby: '近隣',
        'last-edition': '前回大会', result: 'リザルト', gallery: 'ギャラリー', 'gear-stats': 'みんなの装備',
      }
    : {
        overview: 'Overview', course: 'Course', entry: 'Registration', access: 'Access', gifts: 'Gifts', nearby: 'Nearby',
        'last-edition': 'Last Edition', result: 'Result', gallery: 'Gallery', 'gear-stats': 'Gear',
      };
  const anchorItems = sections.flatMap(({ id: sectionId }) => {
    const label = anchorLabels[sectionId];
    return label ? [{ id: sectionId, label }] : [];
  });

  const jsonLd = buildRaceJsonLd(race, locale, today);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* ── ブレッドクラム ── */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4">
        <RaceBreadcrumb
          raceName={raceName}
          from={from}
          labels={{
            home: t('breadcrumb.home'),
            races: t('breadcrumb.races'),
            calendar: t('breadcrumb.calendar'),
          }}
        />
      </div>

      {/* ── Hero ── */}
      <DetailHeader
        race={race}
        locale={locale}
        raceName={raceName}
        entryState={entryState}
        t={t}
      />

      {/* ── AnchorBar ── */}
      <AnchorBar items={anchorItems} />

      {/* ── 登録ボタン ── */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4">
        <RaceRegistrationButtons
          raceId={race.id}
          raceName={raceName}
          raceDate={race.date}
          locale={locale}
          isPast={isPast}
          categories={race.categories.map((c) => ({
            id: c.id,
            name_ja: c.name_ja,
            name_en: c.name_en,
            distance_km: c.distance_km,
            distance_type: c.distance_type,
          }))}
          entryPeriods={race.entry_periods
            .filter((p) => p.start_date >= today)
            .map((p) => ({
              id: p.id,
              label_ja: p.label_ja,
              label_en: p.label_en,
              start_date: p.start_date,
            }))}
          today={today}
        />
      </div>

      {/* ── Content ── */}
      <div
        className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-12"
        style={{ color: 'var(--color-ink)' }}
      >

        {/* ── 概要・基本要項 ── */}
        {has('overview') && (
          <section id="overview" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading
              num={numOf('overview')}
              title={locale === 'ja' ? '概要・基本要項' : 'Overview'}
              subtitle={locale === 'ja' ? 'Overview' : '概要・基本要項'}
            />

            {/* スタットグリッド */}
            {mainCategory && (
              <Card className="mb-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-6">
                  {/* 距離 */}
                  <div>
                    <p className="text-[0.58rem] tracking-[0.18em] uppercase font-semibold mb-1.5" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? 'Distance' : 'Distance'}
                    </p>
                    <p className="font-bold leading-none" style={{ fontSize: '1.9rem', color: 'var(--color-ink)' }}>
                      {mainCategory.distance_km}
                      <span className="text-sm font-medium ml-1" style={{ color: 'var(--color-ink2)' }}>km</span>
                    </p>
                  </div>

                  {/* 制限時間 */}
                  {mainCategory.time_limit_minutes > 0 && (
                    <div>
                      <p className="text-[0.58rem] tracking-[0.18em] uppercase font-semibold mb-1.5" style={{ color: 'var(--color-mid)' }}>
                        Time Limit
                      </p>
                      <p className="font-bold leading-none" style={{ fontSize: '1.9rem', color: 'var(--color-ink)' }}>
                        {Math.floor(mainCategory.time_limit_minutes / 60)}
                        {mainCategory.time_limit_minutes % 60 > 0 && `:${String(mainCategory.time_limit_minutes % 60).padStart(2, '0')}`}
                        <span className="text-sm font-medium ml-1" style={{ color: 'var(--color-ink2)' }}>
                          {mainCategory.time_limit_minutes % 60 === 0 ? (locale === 'ja' ? '時間' : 'hrs') : ''}
                        </span>
                      </p>
                    </div>
                  )}

                  {/* 定員 */}
                  {(mainCategory.capacity > 0 || race.entry_capacity > 0) && (
                    <div>
                      <p className="text-[0.58rem] tracking-[0.18em] uppercase font-semibold mb-1.5" style={{ color: 'var(--color-mid)' }}>
                        Capacity
                      </p>
                      <p className="font-bold leading-none" style={{ fontSize: '1.9rem', color: 'var(--color-ink)' }}>
                        {(mainCategory.capacity > 0 ? mainCategory.capacity : race.entry_capacity).toLocaleString()}
                        <span className="text-sm font-medium ml-1" style={{ color: 'var(--color-ink2)' }}>
                          {locale === 'ja' ? '人' : ''}
                        </span>
                      </p>
                    </div>
                  )}

                  {/* 参加費 */}
                  {(race.entry_fee || mainCategory.entry_fee) && (
                    <div>
                      <p className="text-[0.58rem] tracking-[0.18em] uppercase font-semibold mb-1.5" style={{ color: 'var(--color-mid)' }}>
                        Entry Fee
                      </p>
                      <p className="font-bold leading-none" style={{ fontSize: '1.9rem', color: 'var(--color-ink)' }}>
                        {formatCurrency(mainCategory.entry_fee ?? race.entry_fee!)}
                      </p>
                    </div>
                  )}

                  {/* 高低差 */}
                  {race.course_info.elevation_diff_m > 0 && (
                    <div>
                      <p className="text-[0.58rem] tracking-[0.18em] uppercase font-semibold mb-1.5" style={{ color: 'var(--color-mid)' }}>
                        Elevation
                      </p>
                      <p className="font-bold leading-none" style={{ fontSize: '1.9rem', color: 'var(--color-ink)' }}>
                        +{race.course_info.elevation_diff_m}
                        <span className="text-sm font-medium ml-1" style={{ color: 'var(--color-ink2)' }}>m</span>
                      </p>
                    </div>
                  )}

                </div>
              </Card>
            )}

            <OverviewSection race={race} locale={locale} />
          </section>
        )}

        {/* ── コース紹介 ── */}
        {has('course') && (
          <section id="course" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading
              num={numOf('course')}
              title={locale === 'ja' ? 'コース紹介' : 'Course'}
              subtitle={locale === 'ja' ? 'Course Map & Elevation' : 'コース紹介'}
            />

            {/* カテゴリテーブル（複数カテゴリの場合のみ） */}
            {race.categories.length > 1 && (
              <Card className="mb-5 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                      <th className="text-left pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>{t('category')}</th>
                      <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>{t('distance')}</th>
                      <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>{t('cutoffTime')}</th>
                      <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>{t('startTime')}</th>
                      <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>{t('fee')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {race.categories.map((cat, i) => {
                      const eligibility = locale === 'ja' ? cat.eligibility_ja : cat.eligibility_en;
                      const isLast = i === race.categories.length - 1;
                      return (
                        <Fragment key={i}>
                          <tr
                            style={!eligibility ? { borderBottom: isLast ? 'none' : '1px solid var(--color-border)' } : undefined}
                          >
                            <td className="py-3 font-medium">{getCategoryLabel(cat, locale)}</td>
                            <td className="py-3 text-right">{cat.distance_km}km</td>
                            <td className="py-3 text-right">
                              {cat.time_limit_minutes > 0
                                ? `${Math.floor(cat.time_limit_minutes / 60)}:${String(cat.time_limit_minutes % 60).padStart(2, '0')}`
                                : '—'}
                            </td>
                            <td className="py-3 text-right">{cat.start_time || '—'}</td>
                            <td className="py-3 text-right">
                              {cat.entry_fee
                                ? formatCurrency(cat.entry_fee)
                                : race.entry_fee
                                  ? formatCurrency(race.entry_fee)
                                  : '—'}
                            </td>
                          </tr>
                          {eligibility && (
                            <tr style={{ borderBottom: isLast ? 'none' : '1px solid var(--color-border)' }}>
                              <td colSpan={5} className="pb-3 text-xs whitespace-pre-line" style={{ color: 'var(--color-mid)' }}>
                                {locale === 'ja' ? '参加資格: ' : 'Eligibility: '}{eligibility}
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </Card>
            )}

            {/* コースプロフィール（地図+ハイライト横並び → 高低差チャート） */}
            {(() => {
              const highlightsSidebar = (cat: typeof race.categories[0] | null) => cat && cat.course_highlights.length > 0 ? (
                <div>
                  <p className="text-[0.58rem] tracking-[0.18em] uppercase font-semibold mb-3" style={{ color: 'var(--color-mid)' }}>
                    Highlights
                  </p>
                  <ol className="space-y-3.5">
                    {cat.course_highlights.map((h) => (
                      <li key={h.id} className="flex gap-2.5">
                        {h.km != null && (
                          <span
                            className="font-mono text-[0.65rem] font-bold shrink-0 mt-0.5 w-10 text-right"
                            style={{ color: 'var(--color-primary)' }}
                          >
                            {h.km}km
                          </span>
                        )}
                        <div>
                          <p className="text-sm font-medium leading-snug" style={{ color: 'var(--color-ink)' }}>
                            {locale === 'ja' ? h.name_ja : (h.name_en ?? h.name_ja)}
                          </p>
                          {(locale === 'ja' ? h.note_ja : h.note_en) && (
                            <p className="text-xs mt-0.5 leading-snug" style={{ color: 'var(--color-mid)' }}>
                              {locale === 'ja' ? h.note_ja : h.note_en}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : undefined;

              if (race.categories.some((c) => c.course_gpx_file)) {
                return race.categories.filter((c) => c.course_gpx_file).map((cat, i) => (
                  <div key={i} className="mb-6">
                    {race.categories.filter((c) => c.course_gpx_file).length > 1 && (
                      <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--color-mid)' }}>
                        {getCategoryLabel(cat, locale)}
                      </p>
                    )}
                    <CourseProfileSection profileKey={cat.course_gpx_file!} locale={locale} sidebarContent={highlightsSidebar(cat)} />
                  </div>
                ));
              }
              if (race.course_gpx_file) {
                return (
                  <div className="mb-5">
                    <CourseProfileSection profileKey={id} locale={locale} sidebarContent={highlightsSidebar(race.categories[0] ?? null)} />
                  </div>
                );
              }
              return null;
            })()}

            {/* コース情報（認定・メモ） */}
            {(race.course_info.certification.length > 0 || (locale === 'ja' ? race.course_info.notes_ja : race.course_info.notes_en)) && (
              <Card>
                {race.course_info.certification.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {race.course_info.certification.map((cert) => (
                      <span
                        key={cert}
                        className="text-xs font-semibold px-2.5 py-0.5 rounded-[3px]"
                        style={{ background: 'var(--color-cream)', color: 'var(--color-ink2)', border: '1px solid var(--color-border)' }}
                      >
                        ✓ {cert}
                      </span>
                    ))}
                  </div>
                )}
                {(locale === 'ja' ? race.course_info.notes_ja : race.course_info.notes_en) && (
                  <p
                    className="text-xs p-3 rounded-[3px] leading-relaxed"
                    style={{ background: 'var(--color-paper-warm)', borderLeft: '3px solid var(--color-shu)', color: 'var(--color-ink2)' }}
                  >
                    {locale === 'ja' ? race.course_info.notes_ja : race.course_info.notes_en}
                  </p>
                )}
              </Card>
            )}
          </section>
        )}

        {/* Checkpoints */}
        {has('checkpoints') && (
          <section>
            <SectionHeading num={numOf('checkpoints')} title={locale === 'ja' ? '関門' : 'Cutoffs'} subtitle={locale === 'ja' ? 'Cutoffs' : '関門'} />
            <Card className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                    <th className="text-left pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {t('distance')}
                    </th>
                    <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '関門閉鎖時刻' : 'Cutoff time'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {race.checkpoints.map((cp, i) => (
                    <tr
                      key={i}
                      style={{ borderBottom: '1px solid var(--color-border)' }}
                      className="last:border-0"
                    >
                      <td className="py-2.5 font-medium">{cp.distance_km}km</td>
                      <td className="py-2.5 text-right font-mono">{cp.closing_time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </section>
        )}

        {/* Aid Stations */}
        {has('aid') && (
          <section>
            <SectionHeading num={numOf('aid')} title={locale === 'ja' ? 'エイドステーション' : 'Aid Stations'} subtitle={locale === 'ja' ? 'Aid Stations' : 'エイドステーション'} />
            <div className="space-y-2">
              {race.aid_stations.map((aid, i) => (
                <Card key={i}>
                  <div className="flex items-baseline gap-4">
                    <span
                      className="text-sm font-bold w-14 shrink-0"
                      style={{ color: 'var(--color-primary)' }}
                    >
                      {aid.distance_km}km
                    </span>
                    <div className="flex-1">
                      <p className="text-sm" style={{ color: 'var(--color-ink2)' }}>
                        {locale === 'ja' ? aid.offerings_ja : aid.offerings_en}
                      </p>
                      {aid.is_featured && (
                        <span
                          className="inline-block mt-1 text-[0.65rem] font-bold px-2 py-0.5 rounded-[2px]"
                          style={{ background: 'var(--color-paper-warm)', border: '1px solid var(--color-border)', color: 'var(--color-shu-deep)' }}
                        >
                          ★ {t('featured')}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Entry / Registration */}
        <section id="entry" style={{ scrollMarginTop: '3.5rem' }}>
          <SectionHeading num={numOf('entry')} title={locale === 'ja' ? 'エントリー情報' : 'Registration'} subtitle={locale === 'ja' ? 'Entry' : 'エントリー'} />
          <Card>
            <EntrySection race={race} locale={locale} today={today} />
          </Card>
        </section>

        {/* Access */}
        {has('access') && (
          <section id="access" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading num={numOf('access')} title={locale === 'ja' ? 'アクセス・宿泊' : 'Access & Stay'} subtitle={locale === 'ja' ? 'Access & Stay' : 'アクセス・宿泊'} />
            <div className="space-y-2">
              {race.access_points.map((ap, i) => (
                <Card key={i}>
                  <div className="flex gap-3">
                    <KanjiMark>駅</KanjiMark>
                    <div>
                      <p className="font-semibold text-sm mb-0.5">
                        {locale === 'ja' ? ap.station_name_ja : ap.station_name_en}
                      </p>
                      <p className="text-sm" style={{ color: 'var(--color-ink2)' }}>
                        {locale === 'ja' ? ap.transport_to_venue_ja : ap.transport_to_venue_en}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Travel status（前泊判定・Googleマップ経路リンク） */}
        {/* travelSettings（localStorage）未設定のユーザーには何も表示されない */}
        <TravelStatusSection race={race} locale={locale} />

        {/* Participation Gift / Completion Gift */}
        {has('gifts') && (
          <section id="gifts" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading num={numOf('gifts')} title={locale === 'ja' ? '参加賞・完走賞' : 'Gifts'}
              subtitle={locale === 'ja' ? 'Participation & Finisher Gift' : '参加賞・完走賞'}
            />
            {race.participation_gifts.length > 0 && (
              <>
                {race.completion_gifts.length > 0 && (
                  <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--color-mid)' }}>
                    {locale === 'ja' ? '参加賞' : 'Participation Gift'}
                  </p>
                )}
                {race.participation_gifts.map((gift, i) => (
                  <Card key={i}>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {gift.gift_categories.map((catId) => {
                        const cat = giftCategoryMap.get(catId);
                        if (!cat) return null;
                        return (
                          <span
                            key={catId}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-sm font-medium"
                            style={{ background: 'var(--color-cream)', border: '1px solid var(--color-border)' }}
                          >
                            <span>{cat.icon}</span>
                            <span>{locale === 'ja' ? cat.name_ja : cat.name_en}</span>
                          </span>
                        );
                      })}
                    </div>
                    {(locale === 'ja' ? gift.description_ja : gift.description_en) && (
                      <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--color-ink2)' }}>
                        {locale === 'ja' ? gift.description_ja : gift.description_en}
                      </p>
                    )}
                  </Card>
                ))}
              </>
            )}
            {race.completion_gifts.length > 0 && (
              <>
                {race.participation_gifts.length > 0 && (
                  <p className="text-xs font-semibold uppercase tracking-widest mt-4 mb-2" style={{ color: 'var(--color-mid)' }}>
                    {locale === 'ja' ? '完走賞' : 'Finisher Gift'}
                  </p>
                )}
                {race.completion_gifts.map((gift, i) => (
                  <Card key={i}>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {gift.gift_categories.map((catId) => {
                        const cat = giftCategoryMap.get(catId);
                        if (!cat) return null;
                        return (
                          <span
                            key={catId}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-sm font-medium"
                            style={{ background: 'var(--color-cream)', border: '1px solid var(--color-border)' }}
                          >
                            <span>{cat.icon}</span>
                            <span>{locale === 'ja' ? cat.name_ja : cat.name_en}</span>
                          </span>
                        );
                      })}
                    </div>
                    {(locale === 'ja' ? gift.description_ja : gift.description_en) && (
                      <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--color-ink2)' }}>
                        {locale === 'ja' ? gift.description_ja : gift.description_en}
                      </p>
                    )}
                  </Card>
                ))}
              </>
            )}
          </section>
        )}

        {/* Nearby Spots */}
        {has('nearby') && (
          <section id="nearby" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading num={numOf('nearby')} title={locale === 'ja' ? '近隣スポット' : 'Nearby Spots'} subtitle={locale === 'ja' ? 'Nearby Spots' : '近隣スポット'} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {race.nearby_spots.map((spot, i) => {
                const typeInfo = NEARBY_TYPE[spot.type];
                return (
                  <Card key={i}>
                    <div className="flex items-start gap-3">
                      <KanjiMark>{typeInfo?.mark ?? '他'}</KanjiMark>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-semibold text-sm">
                            {locale === 'ja' ? spot.name_ja : spot.name_en}
                          </p>
                          <span
                            className="text-[0.65rem] font-semibold px-1.5 py-0.5 rounded-[2px] shrink-0"
                            style={{ background: 'var(--color-cream)', color: 'var(--color-mid)', border: '1px solid var(--color-border)' }}
                          >
                            {locale === 'ja' ? spot.type : typeInfo?.en}
                          </span>
                        </div>
                        <p className="text-xs mb-1" style={{ color: 'var(--color-light)' }}>
                          {spot.distance_from_venue}
                        </p>
                        <p className="text-xs leading-relaxed whitespace-pre-line" style={{ color: 'var(--color-ink2)' }}>
                          {locale === 'ja' ? spot.description_ja : spot.description_en}
                        </p>
                        {spot.url && (
                          <a
                            href={spot.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block mt-1.5 text-xs font-semibold no-underline hover:underline"
                            style={{ color: 'var(--color-primary)' }}
                          >
                            {locale === 'ja' ? '詳細 →' : 'Learn more →'}
                          </a>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* Last Edition Result */}
        {has('last-edition') && (
          <section id="last-edition" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading num={numOf('last-edition')} title={locale === 'ja' ? '前回の様子' : 'Last Edition'} subtitle={locale === 'ja' ? 'Last Edition' : '前回の様子'} />
            <LastEditionSection race={race} locale={locale} />
          </section>
        )}

        {/* Result */}
        {has('result') && (
          <section id="result" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading
              num={numOf('result')}
              title={locale === 'ja' ? 'リザルト' : 'Result'}
              subtitle={locale === 'ja' ? 'Finish Time Distribution' : 'タイム分布'}
            />
            <Card>
              {(() => {
                const maxPct = Math.max(...race.time_buckets.map((b) => b.pct));
                return (
                  <div className="space-y-3">
                    {race.time_buckets.map((tb, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span
                          className="text-xs font-mono w-20 shrink-0 text-right"
                          style={{ color: 'var(--color-mid)' }}
                        >
                          {tb.bucket}
                        </span>
                        <div
                          className="flex-1 h-5 rounded-[2px] overflow-hidden"
                          style={{ background: 'var(--color-cream)' }}
                        >
                          <div
                            className="h-full rounded-[2px] transition-all"
                            style={{
                              width: `${(tb.pct / maxPct) * 100}%`,
                              background: 'var(--color-primary)',
                              opacity: 0.75,
                            }}
                          />
                        </div>
                        <span
                          className="text-xs font-semibold w-10 shrink-0 text-right"
                          style={{ color: 'var(--color-ink2)' }}
                        >
                          {tb.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </Card>
          </section>
        )}

        {/* Gallery & Voices */}
        {has('gallery') && (
          <section id="gallery" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading num={numOf('gallery')} title={locale === 'ja' ? '写真・参加者の声' : 'Photos & Voices'} subtitle={locale === 'ja' ? 'Gallery' : 'ギャラリー'} />
            <GallerySection race={race} locale={locale} />
          </section>
        )}

        {/* Past Editions */}
        {has('series') && (
          <section>
            <SectionHeading
              num={numOf('series')}
              title={series ? (locale === 'ja' ? series.name_ja : series.name_en) ?? (locale === 'ja' ? '過去の大会' : 'Past Editions') : (locale === 'ja' ? '過去の大会' : 'Past Editions')}
              subtitle={locale === 'ja' ? 'Series' : 'シリーズ'}
            />
            <div className="space-y-2">
              {seriesRaces.map((r) => {
                const rMainCat = getMainCategory(r.categories);
                const rYear = r.date.slice(0, 4);
                const isPastRace = r.date < today;
                return (
                  <Link
                    key={r.id}
                    href={`/races/${r.id}`}
                    className="block no-underline"
                  >
                    <Card className="hover:border-[var(--color-primary)] transition-colors cursor-pointer">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span
                            className="text-lg font-bold font-serif w-12 shrink-0"
                            style={{ color: 'var(--color-primary)' }}
                          >
                            {rYear}
                          </span>
                          <div>
                            <p className="font-medium text-sm" style={{ color: 'var(--color-ink)' }}>
                              {getRaceName(r, locale)}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--color-mid)' }}>
                              {formatDate(r.date, locale)}
                              {rMainCat && ` · ${formatDistanceShort(rMainCat, locale)}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {r.result?.participants_count !== null && r.result?.participants_count !== undefined && (
                            <div className="text-right hidden sm:block">
                              <p className="text-sm font-semibold" style={{ color: 'var(--color-ink)' }}>
                                {r.result.participants_count.toLocaleString()}
                              </p>
                              <p className="text-xs" style={{ color: 'var(--color-light)' }}>
                                {locale === 'ja' ? '参加者' : 'runners'}
                              </p>
                            </div>
                          )}
                          {r.result?.weather_condition_ja && (
                            <div className="text-right hidden sm:block">
                              <p className="text-sm font-semibold" style={{ color: 'var(--color-ink)' }}>
                                {r.result.temperature_c !== null ? `${r.result.temperature_c}°C` : '—'}
                              </p>
                              <p className="text-xs" style={{ color: 'var(--color-light)' }}>
                                {locale === 'ja' ? r.result.weather_condition_ja : r.result.weather_condition_en}
                              </p>
                            </div>
                          )}
                          <span className="text-xs" style={{ color: isPastRace ? 'var(--color-mid)' : 'var(--color-primary)' }}>
                            {isPastRace
                              ? (locale === 'ja' ? '終了' : 'Ended')
                              : (locale === 'ja' ? '開催予定' : 'Upcoming')}
                          </span>
                        </div>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Weather History */}
        {has('weather') && (
          <section>
            <SectionHeading num={numOf('weather')} title={locale === 'ja' ? '気象履歴' : 'Weather History'} subtitle={locale === 'ja' ? 'Weather' : '気象'} />
            <Card className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                    <th className="text-left pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '年' : 'Year'}
                    </th>
                    <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '平均気温' : 'Avg °C'}
                    </th>
                    <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '最高' : 'Max °C'}
                    </th>
                    <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '最低' : 'Min °C'}
                    </th>
                    <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '湿度' : 'Hum.'}
                    </th>
                    <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '降水' : 'Rain'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {race.weather_history.map((w, i) => (
                    <tr
                      key={i}
                      style={{ borderBottom: '1px solid var(--color-border)' }}
                      className="last:border-0"
                    >
                      <td className="py-2.5 font-medium">{w.year}</td>
                      <td className="py-2.5 text-right">{w.avg_temp}°</td>
                      <td className="py-2.5 text-right" style={{ color: '#c0392b' }}>{w.max_temp}°</td>
                      <td className="py-2.5 text-right" style={{ color: '#2980b9' }}>{w.min_temp}°</td>
                      <td className="py-2.5 text-right">{w.humidity_pct}%</td>
                      <td className="py-2.5 text-right">{w.precipitation_mm}mm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </section>
        )}

        {/* みんなの装備 */}
        {has('gear-stats') ? (
          <section id="gear-stats" style={{ scrollMarginTop: '3.5rem' }}>
            <SectionHeading
              num={numOf('gear-stats')}
              title={locale === 'ja' ? 'みんなの装備' : 'Gear Used by Runners'}
              subtitle={locale === 'ja' ? 'Community Gear' : 'みんなの装備'}
            />
            <GearStatsSection stats={gearStats} locale={locale} tGear={tGear} tPerf={tPerf} />
          </section>
        ) : (
          <p className="text-xs pt-6" style={{ color: 'var(--color-mid)', borderTop: '1px solid var(--color-border)' }}>
            {locale === 'ja'
              ? 'この大会の装備データはまだありません。参加した方はマイページから装備を公開できます。'
              : 'No gear data for this race yet. If you took part, you can share your gear from your My Page.'}
          </p>
        )}
      </div>
    </>
  );
}
