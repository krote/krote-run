// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RaceFilter from '../races/RaceFilter';
import { defaultFilter } from '../../lib/utils';
import type { RaceFilter as RaceFilterType } from '../../lib/types';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      title: '絞り込み',
      clear: 'すべてクリア',
      distance: '距離カテゴリ',
      month: '開催月',
      prefecture: '都道府県',
      all: 'すべて',
    };
    return map[key] ?? key;
  },
}));

const user = userEvent.setup({ delay: null });

const defaultProps = {
  filter: defaultFilter(),
  prefectures: [
    { code: '13', name: '東京都', nameEn: 'Tokyo', region: '関東', regionEn: 'Kanto', lat: 35.68, lng: 139.69 },
    { code: '27', name: '大阪府', nameEn: 'Osaka', region: '近畿', regionEn: 'Kinki', lat: 34.69, lng: 135.50 },
  ],
  giftCategories: [
    { id: 'medal' as const, name_ja: 'メダル', name_en: 'Medal', icon: '🥇' },
  ],
  availableTags: ['フラット', '景色が良い'],
  locale: 'ja' as const,
  travelSettings: null,
  onChange: vi.fn(),
};

const baseTravelSettings = {
  hubId: 'tokyo' as const,
  nearestStation: '東京駅',
  offsetMinutes: 10,
  firstTrainTime: '05:00',
};

describe('RaceFilter - 基本レンダリング', () => {
  it('タイトルが表示される', () => {
    render(<RaceFilter {...defaultProps} />);
    expect(screen.getByText('絞り込み')).toBeInTheDocument();
  });

  it('ステータスピルが4つ表示される', () => {
    render(<RaceFilter {...defaultProps} />);
    expect(screen.getByText('受付中')).toBeInTheDocument();
    expect(screen.getByText('受付前')).toBeInTheDocument();
    expect(screen.getByText('受付終了')).toBeInTheDocument();
    expect(screen.getByText('開催済み')).toBeInTheDocument();
  });

  it('都道府県の選択肢が表示される', () => {
    render(<RaceFilter {...defaultProps} />);
    expect(screen.getByText('東京都')).toBeInTheDocument();
    expect(screen.getByText('大阪府')).toBeInTheDocument();
  });

  it('タグが表示される', () => {
    render(<RaceFilter {...defaultProps} />);
    expect(screen.getByText('フラット')).toBeInTheDocument();
    expect(screen.getByText('景色が良い')).toBeInTheDocument();
  });
});

describe('RaceFilter - クリアボタン', () => {
  it('デフォルトフィルタでは「クリア」ボタンが表示されない', () => {
    render(<RaceFilter {...defaultProps} filter={defaultFilter()} />);
    expect(screen.queryByText('すべてクリア')).not.toBeInTheDocument();
  });

  it('フィルタ変更後は「クリア」ボタンが表示される', () => {
    const modified: RaceFilterType = { ...defaultFilter(), prefecture: '13' };
    render(<RaceFilter {...defaultProps} filter={modified} />);
    expect(screen.getByText('すべてクリア')).toBeInTheDocument();
  });

  it('クリアボタンクリックで onChange が defaultFilter() を渡して呼ばれる', async () => {
    const onChange = vi.fn();
    const modified: RaceFilterType = { ...defaultFilter(), prefecture: '13' };
    render(<RaceFilter {...defaultProps} filter={modified} onChange={onChange} />);
    await user.click(screen.getByText('すべてクリア'));
    expect(onChange).toHaveBeenCalledWith(defaultFilter());
  });
});

describe('RaceFilter - インタラクション', () => {
  it('テキスト入力で onChange が呼ばれる', async () => {
    const onChange = vi.fn();
    render(<RaceFilter {...defaultProps} onChange={onChange} />);
    const input = screen.getByPlaceholderText('大会名で検索…');
    // controlled component のため1文字ずつ検証
    await user.type(input, '東');
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ searchText: '東' }));
  });

  it('月ボタンクリックで onChange が正しい月を渡して呼ばれる', async () => {
    const onChange = vi.fn();
    render(<RaceFilter {...defaultProps} onChange={onChange} />);
    await user.click(screen.getByText('4月'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ month: 4 }));
  });

  it('選択済みの月を再クリックすると month が null に戻る', async () => {
    const onChange = vi.fn();
    const withMonth: RaceFilterType = { ...defaultFilter(), month: 4 };
    render(<RaceFilter {...defaultProps} filter={withMonth} onChange={onChange} />);
    await user.click(screen.getByText('4月'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ month: null }));
  });

  it('ステータスピルクリックで onChange が呼ばれる', async () => {
    const onChange = vi.fn();
    render(<RaceFilter {...defaultProps} onChange={onChange} />);
    // デフォルトは3ステータス選択済み。「開催済み」をクリックして追加
    await user.click(screen.getByText('開催済み'));
    expect(onChange).toHaveBeenCalled();
  });

  it('都道府県セレクト変更で onChange が呼ばれる', async () => {
    const onChange = vi.fn();
    render(<RaceFilter {...defaultProps} onChange={onChange} />);
    await user.selectOptions(screen.getByRole('combobox'), '13');
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ prefecture: '13' }));
  });
});

describe('RaceFilter - 日帰りフィルタ（travelSettings 依存）', () => {
  it('travelSettings が未設定なら日帰りトグルは表示されない', () => {
    render(<RaceFilter {...defaultProps} travelSettings={null} />);
    expect(screen.queryByText('日帰り可能のみ')).not.toBeInTheDocument();
  });

  it('travelSettings が設定済みなら日帰りトグルが表示される', () => {
    render(<RaceFilter {...defaultProps} travelSettings={baseTravelSettings} />);
    expect(screen.getByText('日帰り可能のみ')).toBeInTheDocument();
  });

  it('トグルクリックで onChange が dayTrip 反転値付きで呼ばれる', async () => {
    const onChange = vi.fn();
    render(<RaceFilter {...defaultProps} travelSettings={baseTravelSettings} onChange={onChange} />);
    await user.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ dayTrip: true }));
  });

  it('ラベルクリックでも onChange が呼ばれる', async () => {
    const onChange = vi.fn();
    render(<RaceFilter {...defaultProps} travelSettings={baseTravelSettings} onChange={onChange} />);
    await user.click(screen.getByText('日帰り可能のみ'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ dayTrip: true }));
  });
});

describe('RaceFilter - タグの折りたたみ', () => {
  const tags = Array.from({ length: 15 }, (_, i) => `タグ${i + 1}`);

  it('上位12件だけ表示し、「もっと見る」で全件を開閉できる', async () => {
    render(<RaceFilter {...defaultProps} availableTags={tags} />);
    expect(screen.getByText('タグ12')).toBeInTheDocument();
    expect(screen.queryByText('タグ13')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'もっと見る（あと3件）' }));
    expect(screen.getByText('タグ15')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '閉じる' }));
    expect(screen.queryByText('タグ15')).not.toBeInTheDocument();
  });

  it('12件以下なら「もっと見る」を出さない', () => {
    render(<RaceFilter {...defaultProps} availableTags={tags.slice(0, 12)} />);
    expect(screen.queryByRole('button', { name: /もっと見る/ })).not.toBeInTheDocument();
  });

  it('選択中のタグは折りたたみ中でも表示する', () => {
    render(<RaceFilter {...defaultProps} availableTags={tags} filter={{ ...defaultFilter(), tags: ['タグ15'] }} />);
    expect(screen.getByRole('button', { name: 'タグ15' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('RaceFilter - 初期状態の説明とリセット', () => {
  it('開催済みを除いている間はその旨を表示する', () => {
    const { rerender } = render(<RaceFilter {...defaultProps} />);
    expect(screen.getByText('初期状態では開催済みを除いて表示')).toBeInTheDocument();
    rerender(<RaceFilter {...defaultProps} filter={{ ...defaultFilter(), statuses: [] }} />);
    expect(screen.queryByText('初期状態では開催済みを除いて表示')).not.toBeInTheDocument();
  });

  it('並び順だけを変えた状態では「クリア」ボタンを出さない', () => {
    render(<RaceFilter {...defaultProps} filter={{ ...defaultFilter(), sort: 'entry_closing_soon' }} />);
    expect(screen.queryByText('すべてクリア')).not.toBeInTheDocument();
  });
});

describe('RaceFilter - 英語表示', () => {
  it('都道府県とタグを英語で表示する', () => {
    render(<RaceFilter {...defaultProps} locale="en" />);
    expect(screen.getByRole('option', { name: 'Tokyo' })).toBeInTheDocument();
    expect(screen.queryByText('東京都')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scenic' })).toBeInTheDocument();
  });
});

describe('RaceFilter - 狭い幅での折りたたみ', () => {
  it('初期状態では閉じ、ボタンで開閉できる（PC幅では常に表示）', async () => {
    render(<RaceFilter {...defaultProps} />);
    const toggle = screen.getByRole('button', { name: '絞り込みを開く' });
    const body = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(body).toContainElement(screen.getByPlaceholderText('大会名で検索…'));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveClass('lg:hidden');
    expect(body).toHaveClass('hidden', 'lg:block');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: '絞り込みを閉じる' })).toHaveAttribute('aria-expanded', 'true');
    expect(body).not.toHaveClass('hidden');
  });
});
