import type { Race, RaceCategory, Locale, DistanceType } from '../types';

const DISTANCE_LABELS: Record<DistanceType, { ja: string; en: string }> = {
  full: { ja: 'フルマラソン', en: 'Full Marathon' },
  half: { ja: 'ハーフマラソン', en: 'Half Marathon' },
  '10k': { ja: '10km', en: '10km' },
  '5k': { ja: '5km', en: '5km' },
  ultra: { ja: 'ウルトラマラソン', en: 'Ultra Marathon' },
  other: { ja: 'その他', en: 'Other' },
};

/** カード等に出す短い距離表記。規定距離のフル・ハーフは種目名、それ以外は小数第1位までの km */
export function formatDistanceShort(cat: Pick<RaceCategory, 'distance_type' | 'distance_km'>, locale: Locale): string {
  if (cat.distance_type === 'full' && Math.abs(cat.distance_km - 42.195) < 0.3) return locale === 'ja' ? 'フル' : 'Full';
  if (cat.distance_type === 'half' && Math.abs(cat.distance_km - 21.0975) < 0.15) return locale === 'ja' ? 'ハーフ' : 'Half';
  return `${Math.round(cat.distance_km * 10) / 10}km`;
}

const DISTANCE_LIST_MAX = 3;

/** 全種目の距離を長い順に列挙する。同じ表記はまとめ、多い場合は残り件数にする */
export function formatDistanceList(categories: Pick<RaceCategory, 'distance_type' | 'distance_km'>[], locale: Locale): string {
  const labels = [...new Set(
    [...categories].sort((a, b) => b.distance_km - a.distance_km).map((c) => formatDistanceShort(c, locale)),
  )];
  if (labels.length === 0) return '—';
  const shown = labels.slice(0, DISTANCE_LIST_MAX).join(locale === 'ja' ? '、' : ', ');
  const rest = labels.length - DISTANCE_LIST_MAX;
  if (rest <= 0) return shown;
  return locale === 'ja' ? `${shown} 他${rest}` : `${shown} +${rest}`;
}

export function getDistanceLabel(key: DistanceType, locale: Locale): string {
  return DISTANCE_LABELS[key]?.[locale] ?? key;
}

export function getMainCategory<T extends Pick<RaceCategory, 'distance_type' | 'distance_km'>>(categories: T[]): T | null {
  if (categories.length === 0) return null;
  const full = categories.find((c) => c.distance_type === 'full');
  if (full) return full;
  return categories.reduce((max, c) => (c.distance_km > max.distance_km ? c : max), categories[0]);
}

export function getCategoryLabel(cat: Pick<RaceCategory, 'distance_type' | 'name_ja' | 'name_en'>, locale: Locale): string {
  if (locale === 'en' && cat.name_en) return cat.name_en;
  if (locale === 'ja' && cat.name_ja) return cat.name_ja;
  return getDistanceLabel(cat.distance_type, locale);
}

export function formatTimeLimitMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

export function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString('ja-JP')}`;
}

/** 大会の参加費表記。種目別で金額が異なる場合は「最安値〜」 */
export function formatEntryFee(
  race: Pick<Race, 'entry_fee' | 'entry_fee_by_category'> & { categories: Pick<RaceCategory, 'entry_fee'>[] },
): string {
  if (race.entry_fee_by_category) {
    const fees = race.categories.map((c) => c.entry_fee).filter((f): f is number => f !== null);
    if (fees.length > 0) {
      const min = Math.min(...fees);
      return min === Math.max(...fees) ? formatCurrency(min) : `${formatCurrency(min)}〜`;
    }
  }
  return race.entry_fee !== null ? formatCurrency(race.entry_fee) : '—';
}

/** 締切までの残り日数の表記 */
export function formatDaysLeft(days: number, locale: Locale): string {
  if (days <= 0) return locale === 'ja' ? '本日締切' : 'Closes today';
  if (locale === 'ja') return `締切まであと${days}日`;
  return `${days} ${days === 1 ? 'day' : 'days'} left`;
}

export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * 16進数カラーコードに対して読みやすいテキスト色（白 or 暗色）を返す。
 * WCAG 2.1 相対輝度を使って判定する。
 * @param hex - "#RRGGBB" または "#RGB" 形式
 * @returns 背景が暗い → "#ffffff"、背景が明るい → "#1a1a1a"
 */
export function getContrastColor(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;

  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);

  if (isNaN(r) || isNaN(g) || isNaN(b)) return '#ffffff';

  // sRGB → 線形輝度（WCAG 2.1）
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const L = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  // 輝度 0.179 を閾値に（白との対比比率 ~4.5:1 相当）
  return L > 0.179 ? '#1a1a1a' : '#ffffff';
}
