import { describe, it, expect } from 'vitest';
import { getEntryState, findNextPeriod, daysBetween } from '../utils';
import { makeRace, makeEntryPeriod } from './fixtures';

const TODAY = '2026-04-03';
const DATE = '2026-10-01';

describe('daysBetween', () => {
  it('同日は0、翌日は1、月をまたいでも暦日数を返す', () => {
    expect(daysBetween('2026-04-03', '2026-04-03')).toBe(0);
    expect(daysBetween('2026-04-03', '2026-04-04')).toBe(1);
    expect(daysBetween('2026-04-30', '2026-05-02')).toBe(2);
  });
});

describe('getEntryState', () => {
  it('受付中の期間と締切までの日数を返す', () => {
    const race = makeRace({ date: DATE, entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-04-10' })] });
    expect(getEntryState(race, TODAY)).toEqual({
      status: 'open',
      period: expect.objectContaining({ start_date: '2026-03-01', end_date: '2026-04-10' }),
      daysLeft: 7,
    });
  });

  it('1次が終了し2次を受付中なら2次の期間を返す', () => {
    const race = makeRace({
      date: DATE,
      entry_periods: [
        makeEntryPeriod({ id: 1, start_date: '2026-01-01', end_date: '2026-02-01' }),
        makeEntryPeriod({ id: 2, start_date: '2026-03-01', end_date: '2026-05-01' }),
      ],
    });
    const state = getEntryState(race, TODAY);
    expect(state.status).toBe('open');
    expect(state.period?.start_date).toBe('2026-03-01');
  });

  it('同時に受付中の期間が複数あれば最も早い締切を採用する（終了日未定は最後）', () => {
    const race = makeRace({
      date: DATE,
      entry_periods: [
        makeEntryPeriod({ id: 1, start_date: '2026-03-01', end_date: null }),
        makeEntryPeriod({ id: 2, start_date: '2026-03-01', end_date: '2026-06-30' }),
        makeEntryPeriod({ id: 3, start_date: '2026-03-01', end_date: '2026-04-05' }),
      ],
    });
    expect(getEntryState(race, TODAY).daysLeft).toBe(2);
  });

  it('終了日未定の受付中は daysLeft が null', () => {
    const race = makeRace({ date: DATE, entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: null })] });
    expect(getEntryState(race, TODAY)).toMatchObject({ status: 'open', daysLeft: null });
  });

  it('受付前は最も早く始まる未来の期間を返す', () => {
    const race = makeRace({
      date: DATE,
      entry_periods: [
        makeEntryPeriod({ id: 1, start_date: '2026-07-01', end_date: '2026-08-01' }),
        makeEntryPeriod({ id: 2, start_date: '2026-05-01', end_date: '2026-06-01' }),
      ],
    });
    const state = getEntryState(race, TODAY);
    expect(state).toMatchObject({ status: 'soon', daysLeft: null });
    expect(state.period?.start_date).toBe('2026-05-01');
  });

  it('すべて終了していれば最後に締め切った期間を返す', () => {
    const race = makeRace({
      date: DATE,
      entry_periods: [
        makeEntryPeriod({ id: 1, start_date: '2026-02-01', end_date: '2026-03-31' }),
        makeEntryPeriod({ id: 2, start_date: '2026-01-01', end_date: '2026-01-31' }),
      ],
    });
    const state = getEntryState(race, TODAY);
    expect(state.status).toBe('closed');
    expect(state.period?.end_date).toBe('2026-03-31');
  });

  it('途中終了（closed_early）は旧フィールドが期間内でも closed', () => {
    const race = makeRace({
      date: DATE,
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30', closed_early: true })],
      entry_start_date: '2026-03-01',
      entry_end_date: '2026-06-30',
    });
    expect(getEntryState(race, TODAY)).toMatchObject({ status: 'closed', daysLeft: null });
  });

  it('entry_closed は受付期間内でも closed で、残り日数を出さない', () => {
    const race = makeRace({
      date: DATE,
      entry_closed: true,
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-04-10' })],
    });
    expect(getEntryState(race, TODAY)).toMatchObject({ status: 'closed', daysLeft: null });
  });

  it('開催済みは past', () => {
    expect(getEntryState(makeRace({ date: '2026-04-02' }), TODAY).status).toBe('past');
  });

  it('受付情報がなければ unknown', () => {
    expect(getEntryState(makeRace({ date: DATE }), TODAY)).toEqual({ status: 'unknown', period: null, daysLeft: null });
  });

  it('entry_periods がなければ旧フィールドで判定する', () => {
    const legacy = (entry_start_date: string | null, entry_end_date: string | null) =>
      getEntryState(makeRace({ date: DATE, entry_start_date, entry_end_date }), TODAY);
    expect(legacy('2026-03-01', '2026-04-13')).toMatchObject({ status: 'open', daysLeft: 10 });
    expect(legacy('2026-05-01', null).status).toBe('soon');
    expect(legacy('2026-01-01', '2026-02-01').status).toBe('closed');
    expect(legacy(null, '2026-06-01').status).toBe('unknown');
  });
});

describe('findNextPeriod', () => {
  it('受付中の期間があっても次に始まる期間を返す', () => {
    const race = makeRace({
      entry_periods: [
        makeEntryPeriod({ id: 1, start_date: '2026-03-01', end_date: '2026-06-30' }),
        makeEntryPeriod({ id: 2, start_date: '2026-07-01', end_date: '2026-07-31' }),
      ],
    });
    expect(findNextPeriod(race.entry_periods, TODAY)?.start_date).toBe('2026-07-01');
    expect(findNextPeriod([], TODAY)).toBeNull();
  });
});
