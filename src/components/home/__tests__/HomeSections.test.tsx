// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomeSections from '../HomeSections';
import { makeCategory, makeEntryPeriod, makeRaceListItem } from '../../../lib/__tests__/fixtures';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-04-03T12:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('HomeSections - 受付中', () => {
  it('整形した距離・料金と、締切までの残り日数を表示する', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      entry_fee: null,
      entry_fee_by_category: true,
      categories: [
        makeCategory({ id: 1, distance_type: 'half', distance_km: 21.0975, entry_fee: 6000 }),
        makeCategory({ id: 2, distance_type: '10k', distance_km: 10, entry_fee: 4000 }),
      ],
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-04-10' })],
    });
    render(<HomeSections upcoming={[]} openEntry={[race]} soonOpening={[]} locale="ja" />);
    expect(screen.getByText('ハーフ、10km')).toBeInTheDocument();
    expect(screen.getByText('¥4,000〜')).toBeInTheDocument();
    expect(screen.getByText('締切まであと7日')).toBeInTheDocument();
  });
});

describe('HomeSections - まもなく受付', () => {
  it('登録順ではなく最も早く始まる期間の日付を表示する', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      entry_periods: [
        makeEntryPeriod({ id: 1, start_date: '2026-06-01', end_date: '2026-06-30' }),
        makeEntryPeriod({ id: 2, start_date: '2026-04-20', end_date: '2026-05-10' }),
      ],
    });
    render(<HomeSections upcoming={[]} openEntry={[]} soonOpening={[race]} locale="ja" />);
    expect(screen.getByText('2026年4月20日')).toBeInTheDocument();
  });
});

describe('HomeSections - カード様式', () => {
  it('受付中と近日開催で同じ大会カードを使う', () => {
    const race = makeRaceListItem({
      date: '2026-10-01',
      tags: ['桜'],
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-04-10' })],
    });
    const open = render(<HomeSections upcoming={[]} openEntry={[race]} soonOpening={[]} locale="ja" />);
    const openCard = open.container.querySelector('article')?.outerHTML;
    open.unmount();
    const upcoming = render(<HomeSections upcoming={[race]} openEntry={[]} soonOpening={[]} locale="ja" />);
    expect(openCard).toBeTruthy();
    expect(openCard).toBe(upcoming.container.querySelector('article')?.outerHTML);
  });
});

describe('HomeSections - まもなく受付', () => {
  const races = Array.from({ length: 6 }, (_, i) =>
    makeRaceListItem({
      id: `soon-${i}`,
      name_ja: `受付前大会${i}`,
      date: '2026-11-01',
      entry_periods: [makeEntryPeriod({ start_date: '2026-07-01', end_date: '2026-09-30' })],
    }));

  it('列幅を固定せず、狭い幅では1列にする', () => {
    render(<HomeSections upcoming={[]} openEntry={[]} soonOpening={races} locale="ja" />);
    const row = screen.getByText('受付前大会0').closest('a')!.firstElementChild as HTMLElement;
    expect(row.style.gridTemplateColumns).toBe('');
    expect(row).toHaveClass('grid-cols-1');
  });

  it('5件まで表示し、最後の行には区切り線を付けない', () => {
    render(<HomeSections upcoming={[]} openEntry={[]} soonOpening={races} locale="ja" />);
    expect(screen.queryByText('受付前大会5')).not.toBeInTheDocument();
    const row = (n: number) => screen.getByText(`受付前大会${n}`).closest('a')!.firstElementChild as HTMLElement;
    expect(row(3).style.borderBottom).not.toBe('');
    expect(row(4).style.borderBottom).toBe('');
  });
});
