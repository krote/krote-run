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
