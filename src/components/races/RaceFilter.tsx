'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Prefecture, GiftCategory, RaceFilter as RaceFilterType, DistanceType, Locale } from '@/lib/types';
import { getDistanceLabel } from '@/lib/utils';
import { getActiveConditions, MONTH_LABELS, resetConditions, STATUS_OPTIONS } from '@/lib/filter-conditions';
import { getTagLabel, pickVisibleTags, VISIBLE_TAG_COUNT } from '@/lib/race-tags';
import type { TravelSettings } from '@/lib/travel';

interface RaceFilterProps {
  filter: RaceFilterType;
  prefectures: Prefecture[];
  giftCategories: GiftCategory[];
  /** 大会数の多い順 */
  availableTags: string[];
  locale: Locale;
  travelSettings: TravelSettings | null;
  onChange: (filter: RaceFilterType) => void;
}

const DISTANCE_TYPES: DistanceType[] = ['full', 'half', '10k', '5k', 'ultra'];

export default function RaceFilter({ filter, prefectures, giftCategories, availableTags, locale, travelSettings, onChange }: RaceFilterProps) {
  const t = useTranslations('races.filter');
  const monthLabels = MONTH_LABELS[locale];
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const toggleLabel = locale === 'ja' ? (open ? '閉じる' : '開く') : (open ? 'Close' : 'Open');
  const [showAllTags, setShowAllTags] = useState(false);
  const visibleTags = showAllTags
    ? pickVisibleTags(availableTags, filter.tags, availableTags.length)
    : pickVisibleTags(availableTags, filter.tags);
  const hiddenTagCount = availableTags.filter((tag) => !visibleTags.includes(tag)).length;

  function handleClear() {
    onChange(resetConditions(filter));
  }

  const isPastHidden = filter.statuses.length > 0 && !filter.statuses.includes('past');
  const hasFilter =
    getActiveConditions(filter, { locale, prefectures, giftCategories, hasTravelSettings: travelSettings !== null }).length > 0;

  return (
    <div
      className="rounded-[4px] p-5"
      style={{ background: 'var(--color-cream)', border: '1px solid var(--color-border)' }}
    >
      {/* Header */}
      <div className={`flex items-center gap-4 lg:mb-5 ${open ? 'mb-5' : ''}`}>
        <h2 className="mr-auto font-serif text-base font-bold" style={{ color: 'var(--color-ink)' }}>
          {t('title')}
        </h2>
        {hasFilter && (
          <button
            onClick={handleClear}
            className="text-xs font-semibold hover:underline"
            style={{ color: 'var(--color-primary)' }}
          >
            {t('clear')}
          </button>
        )}
        {/* 狭い幅では欄が一覧を押し下げるため、折りたたんでおく */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={locale === 'ja' ? `絞り込みを${toggleLabel}` : `${toggleLabel} filters`}
          onClick={() => setOpen(!open)}
          className="lg:hidden -my-1 px-3 py-1.5 text-xs font-semibold rounded-[3px] bg-white"
          style={{ border: '1px solid var(--color-border)', color: 'var(--color-ink)' }}
        >
          {toggleLabel}
        </button>
      </div>

      <div id={bodyId} className={`space-y-5 lg:block ${open ? '' : 'hidden'}`}>
        {/* Day-trip filter (shown only when travel settings are configured) */}
        {travelSettings && (
          <div>
            <label className="block text-[0.68rem] font-bold tracking-[0.12em] uppercase mb-2" style={{ color: 'var(--color-mid)' }}>
              {locale === 'ja' ? '日帰り' : 'Day Trip'}
            </label>
            <div className="flex items-center gap-3">
              <button
                role="switch"
                aria-checked={filter.dayTrip}
                onClick={() => onChange({ ...filter, dayTrip: !filter.dayTrip })}
                className="relative w-11 h-6 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ background: filter.dayTrip ? 'var(--color-primary)' : 'var(--color-border)' }}
              >
                <span
                  className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                  style={{ transform: filter.dayTrip ? 'translateX(20px)' : 'translateX(0)' }}
                />
              </button>
              <span
                className="text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--color-ink)' }}
                onClick={() => onChange({ ...filter, dayTrip: !filter.dayTrip })}
              >
                {locale === 'ja' ? '日帰り可能のみ' : 'Day trip only'}
              </span>
            </div>
          </div>
        )}

        {/* Status */}
        <div>
          <label
            className="block text-[0.68rem] font-bold tracking-[0.12em] uppercase mb-2"
            style={{ color: 'var(--color-mid)' }}
          >
            {locale === 'ja' ? 'ステータス' : 'Status'}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_OPTIONS.map(({ value, ja, en }) => {
              const isActive = filter.statuses.length === 0 || filter.statuses.includes(value);
              return (
                <FilterPill
                  key={value}
                  active={isActive}
                  onClick={() => {
                    const current = filter.statuses.length === 0
                      ? STATUS_OPTIONS.map((s) => s.value)
                      : [...filter.statuses];
                    const next = current.includes(value)
                      ? current.filter((s) => s !== value)
                      : [...current, value];
                    onChange({ ...filter, statuses: next.length === STATUS_OPTIONS.length ? [] : next });
                  }}
                >
                  {locale === 'ja' ? ja : en}
                </FilterPill>
              );
            })}
          </div>
          {isPastHidden && (
            <p className="mt-2 text-[0.68rem] leading-relaxed" style={{ color: 'var(--color-mid)' }}>
              {locale === 'ja' ? '初期状態では開催済みを除いて表示' : 'Past races are hidden by default'}
            </p>
          )}
        </div>

        {/* Search */}
        <div>
          <input
            type="text"
            placeholder={locale === 'ja' ? '大会名で検索…' : 'Search by name…'}
            value={filter.searchText}
            onChange={(e) => onChange({ ...filter, searchText: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-[3px] focus:outline-none focus:ring-2"
            style={{
              background: 'white',
              border: '1px solid var(--color-border)',
              color: 'var(--color-ink)',
            }}
          />
        </div>

        {/* Distance type */}
        <div>
          <label
            className="block text-[0.68rem] font-bold tracking-[0.12em] uppercase mb-2"
            style={{ color: 'var(--color-mid)' }}
          >
            {t('distance')}
          </label>
          <div className="flex flex-wrap gap-1.5">
            <FilterPill
              active={filter.distanceType === null}
              onClick={() => onChange({ ...filter, distanceType: null })}
            >
              {t('all')}
            </FilterPill>
            {DISTANCE_TYPES.map((d) => (
              <FilterPill
                key={d}
                active={filter.distanceType === d}
                onClick={() =>
                  onChange({ ...filter, distanceType: filter.distanceType === d ? null : d })
                }
              >
                {getDistanceLabel(d, locale)}
              </FilterPill>
            ))}
          </div>
        </div>

        {/* Month */}
        <div>
          <label
            className="block text-[0.68rem] font-bold tracking-[0.12em] uppercase mb-2"
            style={{ color: 'var(--color-mid)' }}
          >
            {t('month')}
          </label>
          <div className="grid grid-cols-4 gap-1">
            {monthLabels.map((label, i) => {
              const month = i + 1;
              return (
                <button
                  key={month}
                  onClick={() =>
                    onChange({ ...filter, month: filter.month === month ? null : month })
                  }
                  className="py-1.5 text-[0.7rem] font-semibold rounded-[3px] text-center transition-colors"
                  style={
                    filter.month === month
                      ? { background: 'var(--color-ink)', color: 'white' }
                      : {
                          background: 'white',
                          color: 'var(--color-ink2)',
                          border: '1px solid var(--color-border)',
                        }
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Gift category (OR multi-select) */}
        <div>
          <label
            className="block text-[0.68rem] font-bold tracking-[0.12em] uppercase mb-2"
            style={{ color: 'var(--color-mid)' }}
          >
            {locale === 'ja' ? '参加賞・完走証' : 'Finisher Gift'}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {giftCategories.map((cat) => {
              const isActive = filter.giftCategories.includes(cat.id);
              return (
                <FilterPill
                  key={cat.id}
                  active={isActive}
                  onClick={() => {
                    const next = isActive
                      ? filter.giftCategories.filter((id) => id !== cat.id)
                      : [...filter.giftCategories, cat.id];
                    onChange({ ...filter, giftCategories: next });
                  }}
                >
                  {cat.icon} {locale === 'ja' ? cat.name_ja : cat.name_en}
                </FilterPill>
              );
            })}
          </div>
        </div>

        {/* Tags (AND multi-select) */}
        {visibleTags.length > 0 && (
          <div>
            <label
              className="block text-[0.68rem] font-bold tracking-[0.12em] uppercase mb-2"
              style={{ color: 'var(--color-mid)' }}
            >
              {locale === 'ja' ? 'タグ' : 'Tags'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {visibleTags.map((tag) => {
                const isActive = filter.tags.includes(tag);
                return (
                  <FilterPill
                    key={tag}
                    active={isActive}
                    onClick={() => {
                      const next = isActive
                        ? filter.tags.filter((t) => t !== tag)
                        : [...filter.tags, tag];
                      onChange({ ...filter, tags: next });
                    }}
                  >
                    {getTagLabel(tag, locale)}
                  </FilterPill>
                );
              })}
            </div>
            {(hiddenTagCount > 0 || (showAllTags && availableTags.length > VISIBLE_TAG_COUNT)) && (
              <button
                type="button"
                aria-expanded={showAllTags}
                onClick={() => setShowAllTags(!showAllTags)}
                className="mt-2.5 text-xs font-semibold hover:underline"
                style={{ color: 'var(--color-primary)' }}
              >
                {showAllTags
                  ? (locale === 'ja' ? '閉じる' : 'Show less')
                  : (locale === 'ja' ? `もっと見る（あと${hiddenTagCount}件）` : `Show ${hiddenTagCount} more`)}
              </button>
            )}
          </div>
        )}

        {/* Prefecture */}
        <div>
          <label
            className="block text-[0.68rem] font-bold tracking-[0.12em] uppercase mb-2"
            style={{ color: 'var(--color-mid)' }}
          >
            {t('prefecture')}
          </label>
          <select
            value={filter.prefecture ?? ''}
            onChange={(e) => onChange({ ...filter, prefecture: e.target.value || null })}
            className="w-full px-3 py-2 text-sm rounded-[3px] focus:outline-none focus:ring-2 appearance-none"
            style={{
              background: 'white',
              border: '1px solid var(--color-border)',
              color: filter.prefecture ? 'var(--color-ink)' : 'var(--color-mid)',
            }}
          >
            <option value="">{t('all')}</option>
            {prefectures.map((pref) => (
              <option key={pref.code} value={pref.code}>
                {locale === 'ja' ? pref.name : pref.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="px-2.5 py-1 text-[0.7rem] font-semibold rounded-[3px] transition-colors"
      style={
        active
          ? { background: 'var(--color-ink)', color: 'white' }
          : {
              background: 'white',
              color: 'var(--color-ink2)',
              border: '1px solid var(--color-border)',
            }
      }
    >
      {children}
    </button>
  );
}
