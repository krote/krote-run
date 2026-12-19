import type { Race, Locale, RaceStatus, RaceStatusInput, EntryPeriodStatusInput } from '../types';
import { daysBetween, getTodayJST } from './date';

export function getRaceName(race: Pick<Race, 'name_ja' | 'name_en'>, locale: Locale): string {
  return locale === 'en' ? race.name_en : race.name_ja;
}

export function getRaceCity(race: Race, locale: Locale): string {
  return locale === 'en' ? race.city_en : race.city_ja;
}

export function getRaceDescription(race: Race, locale: Locale): string {
  return locale === 'en' ? race.description_en : race.description_ja;
}

/**
 * エントリー期間が今日受付中か。
 * 締切日前に受付を終えた期間（closed_early）は、期間内でも受付中として扱わない。
 */
export function isPeriodActive(period: EntryPeriodStatusInput, today: string): boolean {
  if (period.closed_early) return false;
  return period.start_date <= today && (period.end_date === null || period.end_date >= today);
}

export function getRaceStatus(race: RaceStatusInput, today: string = getTodayJST()): RaceStatus {
  if (race.date < today) return 'past';
  if (race.entry_closed) return 'entry_closed';
  const periods = race.entry_periods ?? [];
  if (periods.some((p) => isPeriodActive(p, today))) return 'open_entry';
  if (periods.some((p) => p.start_date > today)) return 'entry_not_open';
  // entry_periods がある大会はそれを正とする（途中終了した期間を旧フィールドで受付中と判定しないため）
  if (periods.length > 0) return 'entry_closed';
  // Phase 2 で削除予定: 旧フィールドへのフォールバック
  const { entry_start_date: es, entry_end_date: ee } = race;
  if (es && ee && es <= today && ee >= today) return 'open_entry';
  if (es && es > today) return 'entry_not_open';
  return 'entry_closed';
}

export interface EntryState {
  /** unknown = 受付情報が未発表、または受付中か判断できない */
  status: 'past' | 'open' | 'soon' | 'closed' | 'unknown';
  /** 表示すべき期間。受付中 → 次に始まる → 最後に締め切った の順で選ぶ */
  period: EntryPeriodStatusInput | null;
  /** 締切までの日数（当日は0）。受付中で締切日が分かる場合のみ */
  daysLeft: number | null;
}

/** まだ始まっていない期間のうち最も早く始まるもの */
export function findNextPeriod(periods: EntryPeriodStatusInput[], today: string): EntryPeriodStatusInput | null {
  const future = periods.filter((p) => p.start_date > today);
  return future.sort((a, b) => a.start_date.localeCompare(b.start_date))[0] ?? null;
}

/** 受付中の期間のうち最も早く締め切るもの（締切未定は最後） */
function findActivePeriod(periods: EntryPeriodStatusInput[], today: string): EntryPeriodStatusInput | null {
  const active = periods.filter((p) => isPeriodActive(p, today));
  return active.sort((a, b) => (a.end_date ?? '9999').localeCompare(b.end_date ?? '9999'))[0] ?? null;
}

function findLastPeriod(periods: EntryPeriodStatusInput[]): EntryPeriodStatusInput | null {
  return [...periods].sort((a, b) => (b.end_date ?? '').localeCompare(a.end_date ?? ''))[0] ?? null;
}

/**
 * 画面表示用の受付状態。カード・詳細ページ・構造化データの判定をここに揃える。
 * 受付中かどうかは絞り込みと同じ getRaceStatus に従う。
 */
export function getEntryState(race: RaceStatusInput, today: string): EntryState {
  const { entry_start_date: start, entry_end_date: end } = race;
  const periods = race.entry_periods.length > 0
    ? race.entry_periods
    : start ? [{ start_date: start, end_date: end }] : [];
  const period = findActivePeriod(periods, today) ?? findNextPeriod(periods, today) ?? findLastPeriod(periods);

  switch (getRaceStatus(race, today)) {
    case 'past':
      return { status: 'past', period, daysLeft: null };
    case 'open_entry':
      return { status: 'open', period, daysLeft: period?.end_date ? daysBetween(today, period.end_date) : null };
    case 'entry_not_open':
      return { status: 'soon', period, daysLeft: null };
    default: {
      // getRaceStatus は受付情報がない大会も entry_closed とするため、終了が確かな場合だけ closed にする
      const isKnownClosed = race.entry_closed || race.entry_periods.length > 0 || (end !== null && end < today);
      return { status: isKnownClosed ? 'closed' : 'unknown', period, daysLeft: null };
    }
  }
}
