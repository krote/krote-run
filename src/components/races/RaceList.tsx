'use client';

import { useState, useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { useTranslations } from 'next-intl';
import type { Prefecture, GiftCategory, RaceFilter as RaceFilterType, Locale } from '@/lib/types';
import type { RaceListItem } from '@/lib/race-list-item';
import { filterRaces, sortRaces, defaultFilter, emptyFilter, filterToSearchParams } from '@/lib/utils';
import { getActiveConditions, resetConditions } from '@/lib/filter-conditions';
import { rankTags } from '@/lib/race-tags';
import { useTravelSettings } from '@/lib/hooks/useTravelSettings';
import RaceCard from './RaceCard';
import RaceCardExp from './RaceCardExp';
import RaceFilter from './RaceFilter';

/** 固定ヘッダーと余白の高さ。一覧側の scroll-mt-20 と揃える */
const RESULTS_TOP_PX = 80;

interface RaceListProps {
  races: RaceListItem[];
  prefectures: Prefecture[];
  giftCategories: GiftCategory[];
  locale: Locale;
  initialFilter?: RaceFilterType;
}

export default function RaceList({ races, prefectures, giftCategories, locale, initialFilter }: RaceListProps) {
  const t = useTranslations('races');
  const { settings: travelSettings } = useTravelSettings();

  // ローカル state で即時反映しつつ、URL も同期して共有・リロードに耐えるようにする
  const [filter, setFilterState] = useState<RaceFilterType>(initialFilter ?? defaultFilter());
  const view = filter.view;

  // 開催済みなど表示対象外の大会にしかないタグは、選んでも0件になるため並べない
  const availableTags = useMemo(
    () => rankTags(filterRaces(races, { ...emptyFilter(), statuses: filter.statuses })),
    [races, filter.statuses],
  );

  const filteredRaces = useMemo(() => {
    const filtered = filterRaces(races, filter, travelSettings);
    return sortRaces(filtered, filter.sort);
  }, [races, filter, travelSettings]);

  const updateFilter = useCallback((next: RaceFilterType) => {
    setFilterState(next);
    const params = filterToSearchParams(next);
    const qs = params.toString();
    // 絞り込みはすべてクライアント側で完結するため、URL の書き換えに router を使わない。
    // router.replace はクエリが変わるたびにサーバーへ RSC リクエストを飛ばし、
    // 1MB 超の一覧ページを毎回サーバーでレンダリングさせる（1文字入力するたびに1回）。
    // history.replaceState なら URL とリロード時の復元だけを保ったまま通信が発生しない。
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, []);

  const resultsRef = useRef<HTMLDivElement>(null);
  const conditionsChanged = useRef(false);
  const setFilter = (next: RaceFilterType) => {
    conditionsChanged.current = true;
    updateFilter(next);
  };
  // 件数が減るとページが縮み、スクロール位置が末尾付近へ飛んで絞り込み欄まで画面外に出る。
  // 描画前に一覧の先頭へ戻し、飛んだ位置を見せない
  useLayoutEffect(() => {
    if (!conditionsChanged.current) return;
    conditionsChanged.current = false;
    const results = resultsRef.current;
    if (results && results.getBoundingClientRect().top < RESULTS_TOP_PX) {
      results.scrollIntoView({ block: 'start' });
    }
  }, [filter]);
  const setView = (v: 'mag' | 'exp') => updateFilter({ ...filter, view: v });
  const setSort = (s: RaceFilterType['sort']) => updateFilter({ ...filter, sort: s });

  const activeConditions = getActiveConditions(filter, {
    locale,
    prefectures,
    giftCategories,
    hasTravelSettings: !!travelSettings,
  });

  // PC幅では検索語が入力欄に常に見えている。要約にも出すと、入力のたびにカードを押し下げる。
  // 狭い幅では絞り込み欄が折りたたまれて見えないため、要約に残す
  const onlySearchActive = activeConditions.every(({ key }) => key === 'searchText');

  const SORT_OPTIONS: { value: RaceFilterType['sort']; label: string }[] = [
    { value: 'date_asc', label: t('sort.dateAsc') },
    { value: 'entry_closing_soon', label: t('sort.entryClosingSoon') },
    { value: 'entry_opening_soon', label: t('sort.entryOpeningSoon') },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Sidebar filter */}
      <aside className="lg:w-64 flex-shrink-0">
        {/* 欄が画面より高いと、固定が外れる一覧の末尾まで下側に届かないため、欄の中だけでスクロールさせる */}
        <div
          data-testid="race-filter-scroll"
          className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem-var(--bottom-overlay,0px))] lg:overflow-y-auto [scrollbar-width:thin]"
        >
          <RaceFilter
            filter={filter}
            prefectures={prefectures}
            giftCategories={giftCategories}
            availableTags={availableTags}
            locale={locale}
            travelSettings={travelSettings ?? null}
            onChange={setFilter}
          />
        </div>
      </aside>

      {/* Results */}
      <div ref={resultsRef} data-testid="race-results" className="flex-1 min-w-0 scroll-mt-20">
        {/* Results bar */}
        <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
          <p className="text-sm" style={{ color: 'var(--color-mid)' }}>
            {t('count', { count: filteredRaces.length })}
          </p>

          <div className="flex items-center gap-2 ml-auto min-w-0">
            {/* Sort selector */}
            <select
              value={filter.sort}
              onChange={(e) => setSort(e.target.value as RaceFilterType['sort'])}
              className="min-w-0 text-xs px-2.5 py-1.5 rounded-[3px] bg-white"
              style={{ border: '1px solid var(--color-border)', color: 'var(--color-ink)' }}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            {/* View toggle */}
            <div
              className="flex shrink-0 rounded-[3px] overflow-hidden"
              style={{ border: '1px solid var(--color-border)' }}
            >
              <button
                onClick={() => setView('mag')}
                className="px-3 sm:px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors"
                style={
                  view === 'mag'
                    ? { background: 'var(--color-ink)', color: 'white' }
                    : { background: 'white', color: 'var(--color-mid)' }
                }
              >
                {t('filter.toggleMag')}
              </button>
              <button
                onClick={() => setView('exp')}
                className="px-3 sm:px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors"
                style={
                  view === 'exp'
                    ? { background: 'var(--color-ink)', color: 'white' }
                    : { background: 'white', color: 'var(--color-mid)' }
                }
              >
                {t('filter.toggleExp')}
              </button>
            </div>
          </div>
        </div>

        {/* 適用中の条件 */}
        {activeConditions.length > 0 && (
          <div
            role="group"
            aria-label={t('filter.active')}
            className={`flex flex-wrap items-center gap-2 mb-5 px-3.5 py-2.5 rounded-[3px] ${onlySearchActive ? 'lg:hidden' : ''}`}
            style={{ background: 'var(--color-paper-warm)', border: '1px solid var(--color-border-soft)' }}
          >
            <span className="text-[0.68rem] font-bold tracking-[0.08em]" style={{ color: 'var(--color-mid)' }}>
              {t('filter.active')}
            </span>
            {activeConditions.map(({ key, label, without }) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(without)}
                aria-label={locale === 'ja' ? `${label}を外す` : `Remove ${label}`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-[3px] bg-white ${key === 'searchText' ? 'lg:hidden' : ''}`}
                style={{ border: '1px solid var(--color-border)', color: 'var(--color-ink)' }}
              >
                <span>{label}</span>
                <span aria-hidden="true" style={{ color: 'var(--color-mid)' }}>×</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFilter(resetConditions(filter))}
              className="ml-auto text-xs font-semibold hover:underline"
              style={{ color: 'var(--color-primary)' }}
            >
              {t('filter.reset')}
            </button>
          </div>
        )}

        {filteredRaces.length === 0 ? (
          <div className="text-center py-24" style={{ color: 'var(--color-light)' }}>
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-sm">{t('noResults')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredRaces.map((race) =>
              view === 'mag' ? (
                <RaceCard key={race.id} race={race} locale={locale} from="races" travelSettings={travelSettings ?? null} />
              ) : (
                <RaceCardExp key={race.id} race={race} locale={locale} from="races" travelSettings={travelSettings ?? null} />
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
