// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import RaceCardExp from '../races/RaceCardExp';
import { makeCategory, makeEntryPeriod, makeRaceTravelTime, makeRaceListItem } from '../../lib/__tests__/fixtures';
import type { TravelSettings } from '../../lib/travel';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      viewRace: '詳細を見る',
      enter: 'エントリー',
    };
    return map[key] ?? key;
  },
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const TODAY = '2026-04-03';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00.000Z`));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('RaceCardExp - 基本レンダリング', () => {
  it('大会名が表示される', () => {
    const race = makeRaceListItem({ name_ja: '東京マラソン2026', date: '2026-10-01' });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.getByText('東京マラソン2026')).toBeInTheDocument();
  });

  it('en ロケールで英語名が表示される', () => {
    const race = makeRaceListItem({ name_en: 'Tokyo Marathon 2026', date: '2026-10-01' });
    render(<RaceCardExp race={race} locale="en" />);
    expect(screen.getByText('Tokyo Marathon 2026')).toBeInTheDocument();
  });

  it('大会ページへのリンクが設定される', () => {
    const race = makeRaceListItem({ id: 'tokyo-marathon-2026', date: '2026-10-01' });
    render(<RaceCardExp race={race} locale="ja" />);
    const link = screen.getByText('詳細を見る').closest('a');
    expect(link).toHaveAttribute('href', '/races/tokyo-marathon-2026');
  });

  it('距離バッジが表示される', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      categories: [makeCategory({ distance_km: 42.195 })],
    });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.getByText('フル')).toBeInTheDocument();
  });
});

describe('RaceCardExp - エントリー状態', () => {
  it('受付中のとき「エントリー受付中」ハイライトが表示される', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30' })],
    });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.getByText('エントリー受付中')).toBeInTheDocument();
  });

  it('受付中のとき公式サイトへのエントリーボタンが表示される', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      official_url: 'https://example.com/entry',
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30' })],
    });
    render(<RaceCardExp race={race} locale="ja" />);
    const btn = screen.getByText('エントリー').closest('a');
    expect(btn).toHaveAttribute('href', 'https://example.com/entry');
  });

  it('開催済みのときエントリーボタンが表示されない', () => {
    const race = makeRaceListItem({
      date: '2026-03-01',
      official_url: 'https://example.com/entry',
      entry_periods: [makeEntryPeriod({ start_date: '2026-01-01', end_date: '2026-02-28' })],
    });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.queryByText('エントリー')).not.toBeInTheDocument();
  });

  it('期間未設定かつ開催前は「未発表」ハイライトが表示される', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      entry_periods: [],
      entry_start_date: null,
      entry_end_date: null,
    });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.getByText('未発表')).toBeInTheDocument();
  });
});

describe('RaceCardExp - 日帰りステータスバッジ', () => {
  const baseSettings: TravelSettings = {
    hubId: 'tokyo',
    nearestStation: '東京駅',
    offsetMinutes: 0,
    firstTrainTime: '05:00',
  };

  it('travelSettings が未指定ならバッジは表示されない', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      reception_type: 'pre_day',
      categories: [makeCategory({ start_time: '09:00' })],
    });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.queryByText('前泊必須')).not.toBeInTheDocument();
  });

  it('前日受付のみ大会は「前泊必須」バッジが表示される', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      reception_type: 'pre_day',
      categories: [makeCategory({ start_time: '09:00' })],
      travel_times: [makeRaceTravelTime({ hub_id: 'tokyo', duration_minutes: 60 })],
    });
    render(<RaceCardExp race={race} locale="ja" travelSettings={baseSettings} />);
    expect(screen.getByText('前泊必須')).toBeInTheDocument();
  });

  it('日帰り可能な大会は「日帰り可」バッジが表示される', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      reception_type: 'race_day',
      categories: [makeCategory({ start_time: '09:00' })],
      travel_times: [makeRaceTravelTime({ hub_id: 'tokyo', duration_minutes: 60 })],
    });
    render(<RaceCardExp race={race} locale="ja" travelSettings={baseSettings} />);
    expect(screen.getByText(/日帰り可/)).toBeInTheDocument();
  });
});

describe('RaceCardExp - 受付終了', () => {
  it('受付中の期間が途中終了していれば「エントリー受付中」を表示しない', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30', closed_early: true })],
    });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.queryByText('エントリー受付中')).not.toBeInTheDocument();
  });

  it('大会単位で受付終了（entry_closed）なら「エントリー受付中」を表示しない', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      entry_closed: true,
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30' })],
    });
    render(<RaceCardExp race={race} locale="ja" />);
    expect(screen.queryByText('エントリー受付中')).not.toBeInTheDocument();
  });
});

describe('RaceCardExp - 帯の色', () => {
  it('大会のモチーフ色を帯に使う', () => {
    const band = (motif_color: string | null) => {
      const { getByTestId, unmount } = render(<RaceCardExp race={makeRaceListItem({ date: '2026-10-01', motif_color })} locale="ja" />);
      const color = getByTestId('race-band').style.backgroundColor;
      unmount();
      return color;
    };
    expect(band('#dc2626')).not.toBe('');
    expect(band('#dc2626')).not.toBe(band('#0284c7'));
    expect(band('#dc2626')).not.toBe(band(null));
  });
});
