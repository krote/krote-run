// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RaceList from '../races/RaceList';
import { defaultFilter } from '../../lib/utils';
import { makeRaceListItem as makeRace, makeCategory, makeEntryPeriod, makeRaceTravelTime } from '../../lib/__tests__/fixtures';
import type { TravelSettings } from '../../lib/travel';

const STORAGE_KEY = 'hashiru_travel_settings';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      'count': `${params?.count ?? 0}件の大会`,
      'noResults': '条件に合う大会が見つかりませんでした',
      'filter.toggleMag': 'マガジン',
      'filter.toggleExp': '体験で探す',
      'sort.dateAsc': '開催日が近い順',
      'sort.entryClosingSoon': '締切が近い順',
      'sort.entryOpeningSoon': '受付開始が近い順',
      'filter.title': '絞り込み',
      'filter.clear': 'すべてクリア',
      'filter.distance': '距離カテゴリ',
      'filter.month': '開催月',
      'filter.prefecture': '都道府県',
      'filter.all': 'すべて',
      'filter.active': '適用中の条件',
      'filter.reset': '条件をリセット',
    };
    // count は params 付きで呼ばれる
    if (key === 'count' && params) return `${params.count}件の大会`;
    return map[key] ?? key;
  },
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: () => ({ replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/races',
}));

vi.mock('@/data/prefectures.json', () => ({
  default: [{ code: '13', name: '東京都', nameEn: 'Tokyo' }],
}));

const TODAY = '2026-04-03';

beforeEach(() => {
  localStorage.clear();
  // Date のみ fake にする（setTimeout/Promise は real のまま → userEvent が正常動作）
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00.000Z`));
});

afterEach(() => {
  vi.useRealTimers();
});

const baseProps = {
  prefectures: [
    { code: '13', name: '東京都', nameEn: 'Tokyo', region: '関東', regionEn: 'Kanto', lat: 35.68, lng: 139.69 },
  ],
  giftCategories: [],
  locale: 'ja' as const,
};

function makeRaces() {
  return [
    makeRace({
      id: 'open-race',
      name_ja: '受付中大会',
      date: '2026-10-01',
      entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30' })],
      categories: [makeCategory()],
    }),
    makeRace({
      id: 'past-race',
      name_ja: '開催済み大会',
      date: '2026-02-01',
      entry_periods: [],
      categories: [makeCategory()],
    }),
    makeRace({
      id: 'not-open-race',
      name_ja: '受付前大会',
      date: '2026-11-01',
      entry_periods: [makeEntryPeriod({ start_date: '2026-07-01', end_date: '2026-09-30' })],
      categories: [makeCategory()],
    }),
  ];
}

describe('RaceList - 基本レンダリング', () => {
  it('デフォルトフィルタ（past除外）で件数が表示される', () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    // デフォルトは開催済み非表示 → 2件
    expect(screen.getByText('2件の大会')).toBeInTheDocument();
  });

  it('大会名が表示される', () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    expect(screen.getByText('受付中大会')).toBeInTheDocument();
    expect(screen.getByText('受付前大会')).toBeInTheDocument();
  });

  it('デフォルトでは開催済み大会が非表示', () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    expect(screen.queryByText('開催済み大会')).not.toBeInTheDocument();
  });
});

// userEvent の人工遅延を除去して fake timer との競合を回避
const user = userEvent.setup({ delay: null });

describe('RaceList - フィルタ操作', () => {
  it('テキスト検索で表示件数が絞り込まれる', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    const input = screen.getByPlaceholderText('大会名で検索…');
    await user.type(input, '受付中');
    expect(await screen.findByText('1件の大会')).toBeInTheDocument();
    expect(screen.getByText('受付中大会')).toBeInTheDocument();
    expect(screen.queryByText('受付前大会')).not.toBeInTheDocument();
  });

  it('検索結果が0件のとき「noResults」メッセージが表示される', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    const input = screen.getByPlaceholderText('大会名で検索…');
    await user.type(input, 'xxxxxnotfound');
    expect(await screen.findByText('条件に合う大会が見つかりませんでした')).toBeInTheDocument();
  });
});

describe('RaceList - ビュー切り替え', () => {
  it('デフォルトはマガジンビュー（mag）', () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
  });

  it('「体験で探す」ボタンでビューが切り替わる', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    await user.click(screen.getByText('体験で探す'));
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
  });
});

describe('RaceList - 日帰りフィルタ（travelSettings 連携）', () => {
  it('travelSettings 未設定時は日帰りトグルが表示されない', () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    expect(screen.queryByText('日帰り可能のみ')).not.toBeInTheDocument();
  });

  it('localStorage に travelSettings があれば日帰りトグルが表示される', async () => {
    const settings: TravelSettings = {
      hubId: 'tokyo',
      nearestStation: '東京駅',
      offsetMinutes: 0,
      firstTrainTime: '05:00',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));

    render(<RaceList {...baseProps} races={makeRaces()} />);
    expect(await screen.findByText('日帰り可能のみ')).toBeInTheDocument();
  });

  it('日帰りトグルをONにすると day_trip でない大会が除外される', async () => {
    const settings: TravelSettings = {
      hubId: 'tokyo',
      nearestStation: '東京駅',
      offsetMinutes: 0,
      firstTrainTime: '05:00',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));

    const races = [
      makeRace({
        id: 'day-trip-race',
        name_ja: '日帰り大会',
        date: '2026-10-01',
        reception_type: 'race_day',
        entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30' })],
        categories: [makeCategory({ start_time: '09:00' })],
        travel_times: [makeRaceTravelTime({ hub_id: 'tokyo', duration_minutes: 60 })],
      }),
      makeRace({
        id: 'overnight-race',
        name_ja: '前泊必須大会',
        date: '2026-10-01',
        reception_type: 'pre_day',
        entry_periods: [makeEntryPeriod({ start_date: '2026-03-01', end_date: '2026-06-30' })],
        categories: [makeCategory({ start_time: '09:00' })],
        travel_times: [makeRaceTravelTime({ hub_id: 'tokyo', duration_minutes: 60 })],
      }),
    ];

    render(<RaceList {...baseProps} races={races} />);
    await screen.findByText('日帰り可能のみ');
    expect(screen.getByText('日帰り大会')).toBeInTheDocument();
    expect(screen.getByText('前泊必須大会')).toBeInTheDocument();

    await user.click(screen.getByRole('switch'));

    expect(screen.getByText('日帰り大会')).toBeInTheDocument();
    expect(screen.queryByText('前泊必須大会')).not.toBeInTheDocument();
  });
});

describe('RaceList - 適用中の条件', () => {
  const u = userEvent.setup({ delay: null });

  it('初期状態では条件の要約を出さない', () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    expect(screen.queryByRole('group', { name: '適用中の条件' })).not.toBeInTheDocument();
  });

  it('条件を要約し、個別に外せる', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} initialFilter={{ ...defaultFilter(), month: 10, prefecture: '13' }} />);
    const summary = screen.getByRole('group', { name: '適用中の条件' });
    expect(within(summary).getByText('東京都')).toBeInTheDocument();
    await u.click(within(summary).getByRole('button', { name: '10月を外す' }));
    expect(within(summary).queryByText('10月')).not.toBeInTheDocument();
    expect(within(summary).getByText('東京都')).toBeInTheDocument();
  });

  it('リセットで条件をすべて外し、並び順は保つ', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} initialFilter={{ ...defaultFilter(), month: 3, sort: 'entry_closing_soon' }} />);
    expect(screen.getByText('0件の大会')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: '条件をリセット' }));
    expect(screen.getByText('2件の大会')).toBeInTheDocument();
    expect(screen.getByDisplayValue('締切が近い順')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '適用中の条件' })).not.toBeInTheDocument();
  });

  it('タグは表示対象のステータスの大会数が多い順に並ぶ', () => {
    const [open, past, notOpen] = makeRaces();
    render(<RaceList {...baseProps} races={[
      { ...open, tags: ['少', '多'] }, { ...notOpen, tags: ['多'] }, { ...past, tags: ['過去のみ'] },
    ]} />);
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names.indexOf('多')).toBeLessThan(names.indexOf('少'));
    expect(names).not.toContain('過去のみ');
  });
});

describe('RaceList - 絞り込み欄のスクロール', () => {
  it('PC幅では欄を画面内の高さに収め、欄の中だけでスクロールできる', () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    const scroller = screen.getByTestId('race-filter-scroll');
    expect(scroller).toContainElement(screen.getByPlaceholderText('大会名で検索…'));
    expect(scroller).toHaveClass('lg:sticky', 'lg:overflow-y-auto');
    expect(scroller.className).toMatch(/lg:max-h-\[calc\(100dvh-/);
  });
});

describe('RaceList - 検索中にカードを動かさない', () => {
  it('検索語だけのときは、PC幅で「適用中の条件」を出さない', () => {
    render(<RaceList {...baseProps} races={makeRaces()} initialFilter={{ ...defaultFilter(), searchText: '受付中' }} />);
    // 狭い幅では検索欄が折りたたまれて検索語が見えないため、要素は残す
    expect(screen.getByRole('group', { name: '適用中の条件' })).toHaveClass('lg:hidden');
    expect(screen.getByRole('button', { name: 'clear' })).toBeInTheDocument();
  });

  it('ほかの条件があれば、PC幅では検索語だけを除いて出す', () => {
    render(<RaceList {...baseProps} races={makeRaces()} initialFilter={{ ...defaultFilter(), searchText: '受付中', month: 10 }} />);
    expect(screen.getByRole('group', { name: '適用中の条件' })).not.toHaveClass('lg:hidden');
    expect(screen.getByRole('button', { name: '「受付中」を外す' })).toHaveClass('lg:hidden');
    expect(screen.getByRole('button', { name: '10月を外す' })).not.toHaveClass('lg:hidden');
  });
});

describe('RaceList - 絞り込み後のスクロール位置', () => {
  const scrollIntoView = vi.fn();
  const placeResultsAt = (top: number) =>
    vi.spyOn(screen.getByTestId('race-results'), 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);

  beforeEach(() => {
    scrollIntoView.mockClear();
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(scrollIntoView);
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('一覧の先頭より下にいれば先頭へ戻す', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    placeResultsAt(-1500);
    await user.type(screen.getByPlaceholderText('大会名で検索…'), '受付中{Enter}');
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('一覧の先頭が見えていれば動かさない', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    placeResultsAt(243);
    await user.type(screen.getByPlaceholderText('大会名で検索…'), '受付中{Enter}');
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('開いた直後と表示形式の切り替えでは動かさない', async () => {
    render(<RaceList {...baseProps} races={makeRaces()} />);
    placeResultsAt(-1500);
    await user.click(screen.getByText('体験で探す'));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
