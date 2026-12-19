import type { GiftCategory, Locale, Prefecture, RaceFilter, RaceStatus } from './types';
import { getTagLabel } from './race-tags';
import { defaultFilter, getDistanceLabel } from './utils';

export const STATUS_OPTIONS: { value: RaceStatus; ja: string; en: string }[] = [
  { value: 'open_entry', ja: '受付中', en: 'Entry Open' },
  { value: 'entry_not_open', ja: '受付前', en: 'Opening Soon' },
  { value: 'entry_closed', ja: '受付終了', en: 'Entry Closed' },
  { value: 'past', ja: '開催済み', en: 'Past' },
];

export const MONTH_LABELS: Record<Locale, string[]> = {
  ja: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export interface ActiveCondition {
  key: string;
  label: string;
  /** この条件だけを外した絞り込み */
  without: RaceFilter;
}

interface Context {
  locale: Locale;
  prefectures: Prefecture[];
  giftCategories: GiftCategory[];
  /** 日帰り条件は移動設定がないと絞り込みに効かない */
  hasTravelSettings: boolean;
}

function isDefaultStatuses(statuses: RaceStatus[]): boolean {
  const def = defaultFilter().statuses;
  return statuses.length === def.length && def.every((s) => statuses.includes(s));
}

/** 初期状態から変えている絞り込み条件を、絞り込み欄の並び順で返す（並び順・表示形式は含めない） */
export function getActiveConditions(
  filter: RaceFilter,
  { locale, prefectures, giftCategories, hasTravelSettings }: Context,
): ActiveCondition[] {
  const isJa = locale === 'ja';
  const conditions: ActiveCondition[] = [];
  const add = (key: string, label: string, patch: Partial<RaceFilter>) =>
    conditions.push({ key, label, without: { ...filter, ...patch } });

  if (filter.dayTrip && hasTravelSettings) {
    add('dayTrip', isJa ? '日帰り可能' : 'Day trip', { dayTrip: false });
  }
  if (!isDefaultStatuses(filter.statuses)) {
    const label = filter.statuses.length === 0
      ? (isJa ? '開催済みを含む' : 'Including past races')
      : STATUS_OPTIONS.filter((s) => filter.statuses.includes(s.value)).map((s) => s[locale]).join(isJa ? '・' : ' / ');
    add('statuses', label, { statuses: defaultFilter().statuses });
  }
  if (filter.searchText) {
    add('searchText', isJa ? `「${filter.searchText}」` : `“${filter.searchText}”`, { searchText: '' });
  }
  if (filter.distanceType) {
    add('distanceType', getDistanceLabel(filter.distanceType, locale), { distanceType: null });
  }
  if (filter.month !== null) {
    add('month', MONTH_LABELS[locale][filter.month - 1] ?? String(filter.month), { month: null });
  }
  for (const id of filter.giftCategories) {
    const category = giftCategories.find((c) => c.id === id);
    add(`gift:${id}`, category ? (isJa ? category.name_ja : category.name_en) : id, {
      giftCategories: filter.giftCategories.filter((other) => other !== id),
    });
  }
  for (const tag of filter.tags) {
    add(`tag:${tag}`, getTagLabel(tag, locale), { tags: filter.tags.filter((other) => other !== tag) });
  }
  if (filter.prefecture) {
    const prefecture = prefectures.find((p) => p.code === filter.prefecture);
    add('prefecture', prefecture ? (isJa ? prefecture.name : prefecture.nameEn) : filter.prefecture, { prefecture: null });
  }
  return conditions;
}

/** 絞り込み条件を初期状態に戻す。並び順と表示形式は条件ではないため保つ */
export function resetConditions(filter: RaceFilter): RaceFilter {
  return { ...defaultFilter(), sort: filter.sort, view: filter.view };
}
