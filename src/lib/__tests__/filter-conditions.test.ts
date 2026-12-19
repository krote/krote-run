import { describe, it, expect } from 'vitest';
import { getActiveConditions, resetConditions } from '../filter-conditions';
import { defaultFilter } from '../utils';

const base = {
  prefectures: [{ code: '13', name: '東京都', nameEn: 'Tokyo', region: '関東', regionEn: 'Kanto', lat: 35, lng: 139 }],
  giftCategories: [{ id: 'medal' as const, name_ja: 'メダル', name_en: 'Medal', icon: '🥇' }],
  hasTravelSettings: true,
};
const ja = { ...base, locale: 'ja' as const };
const en = { ...base, locale: 'en' as const };
const labels = (filter: Parameters<typeof getActiveConditions>[0], ctx: Parameters<typeof getActiveConditions>[1]) =>
  getActiveConditions(filter, ctx).map((c) => c.label);

const full = {
  ...defaultFilter(),
  statuses: ['open_entry' as const],
  searchText: '東京',
  distanceType: 'half' as const,
  month: 4,
  giftCategories: ['medal' as const],
  tags: ['景色が良い', '海沿い'],
  prefecture: '13',
  dayTrip: true,
};

describe('getActiveConditions', () => {
  it('初期状態では空', () => {
    expect(getActiveConditions(defaultFilter(), ja)).toEqual([]);
  });

  it('並び順と表示形式は条件に含めない', () => {
    expect(getActiveConditions({ ...defaultFilter(), sort: 'entry_closing_soon', view: 'exp' }, ja)).toEqual([]);
  });

  it('適用中の条件を日本語で並べる', () => {
    expect(labels(full, ja)).toEqual([
      '日帰り可能', '受付中', '「東京」', 'ハーフマラソン', '4月', 'メダル', '景色が良い', '海沿い', '東京都',
    ]);
  });

  it('英語では日本語の条件名を出さない', () => {
    const result = labels({ ...full, searchText: 'Tokyo' }, en);
    expect(result).toContain('Tokyo');
    expect(result).toContain('Scenic');
    expect(result.join('')).not.toMatch(/[぀-ヿ一-鿿]/);
  });

  it('全ステータス表示も条件として示す', () => {
    expect(labels({ ...defaultFilter(), statuses: [] }, ja)).toEqual(['開催済みを含む']);
  });

  it('ステータスの並び順が違っても初期状態とみなす', () => {
    expect(labels({ ...defaultFilter(), statuses: ['entry_closed', 'open_entry', 'entry_not_open'] }, ja)).toEqual([]);
  });

  it('移動設定がなければ日帰り条件を出さない（絞り込みに効かないため）', () => {
    expect(labels({ ...defaultFilter(), dayTrip: true }, { ...ja, hasTravelSettings: false })).toEqual([]);
  });

  it('外すとその条件だけが消える', () => {
    const scenic = getActiveConditions(full, ja).find((c) => c.label === '景色が良い')!;
    expect(scenic.without).toEqual({ ...full, tags: ['海沿い'] });
    const status = getActiveConditions(full, ja).find((c) => c.label === '受付中')!;
    expect(status.without).toEqual({ ...full, statuses: defaultFilter().statuses });
  });
});

describe('resetConditions', () => {
  it('条件を初期状態に戻し、並び順と表示形式は保つ', () => {
    expect(resetConditions({ ...full, sort: 'entry_closing_soon', view: 'exp' })).toEqual({
      ...defaultFilter(), sort: 'entry_closing_soon', view: 'exp',
    });
  });
});
